"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Search, UserPlus, Users } from "lucide-react";
import { DrawablyButton } from "drawably/react";

interface User {
  id: string;
  email: string;
  name: string;
}

export function UserDiscovery() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [friends, setFriends] = useState<User[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"search" | "friends" | "requests">(
    "search"
  );
  const [loading, setLoading] = useState(false);

  const performSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
      }
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounce search to prevent API call on every keystroke (300ms delay)
  const debouncedSearch = useMemo(() => {
    let timeoutId: NodeJS.Timeout;
    return (q: string) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => performSearch(q), 300);
    };
  }, [performSearch]);

  const fetchFriends = useCallback(async () => {
    try {
      const res = await fetch("/api/friendships?type=friends");
      if (res.ok) {
        const data = await res.json();
        setFriends(data);
      }
    } catch (error) {
      console.error("Failed to fetch friends:", error);
    }
  }, []);

  const fetchRequests = useCallback(async () => {
    try {
      const res = await fetch("/api/friendships?type=requests");
      if (res.ok) {
        const data = await res.json();
        setRequests(data);
      }
    } catch (error) {
      console.error("Failed to fetch requests:", error);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "friends") {
      fetchFriends();
    } else if (activeTab === "requests") {
      fetchRequests();
    }
  }, [activeTab, fetchFriends, fetchRequests]);

  const sendFriendRequest = useCallback(async (recipientId: string) => {
    try {
      const res = await fetch("/api/friendships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_request",
          recipientId,
        }),
      });
      if (res.ok) {
        // Remove from search results
        setSearchResults((prev) => prev.filter((u) => u.id !== recipientId));
      }
    } catch (error) {
      console.error("Failed to send friend request:", error);
    }
  }, []);

  const acceptRequest = useCallback(async (requestId: string) => {
    try {
      const res = await fetch(`/api/friendships/${requestId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });
      if (res.ok) {
        await fetchRequests();
        await fetchFriends();
      }
    } catch (error) {
      console.error("Failed to accept request:", error);
    }
  }, [fetchFriends, fetchRequests]);

  const rejectRequest = useCallback(async (requestId: string) => {
    try {
      await fetch(`/api/friendships/${requestId}`, { method: "DELETE" });
      await fetchRequests();
    } catch (error) {
      console.error("Failed to reject request:", error);
    }
  }, [fetchRequests]);

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-card border border-border rounded-lg shadow-resting">
        <div className="flex border-b border-border">
          <button
            onClick={() => setActiveTab("search")}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "search"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Search size={16} className="inline mr-2" />
            Search
          </button>
          <button
            onClick={() => setActiveTab("friends")}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "friends"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users size={16} className="inline mr-2" />
            Friends ({friends.length})
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "requests"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Requests ({requests.length})
          </button>
        </div>

        <div className="p-6">
          {activeTab === "search" && (
            <div>
              <div className="mb-4">
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  aria-label="Search users"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    debouncedSearch(e.target.value);
                  }}
                  className="input-standard"
                />
              </div>

              {loading && <p className="text-muted-foreground">Searching...</p>}
              {!loading && searchResults.length === 0 && searchQuery && (
                <p className="text-muted-foreground">No results found</p>
              )}
              {!loading && searchQuery === "" && (
                <p className="text-muted-foreground">Enter a search term</p>
              )}

              <div className="space-y-2">
                {searchResults.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted transition-colors"
                  >
                    <div>
                      <p className="font-medium text-foreground">{user.name}</p>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                    <button
                      onClick={() => sendFriendRequest(user.id)}
                      className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                      aria-label="Send friend request"
                    >
                      <UserPlus size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "friends" && (
            <div className="space-y-2">
              {friends.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No friends yet. Search to add friends!
                </p>
              ) : (
                friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted transition-colors"
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {friend.name}
                      </p>
                      <p className="text-sm text-muted-foreground">{friend.email}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "requests" && (
            <div className="space-y-2">
              {requests.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No friend requests
                </p>
              ) : (
                requests.map((req) => {
                  const from = req.user1Id === req.recipientId
                    ? req.user2
                    : req.user1;
                  return (
                    <div
                      key={req.id}
                      className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted transition-colors"
                    >
                      <div>
                        <p className="font-medium text-foreground">
                          {from.name}
                        </p>
                        <p className="text-sm text-muted-foreground">{from.email}</p>
                      </div>
                      <div className="flex gap-2">
                        <DrawablyButton
                          variant="solid"
                          onClick={() => acceptRequest(req.id)}
                          className="px-3 py-1 text-xs font-semibold cursor-pointer"
                        >
                          Accept
                        </DrawablyButton>
                        <DrawablyButton
                          variant="outline"
                          tone="neutral"
                          onClick={() => rejectRequest(req.id)}
                          className="px-3 py-1 text-xs font-medium cursor-pointer"
                        >
                          Decline
                        </DrawablyButton>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
