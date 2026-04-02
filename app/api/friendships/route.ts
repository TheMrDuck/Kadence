import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import {
  sendFriendRequest,
  getFriendRequests,
  getFriends,
} from "@/lib/services/friendships";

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
    const type = searchParams.get("type") || "friends"; // "friends" or "requests"

    let result;
    if (type === "requests") {
      result = await getFriendRequests(user.userId);
    } else {
      result = await getFriends(user.userId);
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to fetch friendships:", error);
    return NextResponse.json(
      { error: "Failed to fetch friendships" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { action, recipientId } = await req.json();

    if (!action || !recipientId) {
      return NextResponse.json(
        { error: "action and recipientId required" },
        { status: 400 }
      );
    }

    if (action === "send_request") {
      const friendship = await sendFriendRequest(user.userId, recipientId);
      return NextResponse.json(friendship, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error: any) {
    console.error("Friend request failed:", error);
    return NextResponse.json(
      { error: error.message || "Friend request failed" },
      { status: 500 }
    );
  }
}
