"use client";

import { UserDiscovery } from "@/components/notifications/UserDiscovery";

export default function SocialPage() {
  return (
    <main className="min-h-screen bg-background text-foreground p-8 transition-colors duration-300">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="animate-fade-in">
          <h1 className="text-4xl font-bold text-foreground mb-2">Social Hub</h1>
          <p className="text-muted-foreground">
            Connect with other users, find collaboration partners, and build your network
          </p>
        </div>

        <UserDiscovery />
      </div>
    </main>
  );
}
