import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import {
  getUserAnalytics,
  getTopPerformers,
  getUserPerformanceHistory,
} from "@/lib/services/analytics";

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
      result = await getTopPerformers(limit);
    } else if (type === "history") {
      result = await getUserPerformanceHistory(userId);
    } else {
      result = await getUserAnalytics(userId);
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
