"use client";

import { useState, useCallback } from "react";
import { Bell, X } from "lucide-react";
import useSWR from "swr";
import { toast } from "sonner";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, any>;
  read: boolean;
  createdAt: string;
}

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  const response = await res.json();
  return Array.isArray(response) ? response : response.data || [];
};

export function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);

  // Use SWR for automatic deduplication and caching
  // revalidateOnFocus: true - refresh when window regains focus
  // revalidateOnReconnect: true - refresh when reconnecting to network
  // refreshInterval: 30000 - poll every 30 seconds for cross-device sync
  const { data: notifications = [], mutate, isLoading } = useSWR(
    "/api/notifications",
    fetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 2000,
      focusThrottleInterval: 10000,
      refreshInterval: 30000,
    }
  );

  const unreadCount = notifications.filter((n: Notification) => !n.read).length;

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

  const handleMarkAllRead = useCallback(async () => {
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      });
      // Revalidate to fetch updated data
      mutate();
    } catch (error) {
      toast.error("Failed to mark notifications as read");
    }
  }, [mutate]);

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
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Notifications</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-blue-500 hover:underline mt-2"
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="p-8 text-center text-gray-500">
                <div className="animate-spin inline-block w-5 h-5 border-2 border-gray-300 border-t-blue-600 rounded-full" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No notifications yet
              </div>
            ) : (
              notifications.map((notif: Notification) => (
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
