import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import {
  searchUsers,
  getTopUsers,
  getUsersByActivityLevel,
} from "@/lib/services/search";
import { checkRateLimit, getRateLimitInfo, getClientIP } from "@/lib/rateLimit";

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Rate limit: 20 requests per minute per user
    const ip = getClientIP(req.headers)
    const rateLimitKey = `search:${user.userId}:${ip}`
    if (!await checkRateLimit(rateLimitKey, 20, 60 * 1000)) {
      const { headers } = await getRateLimitInfo(rateLimitKey, 20, 60 * 1000)
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429, headers }
      )
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q");
    const type = searchParams.get("type") || "search"; // "search", "top", "activity"
    const activity = searchParams.get("activity"); // "active", "moderate", "inactive"
    const limit = parseInt(searchParams.get("limit") || "20");

    let results;

    if (type === "top") {
      results = await getTopUsers(limit);
    } else if (type === "activity" && activity) {
      results = await getUsersByActivityLevel(
        activity as "active" | "moderate" | "inactive",
        limit
      );
    } else if (query) {
      results = await searchUsers(query, user.userId, limit);
    } else {
      return NextResponse.json({ error: "Query or type parameter required" }, { status: 400 });
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error("Search failed:", error);
    return NextResponse.json(
      { error: "Search failed" },
      { status: 500 }
    );
  }
}
