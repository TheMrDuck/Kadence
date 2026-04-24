"use client";

import { UserDiscovery } from "@/components/notifications/UserDiscovery";
import { Users } from "lucide-react";

export default function SocialPage() {
  return (
    <main className="min-h-screen bg-background text-foreground p-8 transition-colors duration-300">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Social Hub</h1>
            <p className="text-xs text-muted-foreground">Connect with collaborators</p>
          </div>
        </div>

        <UserDiscovery />
      </div>
    </main>
  );
}
