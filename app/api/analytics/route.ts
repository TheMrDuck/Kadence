import { cache } from "react";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import {
  getUserAnalytics,
  getTopPerformers,
  getUserPerformanceHistory,
} from "@/lib/services/analytics";

// Wrap analytics functions with React.cache() for per-request deduplication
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
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "user"; // "user", "top", "history"
    const userId = searchParams.get("userId") || user.userId;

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
