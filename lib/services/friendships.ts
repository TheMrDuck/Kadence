import { prisma } from "@/lib/prisma";

/**
 * Send a friend request
 */
export async function sendFriendRequest(senderId: string, recipientId: string) {
  if (senderId === recipientId) {
    throw new Error("Cannot friend yourself");
  }

  // Normalize IDs for unique constraint
  const [id1, id2] = [senderId, recipientId].sort();

  // Check if friendship already exists
  const existing = await prisma.friendship.findUnique({
    where: {
      user1Id_user2Id: {
        user1Id: id1,
        user2Id: id2,
      },
    },
  });

  if (existing) {
    return existing;
  }

  return prisma.friendship.create({
    data: {
      user1Id: id1,
      user2Id: id2,
      status: "pending",
    },
    include: {
      user1: { select: { id: true, email: true, name: true } },
      user2: { select: { id: true, email: true, name: true } },
    },
  });
}

/**
 * Accept a friend request (only if user is a participant)
 */
export async function acceptFriendRequest(friendshipId: string, userId: string) {
  const friendship = await prisma.friendship.findUnique({ where: { id: friendshipId } })
  if (!friendship || (friendship.user1Id !== userId && friendship.user2Id !== userId)) {
    throw new Error("Friendship not found")
  }
  return prisma.friendship.update({
    where: { id: friendshipId },
    data: { status: "accepted" },
    include: {
      user1: { select: { id: true, email: true, name: true } },
      user2: { select: { id: true, email: true, name: true } },
    },
  });
}

/**
 * Reject/cancel a friend request (only if user is a participant)
 */
export async function rejectFriendRequest(friendshipId: string, userId?: string) {
  const where: any = { id: friendshipId }
  // If userId provided, verify ownership
  if (userId) {
    const friendship = await prisma.friendship.findUnique({ where: { id: friendshipId } })
    if (!friendship || (friendship.user1Id !== userId && friendship.user2Id !== userId)) {
      throw new Error("Friendship not found")
    }
  }
  return prisma.friendship.delete({
    where,
  });
}

/**
 * Get friend requests for a user
 */
export async function getFriendRequests(userId: string) {
  return prisma.friendship.findMany({
    where: {
      AND: [
        { status: "pending" },
        {
          OR: [{ user1Id: userId }, { user2Id: userId }],
        },
      ],
    },
    include: {
      user1: { select: { id: true, email: true, name: true } },
      user2: { select: { id: true, email: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Get accepted friends for a user
 */
export async function getFriends(userId: string) {
  const friendships = await prisma.friendship.findMany({
    where: {
      AND: [
        { status: "accepted" },
        {
          OR: [{ user1Id: userId }, { user2Id: userId }],
        },
      ],
    },
    include: {
      user1: { select: { id: true, email: true, name: true } },
      user2: { select: { id: true, email: true, name: true } },
    },
  });

  // Extract the friend (not the current user)
  return friendships.map((f) =>
    f.user1Id === userId ? f.user2 : f.user1
  );
}

/**
 * Check if two users are friends
 */
export async function areFriends(userId1: string, userId2: string) {
  const [id1, id2] = [userId1, userId2].sort();

  const friendship = await prisma.friendship.findUnique({
    where: {
      user1Id_user2Id: {
        user1Id: id1,
        user2Id: id2,
      },
    },
  });

  return friendship?.status === "accepted";
}
