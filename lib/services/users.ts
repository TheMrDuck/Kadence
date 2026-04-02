/**
 * User Service
 * Manages user-related operations including:
 * - User lookup and creation
 * - User collaboration stats
 * - User profiles
 * - Leaderboard data
 */

import { prisma } from '@/lib/prisma';

interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  collaborationStats: {
    total: number;
    wins: number;
    avgScore: number;
  };
}

/**
 * Get or create a user by email
 */
export async function getUserOrCreate(email: string, name?: string) {
  try {
    // Try to find existing user
    let user = await prisma.user.findUnique({
      where: { email },
    });

    // If not found, create new user
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: name || email.split('@')[0], // Use part of email as default name
        },
      });
    }

    return user;
  } catch (error) {
    console.error('Error getting or creating user:', error);
    throw error;
  }
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  } catch (error) {
    console.error('Error fetching user:', error);
    throw error;
  }
}

/**
 * Get user profile with collaboration stats
 */
export async function getUserProfile(userId: string): Promise<UserProfile> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Get collaboration statistics
    const collaborations = await prisma.collaboration.findMany({
      where: {
        OR: [
          { user1Id: userId },
          { user2Id: userId },
        ],
      },
      include: {
        submissions: true,
        decision: true,
      },
    });

    // Calculate stats - count wins based on whether user's submission was the winner
    const wins = collaborations.filter((c) => {
      if (!c.decision) return false;
      // Find which user owns the winning submission
      const winningSubmission = c.submissions.find(
        (s) => s.id === c.decision?.winnerSubmissionId
      );
      return winningSubmission?.userId === userId;
    }).length;

    // Calculate average score
    const submissions = await prisma.submission.findMany({
      where: { userId },
    });

    let avgScore = 0;
    if (submissions.length > 0) {
      const totalScore = submissions.reduce((sum, sub) => {
        const readability = sub.readabilityScore || 0;
        const robustness = sub.robustnessScore || 0;
        const simplicity = sub.simplicityScore || 0;
        const avgPerSub = (readability + robustness + simplicity) / 3;
        return sum + avgPerSub;
      }, 0);

      avgScore = Math.round((totalScore / submissions.length) * 10) / 10;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name || 'Anonymous',
      createdAt: user.createdAt.toISOString(),
      collaborationStats: {
        total: collaborations.length,
        wins,
        avgScore,
      },
    };
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
}

/**
 * Get leaderboard - top users by wins
 */
export async function getLeaderboard(limit: number = 10) {
  try {
    const users = await prisma.user.findMany({
      take: limit,
      include: {
        collaborationsUser1: {
          include: {
            decision: {
              include: {
                collaboration: {
                  include: {
                    submissions: true,
                  },
                },
              },
            },
            submissions: true,
          },
        },
        collaborationsUser2: {
          include: {
            decision: {
              include: {
                collaboration: {
                  include: {
                    submissions: true,
                  },
                },
              },
            },
            submissions: true,
          },
        },
      },
    });

    const leaderboard = users.map((user) => {
      // Count wins from both collaboration roles
      const winsAsUser1 = user.collaborationsUser1.filter((c) => {
        if (!c.decision) return false;
        const winningSubmission = c.submissions.find(
          (s) => s.id === c.decision?.winnerSubmissionId
        );
        return winningSubmission?.userId === user.id;
      }).length;

      const winsAsUser2 = user.collaborationsUser2.filter((c) => {
        if (!c.decision) return false;
        const winningSubmission = c.submissions.find(
          (s) => s.id === c.decision?.winnerSubmissionId
        );
        return winningSubmission?.userId === user.id;
      }).length;

      const totalWins = winsAsUser1 + winsAsUser2;
      const totalCollaborations =
        user.collaborationsUser1.length + user.collaborationsUser2.length;

      return {
        id: user.id,
        name: user.name || 'Anonymous',
        email: user.email,
        wins: totalWins,
        collaborations: totalCollaborations,
        winRate:
          totalCollaborations > 0
            ? Math.round((totalWins / totalCollaborations) * 100)
            : 0,
      };
    });

    // Sort by wins descending
    return leaderboard.sort((a, b) => b.wins - a.wins);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    throw error;
  }
}

/**
 * Get user's collaboration history
 */
export async function getUserCollaborationHistory(userId: string) {
  try {
    const collaborations = await prisma.collaboration.findMany({
      where: {
        OR: [
          { user1Id: userId },
          { user2Id: userId },
        ],
      },
      include: {
        submissions: true,
        decision: true,
        planTask: true,
        user1: { select: { name: true } },
        user2: { select: { name: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return collaborations.map((collab) => {
      // Determine if this user won
      let didWin = false;
      if (collab.decision) {
        const winningSubmission = collab.submissions.find(
          (s) => s.id === collab.decision?.winnerSubmissionId
        );
        didWin = winningSubmission?.userId === userId;
      }

      const partnerName = userId === collab.user1Id 
        ? (collab.user2?.name || 'Anonymous')
        : (collab.user1?.name || 'Anonymous');

      return {
        id: collab.id,
        taskTitle: collab.planTask?.title || 'Unknown Task',
        partnerId: userId === collab.user1Id ? collab.user2Id : collab.user1Id,
        partnerName,
        status: collab.status,
        submissions: collab.submissions.length,
        didWin,
        createdAt: collab.createdAt.toISOString(),
        completedAt: collab.updatedAt.toISOString(),
      };
    });
  } catch (error) {
    console.error('Error fetching collaboration history:', error);
    throw error;
  }
}

/**
 * Update user profile
 */
export async function updateUserProfile(
  userId: string,
  data: { name?: string; email?: string }
) {
  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data,
    });

    return user;
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
}

/**
 * Get users list (for selecting collaboration partner)
 */
export async function getUsersList(limit: number = 50, excludeUserId?: string) {
  try {
    const users = await prisma.user.findMany({
      take: limit,
      where: excludeUserId ? { NOT: { id: excludeUserId } } : undefined,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return users;
  } catch (error) {
    console.error('Error fetching users list:', error);
    throw error;
  }
}
