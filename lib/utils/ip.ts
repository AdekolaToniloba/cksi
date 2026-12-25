// lib/utils/ip.ts - Helper for getting the client IP address
//
// Trust policy: CKSI is deployed on Vercel, whose edge sets `x-real-ip` and
// overwrites `x-forwarded-for` with the connecting client's address, so these
// headers cannot be spoofed by the caller there. If the app is ever served
// behind a different proxy, revisit this before relying on IP-based limits.
import { NextRequest } from "next/server";

type HeaderSource =
  | Headers
  | Record<string, string | string[] | undefined>
  | undefined;

function readHeader(headers: HeaderSource, name: string): string | undefined {
  if (!headers) return undefined;
  if (headers instanceof Headers) return headers.get(name) ?? undefined;

  const value = headers[name] ?? headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}

export function getClientIPFromHeaders(headers: HeaderSource): string {
  const realIP = readHeader(headers, "x-real-ip")?.trim();
  if (realIP) return realIP;

  const forwarded = readHeader(headers, "x-forwarded-for");
  const firstForwarded = forwarded?.split(",")[0]?.trim();
  if (firstForwarded) return firstForwarded;

  return "unknown";
}

export function getClientIP(request: NextRequest): string {
  return getClientIPFromHeaders(request.headers);
}
