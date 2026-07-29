"use client";

import { UserDiscovery } from "@/components/notifications/UserDiscovery";
import { Users } from "lucide-react";

export default function SocialPage() {
  return (
    <main className="page-mobile md:container md:py-6 md:px-4 transition-colors duration-300">
      <div className="max-w-6xl mx-auto space-y-3 md:space-y-8">
        <div className="page-header-mobile">
          <div className="page-header-left">
            <div className="page-header-icon">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h1 className="page-title-mobile">Social Hub</h1>
              <p className="page-subtitle-mobile">Connect with collaborators</p>
            </div>
          </div>
        </div>
        <UserDiscovery />
      </div>
    </main>
  );
}
