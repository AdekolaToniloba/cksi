// app/api/volunteer/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { volunteerFormSchema } from "@/lib/validations/volunteer";
import { VolunteerApiResponse } from "@/types/volunteer";
import { z } from "zod";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { checkRateLimit, rateLimitHeaders, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIP } from "@/lib/utils/ip";
import { boundedIntParam, enumParam } from "@/lib/validations/query";
import { VolunteerCapacity, VolunteerStatus, type Prisma } from "@prisma/client";
// Task 11: Import shared logger — removed duplicate local function
import { logVolunteerActivity } from "@/lib/monitoring/volunteer-logger";
import { runAfterResponse } from "@/lib/jobs/schedule";
import { processNotifications } from "@/lib/notifications/worker";

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Task 4: Rate limiting — 5 submissions per minute per IP
    const ip = getClientIP(request);
    const limit = await checkRateLimit(RATE_LIMITS.volunteer, ip);
    if (!limit.success) {
      return NextResponse.json<VolunteerApiResponse>(
        {
          success: false,
          message: "Too many requests. Please try again in a minute.",
          error: "RATE_LIMITED",
        },
        { status: 429, headers: rateLimitHeaders(limit) }
      );
    }

    logVolunteerActivity("volunteer_submission_started", {
      ip: request.headers.get("x-forwarded-for") || "unknown",
      userAgent: request.headers.get("user-agent") || "unknown",
    });

    const body = await request.json();

    // Validate input
    const validatedData = volunteerFormSchema.parse(body);

    // Check for a duplicate within 24 hours and insert atomically. The advisory
    // lock serializes concurrent submissions for the same email, so two
    // simultaneous requests cannot both pass the duplicate check.
    const outcome = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`volunteer:${validatedData.email}`}))`;

      const existingSubmission = await tx.volunteer.findFirst({
        where: {
          email: validatedData.email,
          createdAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
          },
        },
      });

      if (existingSubmission) {
        return { duplicateOf: existingSubmission.id } as const;
      }

      const created = await tx.volunteer.create({ data: validatedData });
      // Emails are queued only for a newly accepted application, in the same transaction.
      await tx.notificationDelivery.createMany({
        data: [
          { volunteerId: created.id, kind: "VOLUNTEER_ACKNOWLEDGEMENT", eventKey: `volunteer:${created.id}:acknowledgement` },
          { volunteerId: created.id, kind: "VOLUNTEER_STAFF_ALERT", eventKey: `volunteer:${created.id}:staff-alert` },
        ],
      });
      return { volunteer: created } as const;
    });

    if ("duplicateOf" in outcome) {
      logVolunteerActivity(
        "volunteer_duplicate_submission",
        {
          email: validatedData.email,
          existingId: outcome.duplicateOf,
        },
        "warn"
      );

      return NextResponse.json<VolunteerApiResponse>(
        {
          success: false,
          message:
            "You have already submitted a volunteer application recently. Please check your email or contact us directly.",
          error: "DUPLICATE_SUBMISSION",
        },
        { status: 409 }
      );
    }

    const { volunteer } = outcome;

    const duration = Date.now() - startTime;

    logVolunteerActivity("volunteer_submission_success", {
      volunteerId: volunteer.id,
      email: volunteer.email,
      capacity: volunteer.capacity,
      country: volunteer.country,
      state: volunteer.state,
      duration,
    });

    runAfterResponse("send-notifications", () => processNotifications({ limit: 4 }));

    return NextResponse.json<VolunteerApiResponse>(
      {
        success: true,
        message:
          "Thank you for your interest in volunteering! We will review your application and contact you soon.",
        data: volunteer,
      },
      { status: 201 }
    );
  } catch (error) {
    const duration = Date.now() - startTime;

    // The schema is built with zod/mini, whose errors are $ZodError but not the classic ZodError.
    if (error instanceof z.core.$ZodError) {
      logVolunteerActivity(
        "volunteer_validation_error",
        {
          errors: error.issues,
          duration,
        },
        "warn"
      );

      return NextResponse.json<VolunteerApiResponse>(
        {
          success: false,
          message: "Please check your form and try again.",
          error: error.issues[0]?.message || "Validation failed",
        },
        { status: 400 }
      );
    }

    logVolunteerActivity(
      "volunteer_submission_error",
      {
        error: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
        duration,
      },
      "error"
    );

    return NextResponse.json<VolunteerApiResponse>(
      {
        success: false,
        message:
          "An error occurred while processing your application. Please try again later.",
        error: "INTERNAL_SERVER_ERROR",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Task 1: Secure — only admins can list volunteers (returns 401 JSON, not redirect)
    const authError = await requireAdminAuthAPI();
    if (authError) return authError;
    const { searchParams } = new URL(request.url);
    const page = boundedIntParam(searchParams.get("page"), { fallback: 1, min: 1, max: 10_000 });
    const limit = boundedIntParam(searchParams.get("limit"), { fallback: 10, min: 1, max: 100 });
    const status = searchParams.get("status");
    const capacity = searchParams.get("capacity");

    const skip = (page - 1) * limit;

    const statusFilter = enumParam(status, Object.values(VolunteerStatus));
    const capacityFilter = enumParam(capacity, Object.values(VolunteerCapacity));
    if ((status && !statusFilter) || (capacity && !capacityFilter)) {
      return NextResponse.json(
        { success: false, message: "Invalid filter", error: "INVALID_FILTER" },
        { status: 400 }
      );
    }

    const where: Prisma.VolunteerWhereInput = {};
    if (statusFilter) where.status = statusFilter;
    if (capacityFilter) where.capacity = capacityFilter;

    const [volunteers, total] = await Promise.all([
      prisma.volunteer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.volunteer.count({ where }),
    ]);

    logVolunteerActivity("volunteer_list_fetched", {
      page,
      limit,
      total,
      filters: { status, capacity },
    });

    return NextResponse.json({
      success: true,
      data: volunteers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logVolunteerActivity(
      "volunteer_list_error",
      {
        error: error instanceof Error ? error.message : "Unknown error",
      },
      "error"
    );

    return NextResponse.json<VolunteerApiResponse>(
      {
        success: false,
        message: "Failed to fetch volunteers",
        error: "FETCH_ERROR",
      },
      { status: 500 }
    );
  }
}
