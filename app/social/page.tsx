"use client";

import { UserDiscovery } from "@/components/notifications/UserDiscovery";

export default function SocialPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Social Hub</h1>
          <p className="text-gray-600">
            Connect with other users, find collaboration partners, and build your network
          </p>
        </div>

        <UserDiscovery />
      </div>
    </div>
  );
}
