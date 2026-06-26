import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  acceptFriendRequest,
  rejectFriendRequest,
} from "@/lib/services/friendships";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const { action } = await req.json();

    if (action === "accept") {
      const updated = await acceptFriendRequest(id, user.userId);
      return NextResponse.json(updated);
    } else if (action === "reject") {
      await rejectFriendRequest(id, user.userId);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("Failed to update friendship:", error);
    return NextResponse.json(
      { error: "Failed to update friendship" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    await rejectFriendRequest(id, user.userId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete friendship:", error);
    return NextResponse.json(
      { error: "Failed to delete friendship" },
      { status: 500 }
    );
  }
}
