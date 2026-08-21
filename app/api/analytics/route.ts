import { cache } from "react";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  getUserAnalytics,
  getTopPerformers,
  getUserPerformanceHistory,
} from "@/lib/services/analytics";
import { checkRateLimit, getRateLimitInfo, getClientIP } from "@/lib/rateLimit";

const getCachedUserAnalytics = cache((userId: string) =>
  getUserAnalytics(userId)
);
const getCachedTopPerformers = cache((limit: number) =>
  getTopPerformers(limit)
);
const getCachedUserPerformanceHistory = cache((userId: string) =>
  getUserPerformanceHistory(userId)
);

export async function GET(req: NextRequest) {
  try {
    const userId = await requireAuth(req);

    // Rate limit: 30 requests per minute per user
    const ip = getClientIP(req.headers)
    const rateLimitKey = `analytics:${userId}:${ip}`
    if (!await checkRateLimit(rateLimitKey, 30, 60 * 1000)) {
      const { headers } = await getRateLimitInfo(rateLimitKey, 30, 60 * 1000)
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429, headers }
      )
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "user";

    let result;

    if (type === "top") {
      const limit = parseInt(searchParams.get("limit") || "10");
      result = await getCachedTopPerformers(limit);
    } else if (type === "history") {
      result = await getCachedUserPerformanceHistory(userId);
    } else {
      result = await getCachedUserAnalytics(userId);
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Analytics fetch failed:", error);
    return NextResponse.json(
      { error: "Analytics fetch failed" },
      { status: 500 }
    );
  }
}