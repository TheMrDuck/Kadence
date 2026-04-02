import { prisma } from "@/lib/prisma";

/**
 * Search users by name or email
 */
export async function searchUsers(
  query: string,
  excludeUserId?: string,
  limit = 20
) {
  const searchTerm = query.toLowerCase().trim();

  if (!searchTerm || searchTerm.length < 2) {
    return [];
  }

  const users = await prisma.user.findMany({
    where: {
      AND: [
        excludeUserId ? { id: { not: excludeUserId } } : {},
        {
          OR: [
            { email: { contains: searchTerm, mode: "insensitive" } },
            { name: { contains: searchTerm, mode: "insensitive" } },
          ],
        },
      ],
    },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
    },
    take: limit,
    orderBy: { createdAt: "desc" },
  });

  return users;
}

/**
 * Get top users by collaboration wins
 */
export async function getTopUsers(limit = 10) {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      collaborationsUser1: {
        select: { id: true },
      },
      collaborationsUser2: {
        select: { id: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: limit * 2, // Get more to filter
  });

  // Calculate wins and sort
  const usersWithStats = users.map((user) => {
    const collaborationIds1 = user.collaborationsUser1.map((c) => c.id);
    const collaborationIds2 = user.collaborationsUser2.map((c) => c.id);
    
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
      collaborationCount: collaborationIds1.length + collaborationIds2.length,
    };
  });

  return usersWithStats
    .sort((a, b) => b.collaborationCount - a.collaborationCount)
    .slice(0, limit);
}

/**
 * Filter users by activity level
 */
export async function getUsersByActivityLevel(
  level: "active" | "moderate" | "inactive",
  limit = 20
) {
  const allUsers = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      collaborationsUser1: {
        select: { id: true },
      },
      collaborationsUser2: {
        select: { id: true },
      },
    },
  });

  const usersWithActivity = allUsers.map((user) => {
    const collab = user.collaborationsUser1.length + user.collaborationsUser2.length;
    return { ...user, collaborationCount: collab };
  });

  let filtered;
  switch (level) {
    case "active":
      filtered = usersWithActivity.filter((u) => u.collaborationCount >= 5);
      break;
    case "moderate":
      filtered = usersWithActivity.filter(
        (u) => u.collaborationCount >= 2 && u.collaborationCount < 5
      );
      break;
    case "inactive":
      filtered = usersWithActivity.filter((u) => u.collaborationCount < 2);
      break;
  }

  return filtered
    .sort((a, b) => b.collaborationCount - a.collaborationCount)
    .slice(0, limit);
}
