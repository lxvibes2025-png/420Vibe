import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { Search, Bell, RefreshCw, PenSquare, X, MessageCircle } from "lucide-react";
import { users } from "../data/mockData";
import { useAuth } from "../lib/AuthContext";
import * as api from "../lib/api";
import { GuestLockOverlay } from "../components/GuestLockOverlay";

interface ChatEntry {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerAvatar: string;
  lastMessage: string;
  timestamp: string;
  updatedAt?: number;
  unread: number;
}

export function ChatListScreen() {
  const navigate = useNavigate();
  const { userId, isDemoMode } = useAuth();
  const [query, setQuery] = useState("");
  const [chats, setChats] = useState<ChatEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCompose, setShowCompose] = useState(false);
  const [composeSearch, setComposeSearch] = useState("");

  const loadChats = useCallback(async () => {
    if (!userId) return;
    setError("");
    try {
      const data = await api.getChats(userId);
      // Nur echte Daten – kein Mock-Fallback
      if (Array.isArray(data)) {
        setChats(data);
      }
    } catch (e: any) {
      console.error("Load chats failed:", e);
      setError("Nachrichten konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadChats();
    const interval = setInterval(loadChats, 8_000);
    return () => clearInterval(interval);
  }, [loadChats]);

  // Nur Mock-User als Online-Vorschläge (die bereits in der App sind)
  const onlineUsers = users.filter((u) => u.isOnline && u.id !== userId);

  // User für Compose (alle außer sich selbst)
  const composeUsers = users
    .filter((u) => u.id !== userId)
    .filter(
      (u) =>
        !composeSearch ||
        u.displayName.toLowerCase().includes(composeSearch.toLowerCase()) ||
        u.username.toLowerCase().includes(composeSearch.toLowerCase()),
    );

  const filtered = chats.filter(
    (c) => !query || c.partnerName.toLowerCase().includes(query.toLowerCase()),
  );

  const startChat = (partnerId: string) => {
    setShowCompose(false);
    navigate(`/chat/${partnerId}`);
  };

  if (isDemoMode) {
    return (
      <GuestLockOverlay
        fullPage
        icon="💬"
        title="Chats sind nur für Mitglieder"
        subtitle="Erstelle einen kostenlosen Account und schreibe direkte Nachrichten an andere User."
      />
    );
  }

  return (
    <div
      className="w-full min-h-full"
      style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}
    >
      {/* Compose Sheet */}
      <AnimatePresence>
        {showCompose && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end"
            style={{ background: "rgba(0,0,0,0.7)" }}
            onClick={() => setShowCompose(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="w-full rounded-t-3xl overflow-hidden"
              style={{ background: "#111", maxHeight: "80vh" }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sheet header */}
              <div
                className="flex items-center justify-between px-5 pt-5 pb-4"
                style={{ borderBottom: "1px solid #1A1A1A" }}
              >
                <h3 className="text-white font-bold text-base">Neue Nachricht</h3>
                <button
                  onClick={() => setShowCompose(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: "#1A1A1A" }}
                >
                  <X size={15} color="#A0A0A0" />
                </button>
              </div>

              {/* Search in compose */}
              <div className="px-4 py-3">
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: "#505050" }}
                  />
                  <input
                    autoFocus
                    placeholder="Person suchen..."
                    value={composeSearch}
                    onChange={(e) => setComposeSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl outline-none text-white text-sm"
                    style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
                  />
                </div>
              </div>

              {/* User list */}
              <div className="overflow-y-auto" style={{ maxHeight: "50vh" }}>
                {composeUsers.length === 0 ? (
                  <div className="flex flex-col items-center py-10 gap-2">
                    <span className="text-2xl">🔍</span>
                    <p className="text-sm" style={{ color: "#505050" }}>
                      Niemanden gefunden
                    </p>
                  </div>
                ) : (
                  composeUsers.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => startChat(u.id)}
                      className="w-full flex items-center gap-3 px-5 py-3.5 text-left transition-colors"
                      style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                    >
                      <div className="relative flex-shrink-0">
                        <img
                          src={u.avatar}
                          alt={u.username}
                          className="w-11 h-11 rounded-full object-cover"
                          style={{ border: "2px solid #2A2A2A" }}
                        />
                        {u.isOnline && (
                          <div
                            className="absolute bottom-0 right-0 w-3 h-3 rounded-full"
                            style={{ background: "#32CD32", border: "2px solid #111" }}
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-sm text-white font-semibold truncate">
                            {u.displayName}
                          </span>
                          {u.isPremium && <span className="text-xs">💎</span>}
                          {u.isVerified && (
                            <span className="text-[10px] px-1 rounded-full" style={{ background: "rgba(50,205,50,0.2)", color: "#32CD32" }}>
                              ✓
                            </span>
                          )}
                        </div>
                        <p className="text-xs truncate mt-0.5" style={{ color: "#606060" }}>
                          @{u.username}
                        </p>
                      </div>
                      <div
                        className="text-xs px-3 py-1.5 rounded-xl flex-shrink-0"
                        style={{ background: "rgba(50,205,50,0.1)", color: "#32CD32", fontWeight: 600 }}
                      >
                        Schreiben
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl text-white" style={{ fontWeight: 700 }}>
            Nachrichten 💬
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={loadChats}
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "#1A1A1A" }}
            >
              <RefreshCw size={15} color="#A0A0A0" />
            </button>
            <button
              onClick={() => navigate("/notifications")}
              className="relative w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "#1A1A1A" }}
            >
              <Bell size={18} color="#A0A0A0" />
            </button>
            <button
              onClick={() => setShowCompose(true)}
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, #32CD32, #28A428)",
                boxShadow: "0 0 14px rgba(50,205,50,0.4)",
              }}
            >
              <PenSquare size={15} color="#000" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={16}
            className="absolute left-4 top-1/2 -translate-y-1/2"
            style={{ color: "#505050" }}
          />
          <input
            type="text"
            placeholder="Chat suchen..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl outline-none text-white text-sm"
            style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
            onFocus={(e) => (e.target.style.border = "1px solid #32CD32")}
            onBlur={(e) => (e.target.style.border = "1px solid #2A2A2A")}
          />
        </div>
      </div>

      {/* Online now */}
      {onlineUsers.length > 0 && (
        <div className="mb-4">
          <p className="px-4 text-xs mb-3" style={{ color: "#A0A0A0", fontWeight: 600 }}>
            ONLINE JETZT
          </p>
          <div className="flex gap-3 px-4 overflow-x-auto pb-1 no-scrollbar">
            {onlineUsers.map((u) => (
              <button
                key={u.id}
                onClick={() => navigate(`/chat/${u.id}`)}
                className="flex flex-col items-center gap-1.5 flex-shrink-0"
              >
                <div className="relative">
                  <div
                    className="w-[52px] h-[52px] rounded-full p-[2px]"
                    style={{
                      background: "linear-gradient(135deg, #32CD32, #7FFF00)",
                      boxShadow: "0 0 8px rgba(50,205,50,0.4)",
                    }}
                  >
                    <img
                      src={u.avatar}
                      alt={u.username}
                      className="w-full h-full rounded-full object-cover"
                      style={{ border: "2px solid #0D0D0D" }}
                    />
                  </div>
                  <div
                    className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full"
                    style={{ background: "#32CD32", border: "2px solid #0D0D0D" }}
                  />
                </div>
                <span className="text-[10px] text-white truncate" style={{ maxWidth: "48px" }}>
                  {u.username.split("_")[0].substring(0, 8)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="h-px mx-4 mb-3" style={{ background: "#1E1E1E" }} />

      {/* Loading skeleton */}
      {loading && (
        <div className="flex flex-col">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3.5">
              <div className="w-12 h-12 rounded-full animate-pulse" style={{ background: "#1E1E1E" }} />
              <div className="flex-1 flex flex-col gap-2">
                <div className="w-2/3 h-3 rounded animate-pulse" style={{ background: "#1E1E1E" }} />
                <div className="w-1/2 h-2.5 rounded animate-pulse" style={{ background: "#1E1E1E" }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="flex flex-col items-center py-10 px-6 gap-3">
          <span className="text-2xl">⚠️</span>
          <p className="text-sm text-center" style={{ color: "#FF7070" }}>{error}</p>
          <button
            onClick={loadChats}
            className="px-4 py-2 rounded-xl text-sm"
            style={{ background: "#1A1A1A", color: "#A0A0A0", border: "1px solid #2A2A2A" }}
          >
            Erneut versuchen
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 px-8 gap-4">
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center"
            style={{
              background: "rgba(50,205,50,0.07)",
              border: "1px solid rgba(50,205,50,0.15)",
            }}
          >
            <MessageCircle size={32} color="rgba(50,205,50,0.5)" />
          </div>
          <div className="text-center">
            <p className="text-white font-bold text-base mb-1">
              {query ? "Kein Chat gefunden" : "Keine Nachrichten"}
            </p>
            <p className="text-sm leading-relaxed" style={{ color: "#505050" }}>
              {query
                ? "Versuche einen anderen Namen"
                : "Schreib jemandem aus der Community 💚"}
            </p>
          </div>
          {!query && (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setShowCompose(true)}
              className="px-6 py-3 rounded-2xl text-sm mt-1"
              style={{
                background: "linear-gradient(135deg, #32CD32, #28A428)",
                color: "#000",
                fontWeight: 700,
                boxShadow: "0 0 20px rgba(50,205,50,0.35)",
              }}
            >
              Erste Nachricht senden ✉️
            </motion.button>
          )}
        </div>
      )}

      {/* Chat list */}
      {!loading && !error && filtered.length > 0 && (
        <div className="flex flex-col">
          {filtered.map((chat) => {
            // Versuche Mock-User zu finden für Online-Status
            const partnerMock = users.find((u) => u.id === chat.partnerId);
            const isOnline = partnerMock?.isOnline ?? false;
            const isVerified = partnerMock?.isVerified ?? false;
            const isPremium = partnerMock?.isPremium ?? false;

            return (
              <motion.button
                key={chat.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(`/chat/${chat.partnerId}`)}
                className="flex items-center gap-3 px-4 py-3.5 transition-colors text-left"
                style={{
                  background: chat.unread > 0 ? "rgba(50,205,50,0.04)" : "transparent",
                  borderBottom: "1px solid rgba(255,255,255,0.04)",
                }}
              >
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div
                    className="w-[50px] h-[50px] rounded-full p-[2px]"
                    style={{
                      background: isOnline
                        ? "linear-gradient(135deg, #32CD32, #7FFF00)"
                        : "transparent",
                    }}
                  >
                    <img
                      src={chat.partnerAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${chat.partnerId}`}
                      alt={chat.partnerName}
                      className="w-full h-full rounded-full object-cover"
                      style={{
                        border: isOnline ? "2px solid #0D0D0D" : "2px solid #2A2A2A",
                      }}
                    />
                  </div>
                  {isOnline && (
                    <div
                      className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full"
                      style={{ background: "#32CD32", border: "2px solid #0D0D0D" }}
                    />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center gap-1 mb-0.5">
                    <span className="text-sm text-white truncate" style={{ fontWeight: 600 }}>
                      {chat.partnerName}
                    </span>
                    {isPremium && <span className="text-xs flex-shrink-0">💎</span>}
                    {isVerified && (
                      <span
                        className="text-[10px] px-1 rounded-full flex-shrink-0"
                        style={{ background: "rgba(50,205,50,0.2)", color: "#32CD32" }}
                      >
                        ✓
                      </span>
                    )}
                  </div>
                  <p
                    className="text-xs truncate"
                    style={{
                      color: chat.unread > 0 ? "#C0C0C0" : "#606060",
                      fontWeight: chat.unread > 0 ? 500 : 400,
                    }}
                  >
                    {chat.lastMessage}
                  </p>
                </div>

                {/* Right side */}
                <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                  <span
                    className="text-[10px]"
                    style={{ color: chat.unread > 0 ? "#32CD32" : "#505050" }}
                  >
                    {chat.timestamp}
                  </span>
                  {chat.unread > 0 && (
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-black"
                      style={{ background: "#32CD32", fontWeight: 700 }}
                    >
                      {chat.unread}
                    </div>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      <div className="h-6" />
    </div>
  );
}