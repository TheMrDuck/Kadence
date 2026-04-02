"use client";

import { useState, useEffect } from "react";
import { Bell, X } from "lucide-react";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, any>;
  read: boolean;
  createdAt: string;
}

export function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const response = await res.json();
        // Handle both array response and object response with data property
        const notifications = Array.isArray(response) ? response : response.data || [];
        setNotifications(notifications);
        setUnreadCount(notifications.filter((n: Notification) => !n.read).length);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "collaboration_invite":
        return "🤝";
      case "submission_rated":
        return "⭐";
      case "winner_decided":
        return "🏆";
      case "friend_request":
        return "👋";
      case "message_received":
        return "💬";
      default:
        return "📢";
    }
  };

  const getColor = (type: string) => {
    switch (type) {
      case "collaboration_invite":
        return "border-l-blue-500";
      case "submission_rated":
        return "border-l-purple-500";
      case "winner_decided":
        return "border-l-yellow-500";
      case "friend_request":
        return "border-l-pink-500";
      case "message_received":
        return "border-l-green-500";
      default:
        return "border-l-gray-500";
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={async () => {
                  await fetch("/api/notifications", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "mark_all_read" }),
                  });
                  fetchNotifications();
                }}
                className="text-xs text-blue-500 hover:underline mt-1"
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No notifications yet
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-4 border-l-4 ${getColor(notif.type)} bg-gray-50 hover:bg-gray-100 transition`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-lg">{getIcon(notif.type)}</span>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">
                        {notif.title}
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {notif.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(notif.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
