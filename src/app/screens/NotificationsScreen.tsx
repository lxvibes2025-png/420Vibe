import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Check, RefreshCw } from "lucide-react";
import { users } from "../data/mockData";
import { useAuth } from "../lib/AuthContext";
import { supabase } from "../lib/supabase";
import * as api from "../lib/api";
import { GuestLockOverlay } from "../components/GuestLockOverlay";

interface Notif {
  id: string;
  userId?: string;
  type: "like" | "follow" | "friend_request" | "comment" | string;
  message: string;
  fromUsername?: string;
  fromAvatar?: string;
  timestamp?: string;
  createdAt?: number;
  isRead: boolean;
}

const NOTIF_ICONS: Record<string, string> = {
  like: "❤️",
  follow: "➕",
  friend_request: "👥",
  comment: "💬",
};

export function NotificationsScreen() {
  const navigate = useNavigate();
  const { userId, isDemoMode } = useAuth();
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifs = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await api.getNotifications(userId);
      setNotifs(data);
    } catch (e) {
      console.error("Load notifications failed:", e);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadNotifs();

    // Subscribe to realtime notifications
    const channel = supabase.channel(`420v-notifs-${userId}`)
      .on("broadcast", { event: "new_notification" }, ({ payload }) => {
        setNotifs((prev) => [{ ...payload, isRead: false }, ...prev]);
      })
      .subscribe();

    // Poll every 30s
    const interval = setInterval(loadNotifs, 30_000);

    return () => {
      channel.unsubscribe();
      clearInterval(interval);
    };
  }, [userId, loadNotifs]);

  const handleMarkAllRead = async () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await api.markAllRead(userId);
    } catch (e) {
      console.error("Mark all read failed:", e);
    }
  };

  const handleMarkRead = (id: string) => {
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const formatTime = (n: Notif) => {
    if (n.createdAt) {
      const diff = Date.now() - n.createdAt;
      if (diff < 60000) return "Gerade eben";
      if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
      if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
      return `${Math.floor(diff / 86400000)}d`;
    }
    return n.timestamp || "";
  };

  const unreadCount = notifs.filter((n) => !n.isRead).length;
  const unread = notifs.filter((n) => !n.isRead);
  const read = notifs.filter((n) => n.isRead);

  if (isDemoMode) {
    return (
      <GuestLockOverlay
        fullPage
        icon="🔔"
        title="Benachrichtigungen nur für Mitglieder"
        subtitle="Registriere dich kostenlos um Likes, Kommentare und Follower-Benachrichtigungen zu sehen."
      />
    );
  }

  return (
    <div
      className="w-full min-h-full"
      style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 pt-6 pb-4 sticky top-0 z-10"
        style={{ borderBottom: "1px solid #1E1E1E", background: "#0D0D0D" }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: "#1A1A1A" }}
          >
            <ArrowLeft size={18} color="#fff" />
          </button>
          <div>
            <h1 className="text-base text-white" style={{ fontWeight: 700 }}>
              Benachrichtigungen
            </h1>
            {unreadCount > 0 && (
              <p className="text-xs" style={{ color: "#32CD32" }}>
                {unreadCount} ungelesen
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Refresh */}
          <button
            onClick={loadNotifs}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: "#1A1A1A" }}
          >
            <RefreshCw size={15} color="#A0A0A0" />
          </button>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs"
              style={{
                background: "rgba(50,205,50,0.1)",
                border: "1px solid rgba(50,205,50,0.2)",
                color: "#32CD32",
                fontWeight: 600,
              }}
            >
              <Check size={12} />
              Alle gelesen
            </button>
          )}
        </div>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="flex flex-col gap-0">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-4">
              <div className="w-12 h-12 rounded-full animate-pulse" style={{ background: "#1E1E1E" }} />
              <div className="flex-1 flex flex-col gap-2">
                <div className="w-3/4 h-3 rounded animate-pulse" style={{ background: "#1E1E1E" }} />
                <div className="w-1/3 h-2.5 rounded animate-pulse" style={{ background: "#1E1E1E" }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && notifs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center"
            style={{ background: "rgba(50,205,50,0.08)", border: "1px solid rgba(50,205,50,0.2)" }}
          >
            <span className="text-2xl">🔔</span>
          </div>
          <p className="text-sm" style={{ color: "#505050" }}>
            Keine Benachrichtigungen
          </p>
        </div>
      )}

      {/* Unread section */}
      <AnimatePresence>
        {unread.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4 mb-2"
          >
            <p className="px-4 text-xs mb-2" style={{ color: "#A0A0A0", fontWeight: 600, letterSpacing: "0.08em" }}>
              NEU
            </p>
            {unread.map((notif) => (
              <NotifItem
                key={notif.id}
                notif={notif}
                timeStr={formatTime(notif)}
                icon={NOTIF_ICONS[notif.type] || "🔔"}
                onPress={() => {
                  handleMarkRead(notif.id);
                  if (notif.userId) navigate(`/profile/${notif.userId}`);
                }}
                isNew
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Read section */}
      {read.length > 0 && (
        <div className="mt-4">
          <p className="px-4 text-xs mb-2" style={{ color: "#A0A0A0", fontWeight: 600, letterSpacing: "0.08em" }}>
            FRÜHER
          </p>
          {read.map((notif) => (
            <NotifItem
              key={notif.id}
              notif={notif}
              timeStr={formatTime(notif)}
              icon={NOTIF_ICONS[notif.type] || "🔔"}
              onPress={() => {
                if (notif.userId) navigate(`/profile/${notif.userId}`);
              }}
              isNew={false}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── NotifItem ─────────────────────────────────────────────────────────────────

function NotifItem({
  notif,
  timeStr,
  icon,
  onPress,
  isNew,
}: {
  notif: Notif;
  timeStr: string;
  icon: string;
  onPress: () => void;
  isNew: boolean;
}) {
  // Resolve avatar: backend notif has fromAvatar, legacy has userId
  const fromAvatar =
    notif.fromAvatar ||
    users.find((u) => u.id === notif.userId)?.avatar ||
    "";
  const fromUsername =
    notif.fromUsername ||
    users.find((u) => u.id === notif.userId)?.username ||
    "Unbekannt";

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      onClick={onPress}
      className="w-full flex items-center gap-3 px-4 py-4 transition-all text-left"
      style={{
        background: isNew ? "rgba(50,205,50,0.04)" : "transparent",
        borderLeft: isNew ? "3px solid #32CD32" : "3px solid transparent",
      }}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        {fromAvatar ? (
          <img
            src={fromAvatar}
            alt={fromUsername}
            className="w-12 h-12 rounded-full object-cover"
            style={{ border: isNew ? "2px solid #32CD32" : "2px solid #2A2A2A" }}
          />
        ) : (
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center"
            style={{ background: "#1A1A1A", border: "2px solid #2A2A2A" }}
          >
            <span className="text-xl">{icon}</span>
          </div>
        )}
        <div
          className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[11px]"
          style={{ background: "#1A1A1A", border: "1.5px solid #0D0D0D" }}
        >
          {icon}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm leading-snug" style={{ color: isNew ? "#fff" : "#C0C0C0" }}>
          <span style={{ fontWeight: 700 }}>@{fromUsername}</span>{" "}
          <span style={{ fontWeight: 400 }}>{notif.message}</span>
        </p>
        <p className="text-xs mt-1" style={{ color: isNew ? "#32CD32" : "#505050" }}>
          {timeStr}
        </p>
      </div>

      {/* Unread dot */}
      {isNew && (
        <div
          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
          style={{ background: "#32CD32", boxShadow: "0 0 6px rgba(50,205,50,0.6)" }}
        />
      )}
    </motion.button>
  );
}