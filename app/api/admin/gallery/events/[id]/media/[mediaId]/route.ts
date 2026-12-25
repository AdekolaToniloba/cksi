import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { v2 as cloudinary } from "cloudinary";
type RouteParams = Promise<{ id: string; mediaId: string }>;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; mediaId: string }> } // FIX 1: Promise Type
) {
  try {
    const authError = await requireAdminAuthAPI();
    if (authError) return authError;

    // FIX 2: Await params
    const { id, mediaId } = await params;

    const body = await request.json();
    const { title, description, isPublished, orderIndex } = body;

    const media = await prisma.galleryMedia.update({
      where: {
        id: mediaId, // FIX 3: Use the extracted variable, NOT params.mediaId
        eventId: id, // FIX 4: Use the extracted variable, NOT params.id
      },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(isPublished !== undefined && { isPublished }),
        ...(orderIndex !== undefined && { orderIndex }),
      },
    });

    return NextResponse.json({
      media: {
        id: media.id,
        title: media.title,
        description: media.description,
        mediaUrl: media.mediaUrl,
        mediaType: media.mediaType,
        fileSize: media.fileSize,
        mimeType: media.mimeType,
        width: media.width,
        height: media.height,
        duration: media.duration,
        orderIndex: media.orderIndex,
        isPublished: media.isPublished,
        cloudinaryPublicId: media.cloudinaryPublicId,
        createdAt: media.createdAt.toISOString(),
        updatedAt: media.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Error updating media:", error);
    return NextResponse.json(
      { error: "Failed to update media" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; mediaId: string }> }
) {
  try {
    const authError = await requireAdminAuthAPI();
    if (authError) return authError;
    const { id, mediaId } = await params;

    // Get media details first
    const media = await prisma.galleryMedia.findUnique({
      where: {
        id: mediaId, // FIX 5: Use extracted variable
        eventId: id, // FIX 6: Use extracted variable
      },
    });

    if (!media) {
      return NextResponse.json({ error: "Media not found" }, { status: 404 });
    }

    // Delete from Cloudinary if we have the public ID
    if (media.cloudinaryPublicId) {
      try {
        const resourceType = media.mediaType === "VIDEO" ? "video" : "image";
        await cloudinary.uploader.destroy(media.cloudinaryPublicId, {
          resource_type: resourceType as "image" | "video",
        });
      } catch (cloudinaryError) {
        console.error("Failed to delete from Cloudinary:", cloudinaryError);
      }
    }

    // Delete from database
    await prisma.galleryMedia.delete({
      where: {
        id: mediaId, // FIX 7: Use extracted variable
        eventId: id, // FIX 8: Use extracted variable
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting media:", error);
    return NextResponse.json(
      { error: "Failed to delete media" },
      { status: 500 }
    );
  }
}
