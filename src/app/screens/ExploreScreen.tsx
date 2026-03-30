import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { Search, TrendingUp, Sparkles, Star, Clock } from "lucide-react";
import { users as mockUsers, formatCount } from "../data/mockData";
import { useAuth } from "../lib/AuthContext";
import { socialStore } from "../lib/socialStore";
import * as api from "../lib/api";
import { StoriesBar } from "../components/StoriesBar";

// Gemeinsamer User-Typ (KV-User + Mock-User)
interface AnyUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  coverImage?: string;
  bio?: string;
  isVerified?: boolean;
  isPremium?: boolean;
  isOnline?: boolean;
  friendsCount?: number;
  followerCount?: number;
  likesCount?: number;
  isFollowing?: boolean;
}

export function ExploreScreen() {
  const navigate = useNavigate();
  const { userId: currentUserId } = useAuth();

  const [allUsers, setAllUsers] = useState<AnyUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  // Alle User laden: Server-User + Mock-User zusammenführen
  const loadUsers = useCallback(async () => {
    try {
      const serverUsers: AnyUser[] = await api.getAllUsers();
      // Mock-User einfügen wenn noch nicht im Server-Store
      const serverIds = new Set(serverUsers.map((u) => u.id));
      const mockFallbacks = mockUsers.filter((mu) => !serverIds.has(mu.id));
      const merged = [...serverUsers, ...mockFallbacks];
      // Eigenes Profil herausfiltern
      setAllUsers(merged.filter((u) => u.id !== currentUserId));
    } catch {
      // Fallback: nur Mock-User
      setAllUsers(mockUsers.filter((u) => u.id !== currentUserId));
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Suche
  const filtered = query
    ? allUsers.filter(
        (u) =>
          u.username?.toLowerCase().includes(query.toLowerCase()) ||
          u.displayName?.toLowerCase().includes(query.toLowerCase()),
      )
    : null;

  const trending = [...allUsers].sort((a, b) => (b.likesCount ?? 0) - (a.likesCount ?? 0));
  const newUsers = [...allUsers].sort((a, b) => {
    // Neu registrierte zuerst (zufällig für Mock, nach ID für echte)
    return Math.random() - 0.5;
  });
  const recommended = [...allUsers].sort(
    (a, b) => (b.followerCount ?? b.friendsCount ?? 0) - (a.followerCount ?? a.friendsCount ?? 0),
  );

  if (loading) {
    return (
      <div className="w-full min-h-full" style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}>
        <div className="px-4 pt-6 pb-4">
          <h1 className="text-xl text-white mb-4" style={{ fontWeight: 700 }}>Entdecken 🔍</h1>
          <div className="w-full h-12 rounded-2xl animate-pulse" style={{ background: "#1A1A1A" }} />
        </div>
        <div className="px-4 flex gap-3 overflow-x-auto pb-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex-shrink-0 w-28 h-44 rounded-2xl animate-pulse" style={{ background: "#1A1A1A" }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full min-h-full pb-6"
      style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}
    >
      {/* Header */}
      <div className="px-4 pt-6 pb-3">
        <h1 className="text-xl text-white mb-4" style={{ fontWeight: 700 }}>
          Entdecken 🔍
        </h1>

        {/* Search bar */}
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2"
            style={{ color: "#606060" }}
          />
          <input
            type="text"
            placeholder="User suchen..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3.5 rounded-2xl outline-none text-white text-sm"
            style={{
              background: "#1A1A1A",
              border: "1px solid #2A2A2A",
              color: "#fff",
            }}
            onFocus={(e) => {
              e.target.style.border = "1px solid #32CD32";
              e.target.style.boxShadow = "0 0 12px rgba(50,205,50,0.15)";
            }}
            onBlur={(e) => {
              e.target.style.border = "1px solid #2A2A2A";
              e.target.style.boxShadow = "none";
            }}
          />
        </div>
      </div>

      {/* 24h Stories Section */}
      {!filtered && (
        <div className="mb-2">
          <div className="flex items-center gap-2 px-4 mb-2">
            <Clock size={16} color="#FFD700" />
            <h2 className="text-sm text-white" style={{ fontWeight: 700 }}>24h Stories</h2>
          </div>
          <StoriesBar />
        </div>
      )}

      {/* Search results */}
      {filtered ? (
        <div className="px-4">
          <p className="text-sm mb-3" style={{ color: "#A0A0A0" }}>
            {filtered.length} Ergebnis{filtered.length !== 1 ? "se" : ""} für „{query}"
          </p>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center py-10 gap-3">
              <span className="text-3xl">🔍</span>
              <p className="text-sm" style={{ color: "#606060" }}>Kein User gefunden</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filtered.map((user) => (
                <UserListCard
                  key={user.id}
                  user={user}
                  currentUserId={currentUserId}
                  onPress={() => navigate(`/profile/${user.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Trending Users */}
          <Section title="Trending User" icon={<TrendingUp size={16} color="#FFD700" />} accentColor="#FFD700">
            <div className="flex gap-3 overflow-x-auto pb-2 px-4 no-scrollbar">
              {trending.slice(0, 10).map((user) => (
                <TrendingCard
                  key={user.id}
                  user={user}
                  currentUserId={currentUserId}
                  onPress={() => navigate(`/profile/${user.id}`)}
                />
              ))}
            </div>
          </Section>

          {/* New Users */}
          <Section title="Neue User" icon={<Sparkles size={16} color="#32CD32" />} accentColor="#32CD32">
            <div className="flex gap-3 overflow-x-auto pb-2 px-4 no-scrollbar">
              {newUsers.slice(0, 10).map((user) => (
                <TrendingCard
                  key={user.id}
                  user={user}
                  currentUserId={currentUserId}
                  onPress={() => navigate(`/profile/${user.id}`)}
                  showNew
                />
              ))}
            </div>
          </Section>

          {/* Recommended Users */}
          <Section title="Empfohlen für dich" icon={<Star size={16} color="#32CD32" />} accentColor="#32CD32">
            <div className="px-4 grid grid-cols-2 gap-3">
              {recommended.slice(0, 8).map((user) => (
                <RecommendedCard
                  key={user.id}
                  user={user}
                  currentUserId={currentUserId}
                  onPress={() => navigate(`/profile/${user.id}`)}
                />
              ))}
            </div>
          </Section>
        </>
      )}
    </div>
  );
}

// ── Section Wrapper ──────────────────────────────────────────────────────────

function Section({
  title, icon, children, accentColor,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  accentColor: string;
}) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 px-4 mb-3">
        {icon}
        <h2 className="text-sm text-white" style={{ fontWeight: 700 }}>{title}</h2>
      </div>
      {children}
    </div>
  );
}

// ── Follow Button (nutzt socialStore) ───────────────────────────────────────

function FollowBtn({
  user,
  currentUserId,
  size = "sm",
}: {
  user: AnyUser;
  currentUserId: string;
  size?: "sm" | "xs";
}) {
  const [following, setFollowing] = useState(() => socialStore.isFollowing(user.id));
  const { user: authUser } = useAuth();

  useEffect(() => {
    setFollowing(socialStore.isFollowing(user.id));
    const unsub = socialStore.subscribe(() => setFollowing(socialStore.isFollowing(user.id)));
    // Sync status from server
    socialStore.syncFromServer(user.id, currentUserId);
    return unsub;
  }, [user.id, currentUserId]);

  const handleFollow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!authUser) return;
    socialStore.toggleFollow(
      user.id,
      currentUserId,
      authUser.displayName || authUser.username || "Unbekannt",
      authUser.avatar || "",
    );
  };

  const pad = size === "xs" ? "px-3 py-1 text-[10px]" : "px-4 py-1.5 text-[11px]";

  return (
    <button
      onClick={handleFollow}
      className={`${pad} rounded-full transition-all duration-200`}
      style={{
        background: following ? "transparent" : "#32CD32",
        border: following ? "1px solid #32CD32" : "none",
        color: following ? "#32CD32" : "#000",
        fontWeight: 600,
        boxShadow: following ? "none" : "0 0 10px rgba(50,205,50,0.3)",
      }}
    >
      {following ? "Folge ich ✓" : "Folgen"}
    </button>
  );
}

// ── TrendingCard ─────────────────────────────────────────────────────────────

function TrendingCard({
  user,
  currentUserId,
  onPress,
  showNew,
}: {
  user: AnyUser;
  currentUserId: string;
  onPress: () => void;
  showNew?: boolean;
}) {
  return (
    <motion.div
      whileTap={{ scale: 0.96 }}
      onClick={onPress}
      className="flex-shrink-0 flex flex-col items-center gap-2 p-4 rounded-2xl cursor-pointer"
      style={{ background: "#1A1A1A", border: "1px solid #2A2A2A", minWidth: "120px" }}
    >
      <div className="relative">
        <img
          src={user.avatar}
          alt={user.username}
          className="w-14 h-14 rounded-full object-cover"
          style={{ border: "2px solid #32CD32" }}
        />
        {user.isOnline && (
          <div
            className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full"
            style={{ background: "#32CD32", border: "2px solid #1A1A1A" }}
          />
        )}
        {showNew && (
          <div
            className="absolute -top-1 -right-1 px-1.5 rounded-full text-[9px] text-black"
            style={{ background: "#FFD700", fontWeight: 700 }}
          >
            NEU
          </div>
        )}
      </div>
      <div className="text-center">
        <p className="text-xs text-white truncate" style={{ fontWeight: 600, maxWidth: "90px" }}>
          @{user.username}
        </p>
        <p className="text-[10px] mt-0.5" style={{ color: "#A0A0A0" }}>
          {formatCount(user.likesCount ?? 0)} Likes
        </p>
      </div>
      <div className="flex gap-1">
        {user.isVerified && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: "rgba(50,205,50,0.2)", color: "#32CD32" }}>
            ✓
          </span>
        )}
        {user.isPremium && <span className="text-sm">💎</span>}
      </div>
      <FollowBtn user={user} currentUserId={currentUserId} size="xs" />
    </motion.div>
  );
}

// ── RecommendedCard ──────────────────────────────────────────────────────────

function RecommendedCard({
  user,
  currentUserId,
  onPress,
}: {
  user: AnyUser;
  currentUserId: string;
  onPress: () => void;
}) {
  const fc = user.followerCount ?? user.friendsCount ?? 0;

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      onClick={onPress}
      className="flex flex-col items-center gap-2 p-4 rounded-2xl cursor-pointer"
      style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
    >
      <div className="relative">
        {user.coverImage && (
          <div className="absolute -top-4 -left-4 -right-4 h-10 overflow-hidden rounded-t-2xl">
            <img src={user.coverImage} alt="" className="w-full h-full object-cover opacity-40" />
          </div>
        )}
        <img
          src={user.avatar}
          alt={user.username}
          className="w-12 h-12 rounded-full object-cover relative z-10"
          style={{ border: "2px solid #32CD32" }}
        />
        {user.isOnline && (
          <div
            className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full z-10"
            style={{ background: "#32CD32", border: "2px solid #1A1A1A" }}
          />
        )}
      </div>
      <div className="text-center">
        <p className="text-xs text-white" style={{ fontWeight: 600 }}>
          @{user.username}
        </p>
        <div className="flex items-center justify-center gap-1 mt-1">
          {user.isVerified && (
            <span className="text-[9px] px-1 py-0.5 rounded-full" style={{ background: "rgba(50,205,50,0.2)", color: "#32CD32" }}>
              ✓
            </span>
          )}
          {user.isPremium && <span className="text-xs">💎</span>}
        </div>
        <p className="text-[10px] mt-1" style={{ color: "#A0A0A0" }}>
          {formatCount(fc)} Follower
        </p>
      </div>
      <FollowBtn user={user} currentUserId={currentUserId} />
    </motion.div>
  );
}

// ── UserListCard ─────────────────────────────────────────────────────────────

function UserListCard({
  user,
  currentUserId,
  onPress,
}: {
  user: AnyUser;
  currentUserId: string;
  onPress: () => void;
}) {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={onPress}
      className="flex items-center gap-3 p-3 rounded-2xl cursor-pointer"
      style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
    >
      <div className="relative">
        <img
          src={user.avatar}
          alt={user.username}
          className="w-12 h-12 rounded-full object-cover"
          style={{ border: "2px solid #32CD32" }}
        />
        {user.isOnline && (
          <div
            className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full"
            style={{ background: "#32CD32", border: "2px solid #1A1A1A" }}
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <span className="text-sm text-white" style={{ fontWeight: 600 }}>
            @{user.username}
          </span>
          {user.isVerified && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: "rgba(50,205,50,0.2)", color: "#32CD32" }}>
              ✓
            </span>
          )}
          {user.isPremium && <span className="text-sm">💎</span>}
        </div>
        <p className="text-xs truncate mt-0.5" style={{ color: "#A0A0A0" }}>
          {user.bio || `${formatCount(user.followerCount ?? user.friendsCount ?? 0)} Follower`}
        </p>
      </div>
      <FollowBtn user={user} currentUserId={currentUserId} />
    </motion.div>
  );
}