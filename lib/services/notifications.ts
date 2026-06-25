import { prisma } from "@/lib/prisma";

export type NotificationType = 
  | "collaboration_invite"
  | "submission_rated"
  | "winner_decided"
  | "friend_request"
  | "message_received";

interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
}

/**
 * Create a notification for a user
 */
export async function createNotification({
  userId,
  type,
  title,
  message,
  data,
}: CreateNotificationInput) {
  return prisma.notification.create({
    data: {
      userId,
      type,
      title,
      message,
      data,
    },
  });
}

/**
 * Get unread notifications for a user
 */
export async function getUnreadNotifications(userId: string) {
  return prisma.notification.findMany({
    where: { userId, read: false },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

/**
 * Get all notifications for a user (with pagination)
 */
export async function getNotifications(userId: string, skip = 0, take = 20) {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    skip,
    take,
  });

  const total = await prisma.notification.count({
    where: { userId },
  });

  return { notifications, total, hasMore: skip + take < total };
}

/**
 * Mark notification as read (only if it belongs to the user)
 */
export async function markNotificationAsRead(notificationId: string, userId: string) {
  return prisma.notification.update({
    where: { id: notificationId, userId },
    data: { read: true, readAt: new Date() },
  });
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsAsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, read: false },
    data: { read: true, readAt: new Date() },
  });
}

/**
 * Delete a notification (only if it belongs to the user)
 */
export async function deleteNotification(notificationId: string, userId: string) {
  return prisma.notification.delete({
    where: { id: notificationId, userId },
  });
}

/**
 * Get notification count
 */
export async function getUnreadNotificationCount(userId: string) {
  return prisma.notification.count({
    where: { userId, read: false },
  });
}
