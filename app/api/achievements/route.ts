import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import {
  getUserAchievements,
  getAchievementProgress,
} from "@/lib/services/achievements";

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
    const type = searchParams.get("type") || "achievements"; // "achievements" or "progress"
    const userId = searchParams.get("userId") || user.userId;

    let result;

    if (type === "progress") {
      result = await getAchievementProgress(userId);
    } else {
      result = await getUserAchievements(userId);
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Achievements fetch failed:", error);
    return NextResponse.json(
      { error: "Achievements fetch failed" },
      { status: 500 }
    );
  }
}
