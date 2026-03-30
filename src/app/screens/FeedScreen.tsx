import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  ChevronUp,
  ChevronDown,
  Users,
  Sparkles,
  RefreshCw,
  UserPlus,
} from "lucide-react";
import {
  formatCount,
  getAllPostsWithLocal,
  getFriendsFeedPosts,
  getCommentCount,
  type Post,
} from "../data/mockData";
import { useAuth } from "../lib/AuthContext";
import { CommentSheet } from "../components/CommentSheet";
import { socialStore } from "../lib/socialStore";
import * as api from "../lib/api";
import { GuestLockOverlay } from "../components/GuestLockOverlay";

type FeedTab = "alle" | "freunde";

function getFeedSnapshotId(posts: Post[]): string {
  return posts.map((p) => p.id).join(",");
}

export function FeedScreen() {
  const navigate = useNavigate();
  const { userId, isDemoMode } = useAuth();

  const [activeTab, setActiveTab] = useState<FeedTab>("alle");
  const [followedIds, setFollowedIds] = useState<string[]>([]);

  useEffect(() => {
    const load = () => {
      try {
        const raw = localStorage.getItem("420vibes_social_v3");
        if (raw) setFollowedIds(JSON.parse(raw).followed ?? []);
      } catch {}
    };
    load();
    const unsub = socialStore.subscribe(load);
    return unsub;
  }, []);

  // ── Server-Posts + lokale Posts mergen ─────────────────────────────────────
  const [serverPosts, setServerPosts] = useState<Post[]>([]);
  const [serverLoading, setServerLoading] = useState(false);

  const loadServerPosts = useCallback(async () => {
    setServerLoading(true);
    try {
      const data = await api.getPosts();
      if (Array.isArray(data)) setServerPosts(data);
    } catch (e) {
      console.error("Feed: Server-Posts konnten nicht geladen werden:", e);
    } finally {
      setServerLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServerPosts();
  }, [loadServerPosts]);

  /** Merged feed: Server-Posts + lokale Posts (dedup by ID), neueste zuerst */
  const buildFeedPosts = useCallback(
    (tab: FeedTab): Post[] => {
      const localPosts = getAllPostsWithLocal(); // localStorage
      // Merge: Server-Posts haben Priorität (gleiche ID → Server gewinnt)
      const serverIds = new Set(serverPosts.map((p) => p.id));
      const localOnly = localPosts.filter((p) => !serverIds.has(p.id));
      const merged = [...serverPosts, ...localOnly].sort((a, b) => {
        const tA = new Date(a.timestamp).getTime();
        const tB = new Date(b.timestamp).getTime();
        return tB - tA;
      });
      if (tab === "freunde") {
        return merged.filter((p) => followedIds.includes(p.userId));
      }
      return merged;
    },
    [serverPosts, followedIds],
  );

  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const lastSnapshotRef = useRef<string>("");
  const [newPostsAvailable, setNewPostsAvailable] = useState(false);

  const reloadFeed = useCallback(
    (tab: FeedTab = activeTab, resetIndex = false) => {
      const fresh = buildFeedPosts(tab);
      setFeedPosts(fresh);
      setNewPostsAvailable(false);
      lastSnapshotRef.current = getFeedSnapshotId(fresh);
      if (resetIndex) setCurrentIndex(0);
    },
    [activeTab, buildFeedPosts],
  );

  // Neu bauen wenn Server-Posts ankommen oder Tab wechselt
  useEffect(() => {
    reloadFeed(activeTab, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverPosts, activeTab, followedIds]);

  const handleTabChange = (tab: FeedTab) => {
    setActiveTab(tab);
    reloadFeed(tab, true);
  };

  useEffect(() => {
    const onFocus = () => {
      loadServerPosts();
      const fresh = buildFeedPosts(activeTab);
      if (getFeedSnapshotId(fresh) !== lastSnapshotRef.current) setNewPostsAvailable(true);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [activeTab, buildFeedPosts, loadServerPosts]);

  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [savedMap, setSavedMap] = useState<Record<string, boolean>>({});
  const [heartAnim, setHeartAnim] = useState(false);
  const [commentSheetPostId, setCommentSheetPostId] = useState<string | null>(null);
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});

  // Like-Status aus localStorage laden (persistent über Reloads)
  const LIKES_CACHE_KEY = userId ? `420v_user_likes_${userId}` : null;

  const loadLikesFromCache = useCallback((): Record<string, boolean> => {
    if (!LIKES_CACHE_KEY) return {};
    try {
      return JSON.parse(localStorage.getItem(LIKES_CACHE_KEY) || "{}");
    } catch { return {}; }
  }, [LIKES_CACHE_KEY]);

  const saveLikesToCache = useCallback((map: Record<string, boolean>) => {
    if (!LIKES_CACHE_KEY) return;
    try { localStorage.setItem(LIKES_CACHE_KEY, JSON.stringify(map)); } catch {}
  }, [LIKES_CACHE_KEY]);

  useEffect(() => {
    // Beim Start: gecachte Likes laden
    const cached = loadLikesFromCache();
    setLikedMap((prev) => ({ ...cached, ...prev }));
  }, [loadLikesFromCache]);

  useEffect(() => {
    setLikedMap((prev) => {
      const cached = loadLikesFromCache();
      const next = { ...prev };
      feedPosts.forEach((p) => {
        // Gecachter Wert hat Vorrang vor Server-Default (isLiked ist oft false)
        if (!(p.id in next) && !(p.id in cached)) next[p.id] = p.isLiked;
        else if (!(p.id in next)) next[p.id] = cached[p.id];
      });
      return next;
    });
    setLikeCounts((prev) => {
      const next = { ...prev };
      feedPosts.forEach((p) => { if (!(p.id in next)) next[p.id] = p.likes; });
      return next;
    });
    setCommentCounts((prev) => {
      const next = { ...prev };
      feedPosts.forEach((p) => { if (!(p.id in next)) next[p.id] = getCommentCount(p.id); });
      return next;
    });
  }, [feedPosts]);

  const touchStartY = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);

  const currentPost = feedPosts[currentIndex];
  const postUser = currentPost
    ? {
        id: currentPost.userId,
        username: "Unbekannt",
        displayName: "Unbekannt",
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentPost.userId}`,
        isVerified: false,
        isPremium: false,
        postsCount: 0,
        friendsCount: 0,
        likesCount: 0,
        isOnline: false,
      }
    : null;

  // User-Daten für aktuellen Post vom Server nachladen
  const [postUserData, setPostUserData] = useState<Record<string, any>>({});
  useEffect(() => {
    if (!currentPost?.userId) return;
    const uid = currentPost.userId;
    if (postUserData[uid]) return; // bereits geladen
    api.getUser(uid).then((u) => {
      if (u?.id) setPostUserData((prev) => ({ ...prev, [uid]: u }));
    }).catch(() => {});
  }, [currentPost?.userId]);

  const resolvedPostUser = currentPost
    ? (postUserData[currentPost.userId] ?? postUser)
    : null;

  const goNext = useCallback(() => {
    if (currentIndex < feedPosts.length - 1) { setCurrentIndex((i) => i + 1); setHeartAnim(false); }
  }, [currentIndex, feedPosts.length]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) { setCurrentIndex((i) => i - 1); setHeartAnim(false); }
  }, [currentIndex]);

  const handleLike = useCallback((postId: string, postOwnerId?: string) => {
    if (!userId) return;
    const wasLiked = likedMap[postId] ?? false;
    const newLiked = !wasLiked;

    // 1. Sofortiges UI-Update (optimistisch)
    setLikedMap((prev) => {
      const next = { ...prev, [postId]: newLiked };
      saveLikesToCache(next); // in localStorage persistieren
      return next;
    });
    setLikeCounts((prev) => ({
      ...prev,
      [postId]: newLiked ? (prev[postId] ?? 0) + 1 : Math.max(0, (prev[postId] ?? 0) - 1),
    }));
    if (newLiked) { setHeartAnim(true); setTimeout(() => setHeartAnim(false), 1000); }

    // 2. Server-seitig persistieren – KEIN Rollback bei Fehler
    // Der lokale Cache bleibt immer gültig, selbst wenn der Server kurz nicht erreichbar ist
    api.likePost(postId, userId, postOwnerId).then((res) => {
      if (res?.likes !== undefined) {
        // Server-Zähler ist die verlässlichere Quelle
        setLikeCounts((prev) => ({ ...prev, [postId]: res.likes }));
        setLikedMap((prev) => {
          const next = { ...prev, [postId]: res.liked };
          saveLikesToCache(next);
          return next;
        });
      }
    }).catch((err) => {
      // Kein Rollback – optimistisches UI bleibt stehen
      console.warn("Like server sync fehlgeschlagen (lokaler Status bleibt):", err.message);
    });
  }, [userId, likedMap, saveLikesToCache]);

  const handleDoubleTap = () => {
    if (!currentPost) return;
    const now = Date.now();
    if (now - lastTapRef.current < 300) handleLike(currentPost.id, currentPost.userId);
    lastTapRef.current = now;
  };

  const handleTouchStart = (e: React.TouchEvent) => { touchStartY.current = e.touches[0].clientY; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const diff = touchStartY.current - e.changedTouches[0].clientY;
    if (Math.abs(diff) > 50) { if (diff > 0) goNext(); else goPrev(); }
    touchStartY.current = null;
  };

  const isEmptyFriendsFeed = activeTab === "freunde" && feedPosts.length === 0;

  // Shared header content (logo + tabs)
  const TopBar = ({ stopProp = false }: { stopProp?: boolean }) => (
    <div className="absolute top-0 left-0 right-0 z-10">
      {/* Row 1: Logo centered */}
      <div
        className="flex items-center justify-center px-4 pt-5 pb-1"
        onClick={stopProp ? (e) => e.stopPropagation() : undefined}
      >
        <div className="flex flex-col items-center">
          <span
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 900,
              fontSize: "26px",
              letterSpacing: "-0.5px",
              background: "linear-gradient(135deg, #32CD32 0%, #7FFF00 60%, #FFD700 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              lineHeight: 1,
            }}
          >
            420 Vibes
          </span>
          <span
            style={{
              fontSize: "8px",
              letterSpacing: "3px",
              color: "rgba(50,205,50,0.6)",
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              textTransform: "uppercase",
              marginTop: "1px",
            }}
          >
            Social
          </span>
        </div>
      </div>

      {/* Row 2: Tab buttons */}
      <div
        className="flex items-center justify-center gap-2 px-4 pt-1 pb-2"
        onClick={stopProp ? (e) => e.stopPropagation() : undefined}
      >
        <TabPill
          label="Für dich"
          icon={<Sparkles size={12} />}
          active={activeTab === "alle"}
          onClick={() => handleTabChange("alle")}
        />
        <TabPill
          label="Freunde"
          icon={<Users size={12} />}
          active={activeTab === "freunde"}
          onClick={() => handleTabChange("freunde")}
          badge="Beta"
        />
      </div>
    </div>
  );

  return (
    <div
      className="relative w-full bg-black overflow-hidden"
      style={{ height: "100%", minHeight: "640px" }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={handleDoubleTap}
    >
      {/* ── Gast-Modus: leerer Feed mit Registrierungs-CTA ── */}
      {isDemoMode && (
        <div
          className="absolute inset-0 z-20 flex flex-col overflow-y-auto"
          style={{ background: "#0D0D0D" }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Logo-Header */}
          <div className="flex flex-col items-center pt-14 pb-4">
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 900,
                fontSize: "28px",
                letterSpacing: "-0.5px",
                background: "linear-gradient(135deg, #32CD32 0%, #7FFF00 60%, #FFD700 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              420 Vibes
            </span>
            <span
              style={{
                fontSize: "8px",
                letterSpacing: "3px",
                color: "rgba(50,205,50,0.6)",
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                textTransform: "uppercase",
                marginTop: "2px",
              }}
            >
              Social
            </span>
          </div>

          {/* Gast-Banner */}
          <GuestLockOverlay />

          {/* Teaser-Cards (gesperrt) */}
          <div className="px-4 mt-2 flex flex-col gap-3">
            {[
              { emoji: "🌿", label: "Community-Posts", sub: "Entdecke was andere teilen" },
              { emoji: "💬", label: "Kommentare & Likes", sub: "Reagiere auf Beiträge" },
              { emoji: "🔁", label: "Reposts & Saves", sub: "Teile deine Lieblinge" },
              { emoji: "👥", label: "Freunde-Feed", sub: "Folge deinen Lieblings-Usern" },
            ].map((item) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-4 p-4 rounded-2xl"
                style={{ background: "#111", border: "1px solid #1E1E1E" }}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
                  style={{ background: "rgba(50,205,50,0.06)", border: "1px solid rgba(50,205,50,0.12)" }}
                >
                  {item.emoji}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold" style={{ color: "#C0C0C0" }}>{item.label}</p>
                  <p className="text-xs mt-0.5" style={{ color: "#404040" }}>{item.sub}</p>
                </div>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: "#1A1A1A" }}
                >
                  <span className="text-sm">🔒</span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* CTA am Ende */}
          <div className="px-4 mt-6 mb-8 flex flex-col gap-3">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => { import("../lib/AuthContext").then(({ useAuth: _ }) => {}); navigate("/login"); }}
              className="w-full py-4 rounded-2xl text-black font-bold text-sm"
              style={{
                background: "linear-gradient(135deg, #32CD32, #28A428)",
                boxShadow: "0 0 24px rgba(50,205,50,0.35)",
                fontFamily: "Inter, sans-serif",
              }}
            >
              Jetzt kostenlos registrieren 🌱
            </motion.button>
            <p className="text-center text-xs" style={{ color: "#404040", fontFamily: "Inter, sans-serif" }}>
              Kostenlos · 18+ · Kein Spam
            </p>
          </div>
        </div>
      )}

      {/* New posts pill */}
      <AnimatePresence>
        {newPostsAvailable && (
          <motion.button
            initial={{ opacity: 0, y: -16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            onClick={(e) => { e.stopPropagation(); reloadFeed(activeTab, true); }}
            className="absolute z-[60] flex items-center gap-2 px-4 py-2.5 rounded-full text-sm"
            style={{
              top: "80px",
              left: "50%",
              transform: "translateX(-50%)",
              background: "rgba(50,205,50,0.92)",
              backdropFilter: "blur(12px)",
              color: "#000",
              fontWeight: 700,
              boxShadow: "0 4px 20px rgba(50,205,50,0.5)",
              fontFamily: "Inter, sans-serif",
            }}
          >
            <RefreshCw size={14} />
            Neue Posts verfügbar
          </motion.button>
        )}
      </AnimatePresence>

      {/* Empty friends feed */}
      {isEmptyFriendsFeed && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center px-8 z-10"
          style={{ background: "#0D0D0D" }}
          onClick={(e) => e.stopPropagation()}
        >
          <TopBar />
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-4 text-center"
          >
            <div
              className="w-20 h-20 rounded-3xl flex items-center justify-center"
              style={{ background: "rgba(50,205,50,0.07)", border: "1px solid rgba(50,205,50,0.15)" }}
            >
              <Users size={36} color="rgba(50,205,50,0.5)" />
            </div>
            <div>
              <p className="text-white font-bold text-base mb-2" style={{ fontFamily: "Inter, sans-serif" }}>
                Noch keine Freunde-Posts
              </p>
              <p className="text-sm leading-relaxed" style={{ color: "#505050", fontFamily: "Inter, sans-serif" }}>
                Folge anderen Usern, um ihre Beiträge hier zu sehen 🌿
              </p>
            </div>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => navigate("/explore")}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl text-sm mt-2"
              style={{
                background: "linear-gradient(135deg, #32CD32, #28A428)",
                color: "#000",
                fontWeight: 700,
                fontFamily: "Inter, sans-serif",
                boxShadow: "0 0 20px rgba(50,205,50,0.35)",
              }}
            >
              <UserPlus size={16} />
              User entdecken & folgen
            </motion.button>
          </motion.div>
        </div>
      )}

      {/* Main feed */}
      {!isEmptyFriendsFeed && currentPost && (
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPost.id}
            className="absolute inset-0"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {/* Background */}
            <img
              src={currentPost.image}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              draggable={false}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.3) 40%, rgba(0,0,0,0.15) 60%, rgba(0,0,0,0.55) 100%)",
              }}
            />

            {/* Top bar (logo + tabs, no stories) */}
            <TopBar stopProp />

            {/* Right action buttons */}
            <div
              className="absolute right-3 flex flex-col items-center gap-4 z-10"
              style={{ bottom: "clamp(72px, 18vw, 96px)" }}
              onClick={(e) => e.stopPropagation()}
            >
              {resolvedPostUser && (
                <div className="relative">
                  <img
                    src={resolvedPostUser.avatar}
                    className="w-10 h-10 rounded-full object-cover cursor-pointer"
                    style={{ border: "2px solid #32CD32" }}
                    alt={resolvedPostUser.username}
                    onClick={() => navigate(`/profile/${resolvedPostUser.id}`)}
                  />
                  <div
                    className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full flex items-center justify-center"
                    style={{ background: "#32CD32" }}
                  >
                    <span className="text-[9px] text-black font-bold">+</span>
                  </div>
                </div>
              )}

              <ActionBtn
                icon={<Heart size={24} fill={likedMap[currentPost.id] ? "#FF4444" : "none"} color={likedMap[currentPost.id] ? "#FF4444" : "#fff"} strokeWidth={1.8} />}
                label={formatCount(likeCounts[currentPost.id] ?? 0)}
                onClick={() => handleLike(currentPost.id)}
                active={likedMap[currentPost.id]}
                activeColor="#FF4444"
              />
              <ActionBtn
                icon={<MessageCircle size={24} color="#fff" strokeWidth={1.8} />}
                label={formatCount(commentCounts[currentPost.id] ?? 0)}
                onClick={() => setCommentSheetPostId(currentPost.id)}
              />
              <ActionBtn
                icon={<Bookmark size={24} fill={savedMap[currentPost.id] ? "#FFD700" : "none"} color={savedMap[currentPost.id] ? "#FFD700" : "#fff"} strokeWidth={1.8} />}
                label="Save"
                onClick={() => setSavedMap((prev) => ({ ...prev, [currentPost.id]: !prev[currentPost.id] }))}
                active={savedMap[currentPost.id]}
                activeColor="#FFD700"
              />
              <ActionBtn
                icon={<Share2 size={24} color="#fff" strokeWidth={1.8} />}
                label="Share"
                onClick={() => {}}
              />
            </div>

            {/* Bottom info */}
            <div
              className="absolute left-4 right-16 z-10"
              style={{ bottom: "clamp(58px, 14vw, 76px)" }}
            >
              {resolvedPostUser && (
                <div
                  className="flex items-center gap-2 mb-1.5 cursor-pointer"
                  onClick={(e) => { e.stopPropagation(); navigate(`/profile/${resolvedPostUser.id}`); }}
                >
                  <span className="text-sm" style={{ color: "#fff", fontFamily: "Inter, sans-serif", fontWeight: 600 }}>
                    @{resolvedPostUser.username}
                  </span>
                  {resolvedPostUser.isVerified && (
                    <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: "rgba(50,205,50,0.25)", color: "#32CD32" }}>✓</span>
                  )}
                  {resolvedPostUser.isPremium && <span className="text-sm">💎</span>}
                </div>
              )}
              <p className="text-xs leading-snug line-clamp-2" style={{ color: "rgba(255,255,255,0.88)", fontFamily: "Inter, sans-serif" }}>
                {currentPost.caption}
              </p>
              {currentPost.category && (
                <div
                  className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full text-xs"
                  style={{ background: "rgba(50,205,50,0.15)", border: "1px solid rgba(50,205,50,0.3)", color: "#32CD32", fontFamily: "Inter, sans-serif" }}
                >
                  🌿 {currentPost.category}
                </div>
              )}
              {currentPost.timestamp && isIsoTimestamp(currentPost.timestamp) && (
                <div
                  className="inline-flex items-center gap-1 mt-1 ml-1 px-2 py-0.5 rounded-full text-[10px]"
                  style={{ background: "rgba(255,215,0,0.12)", border: "1px solid rgba(255,215,0,0.25)", color: "#FFD700", fontFamily: "Inter, sans-serif" }}
                >
                  ✨ Neu · {timeAgoShort(currentPost.timestamp)}
                </div>
              )}
            </div>

            {/* Double-tap heart */}
            <AnimatePresence>
              {heartAnim && (
                <motion.div
                  className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
                  initial={{ scale: 0, opacity: 1 }}
                  animate={{ scale: [0, 1.3, 1] }}
                  exit={{ scale: 1.5, opacity: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <Heart size={80} fill="#FF4444" color="#FF4444" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Scroll indicator */}
            <div className="absolute right-4 z-10" style={{ top: "100px" }} onClick={(e) => e.stopPropagation()}>
              <div className="flex flex-col gap-1">
                {feedPosts.slice(0, 20).map((_, i) => (
                  <div
                    key={i}
                    className="w-1 rounded-full transition-all duration-300"
                    style={{
                      height: i === currentIndex ? "24px" : "6px",
                      background: i === currentIndex ? "#32CD32" : "rgba(255,255,255,0.3)",
                      boxShadow: i === currentIndex ? "0 0 6px rgba(50,205,50,0.6)" : "none",
                    }}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      {/* Desktop nav arrows */}
      {!isEmptyFriendsFeed && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-20 flex-col gap-2 z-10 hidden md:flex" onClick={(e) => e.stopPropagation()}>
          <button onClick={goPrev} disabled={currentIndex === 0} className="opacity-50 hover:opacity-100 transition-opacity">
            <ChevronUp size={24} color="#fff" />
          </button>
          <button onClick={goNext} disabled={currentIndex === feedPosts.length - 1} className="opacity-50 hover:opacity-100 transition-opacity">
            <ChevronDown size={24} color="#fff" />
          </button>
        </div>
      )}

      {/* Comment Sheet */}
      {commentSheetPostId && (
        <CommentSheet
          postId={commentSheetPostId}
          postAuthorId={feedPosts.find((p) => p.id === commentSheetPostId)?.userId ?? ""}
          open={!!commentSheetPostId}
          onClose={() => setCommentSheetPostId(null)}
          onCommentCountChange={(count) => setCommentCounts((prev) => ({ ...prev, [commentSheetPostId]: count }))}
        />
      )}
    </div>
  );
}

// ─── Tab Pill ─────────────────────────────────────────────────────────────────
function TabPill({ label, icon, active, onClick, badge }: {
  label: string; icon: React.ReactNode; active: boolean; onClick: () => void; badge?: string;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      className="relative flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs transition-all duration-200"
      style={{
        background: active ? "rgba(50,205,50,0.22)" : "rgba(255,255,255,0.08)",
        border: active ? "1px solid rgba(50,205,50,0.5)" : "1px solid rgba(255,255,255,0.1)",
        color: active ? "#32CD32" : "rgba(255,255,255,0.6)",
        fontWeight: active ? 700 : 500,
        fontFamily: "Inter, sans-serif",
        backdropFilter: "blur(8px)",
        boxShadow: active ? "0 0 10px rgba(50,205,50,0.2)" : "none",
      }}
    >
      <span style={{ color: active ? "#32CD32" : "rgba(255,255,255,0.5)" }}>{icon}</span>
      {label}
      {badge && (
        <span className="px-1.5 py-0.5 rounded-full text-[9px]" style={{ background: "rgba(255,215,0,0.15)", border: "1px solid rgba(255,215,0,0.3)", color: "#FFD700", fontWeight: 700 }}>
          {badge}
        </span>
      )}
    </motion.button>
  );
}

// ─── Action Button ────────────────────────────────────────────────────────────
function ActionBtn({ icon, label, onClick, active, activeColor }: {
  icon: React.ReactNode; label: string; onClick: () => void; active?: boolean; activeColor?: string;
}) {
  return (
    <motion.button whileTap={{ scale: 0.85 }} onClick={onClick} className="flex flex-col items-center gap-1">
      <div style={active ? { filter: `drop-shadow(0 0 8px ${activeColor || "#32CD32"})` } : {}}>{icon}</div>
      {label && <span className="text-[11px] text-white" style={{ fontFamily: "Inter, sans-serif" }}>{label}</span>}
    </motion.button>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function isIsoTimestamp(ts: string): boolean {
  return !isNaN(new Date(ts).getTime()) && ts.includes("T");
}

function timeAgoShort(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}T`;
  if (h > 0) return `${h}Std`;
  if (m > 0) return `${m}min`;
  return "jetzt";
}