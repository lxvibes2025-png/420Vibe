import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  Settings,
  Share2,
  Grid3X3,
  Heart,
  MessageCircle,
  Repeat2,
  X,
  Send,
  MoreHorizontal,
  Bookmark,
  BadgeCheck,
  Copy,
  Check,
  Link,
} from "lucide-react";
import { users, posts as allPosts, formatCount, type Post, getUserLocalPosts, getPostComments, addComment, type Comment } from "../data/mockData";
import { useAuth } from "../lib/AuthContext";
import { useSocial } from "../lib/useSocial";
import * as api from "../lib/api";

// ─── Share Profile Modal ──────────────────────────────────────────────────────

function ShareProfileModal({
  username,
  displayName,
  profileUrl,
  onClose,
}: {
  username: string;
  displayName: string;
  profileUrl: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const encodedUrl = encodeURIComponent(profileUrl);
  const encodedText = encodeURIComponent(`Check out @${username} auf 420 Vibes! 🌿🔥`);

  const shareOptions = [
    {
      name: "WhatsApp",
      color: "#25D366",
      bg: "rgba(37,211,102,0.12)",
      border: "rgba(37,211,102,0.3)",
      emoji: "💬",
      url: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      action: "open",
    },
    {
      name: "Facebook",
      color: "#1877F2",
      bg: "rgba(24,119,242,0.12)",
      border: "rgba(24,119,242,0.3)",
      emoji: "📘",
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      action: "open",
    },
    {
      name: "X / Twitter",
      color: "#E7E9EA",
      bg: "rgba(231,233,234,0.08)",
      border: "rgba(231,233,234,0.2)",
      emoji: "🐦",
      url: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      action: "open",
    },
    {
      name: "Telegram",
      color: "#26A5E4",
      bg: "rgba(38,165,228,0.12)",
      border: "rgba(38,165,228,0.3)",
      emoji: "✈️",
      url: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      action: "open",
    },
    {
      name: "Reddit",
      color: "#FF4500",
      bg: "rgba(255,69,0,0.12)",
      border: "rgba(255,69,0,0.3)",
      emoji: "🤖",
      url: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`,
      action: "open",
    },
    {
      name: "Instagram",
      color: "#E1306C",
      bg: "rgba(225,48,108,0.12)",
      border: "rgba(225,48,108,0.3)",
      emoji: "📸",
      url: null,
      action: "copy", // IG hat keine direkte Web-Share-URL
    },
    {
      name: "TikTok",
      color: "#EE1D52",
      bg: "rgba(238,29,82,0.1)",
      border: "rgba(238,29,82,0.25)",
      emoji: "🎵",
      url: null,
      action: "copy", // TikTok hat keine direkte Web-Share-URL
    },
    {
      name: "E-Mail",
      color: "#FFD700",
      bg: "rgba(255,215,0,0.1)",
      border: "rgba(255,215,0,0.25)",
      emoji: "📧",
      url: `mailto:?subject=${encodeURIComponent(`${displayName} auf 420 Vibes`)}&body=${encodedText}%20${encodedUrl}`,
      action: "open",
    },
  ] as const;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback silently
    }
  };

  const handleShare = async (opt: { url: string | null; action: string }) => {
    if (opt.action === "copy" || !opt.url) {
      await handleCopy();
    } else {
      window.open(opt.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[300] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 120, opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="w-full max-w-sm rounded-t-3xl pb-10"
        style={{ background: "#111111", border: "1px solid #252525" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="w-10 h-1 rounded-full mx-auto mt-3 mb-4" style={{ background: "#333" }} />

        {/* Header */}
        <div className="flex items-center justify-between px-5 mb-5">
          <div>
            <p className="text-white text-base font-bold">Profil teilen 🌿</p>
            <p className="text-xs mt-0.5" style={{ color: "#606060" }}>
              @{username}
            </p>
          </div>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: "#1A1A1A" }}
          >
            <X size={14} color="#A0A0A0" />
          </motion.button>
        </div>

        {/* Share Options Grid */}
        <div className="grid grid-cols-4 gap-3 px-5 mb-5">
          {shareOptions.map((opt) => (
            <motion.button
              key={opt.name}
              whileTap={{ scale: 0.85 }}
              onClick={() => handleShare(opt)}
              className="flex flex-col items-center gap-1.5"
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
                style={{ background: opt.bg, border: `1px solid ${opt.border}` }}
              >
                {opt.emoji}
              </div>
              <span
                className="text-[10px] text-center leading-tight"
                style={{ color: opt.color, fontWeight: 600 }}
              >
                {opt.action === "copy" ? `${opt.name}*` : opt.name}
              </span>
            </motion.button>
          ))}
        </div>

        {/* Hinweis für IG/TikTok */}
        <p className="text-[10px] text-center mb-4 px-5" style={{ color: "#404040" }}>
          * Instagram & TikTok: Link wird in die Zwischenablage kopiert
        </p>

        {/* Copy Link Bar */}
        <div className="px-5">
          <div
            className="flex items-center gap-3 p-3 rounded-2xl"
            style={{ background: "#1A1A1A", border: "1px solid #252525" }}
          >
            <Link size={14} color="#606060" className="flex-shrink-0" />
            <p className="flex-1 text-xs truncate" style={{ color: "#808080" }}>
              {profileUrl}
            </p>
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold flex-shrink-0"
              style={{
                background: copied
                  ? "rgba(50,205,50,0.15)"
                  : "linear-gradient(135deg, #32CD32, #28A428)",
                color: copied ? "#32CD32" : "#000",
                border: copied ? "1px solid rgba(50,205,50,0.4)" : "none",
                transition: "all 0.2s ease",
              }}
            >
              {copied ? (
                <>
                  <Check size={12} />
                  Kopiert!
                </>
              ) : (
                <>
                  <Copy size={12} />
                  Kopieren
                </>
              )}
            </motion.button>
          </div>
        </div>

        {/* Nativer Share-Button (mobil) */}
        {typeof navigator !== "undefined" && "share" in navigator && (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={async () => {
              try {
                await navigator.share({
                  title: `${displayName} auf 420 Vibes`,
                  text: `Check out @${username} auf 420 Vibes! 🌿`,
                  url: profileUrl,
                });
              } catch {
                // cancelled
              }
            }}
            className="mx-5 mt-3 w-[calc(100%-40px)] py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2"
            style={{
              background: "rgba(50,205,50,0.08)",
              border: "1px solid rgba(50,205,50,0.2)",
              color: "#32CD32",
            }}
          >
            <Share2 size={16} />
            Mehr Optionen (nativ)
          </motion.button>
        )}
      </motion.div>
    </motion.div>
  );
}

// ─── Repost popup ────────────────────────────────────────────────────────────

function RepostMenu({
  onRepost,
  onQuote,
  onClose,
}: {
  onRepost: () => void;
  onQuote: () => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-sm rounded-t-3xl p-5 pb-8"
        style={{ background: "#1A1A1A", border: "1px solid #252525" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: "#333" }} />
        <button
          onClick={() => { onRepost(); onClose(); }}
          className="w-full flex items-center gap-3 p-4 rounded-2xl mb-2 text-left"
          style={{ background: "#252525" }}
        >
          <Repeat2 size={20} color="#32CD32" />
          <div>
            <p className="text-sm text-white font-semibold">Repost</p>
            <p className="text-xs" style={{ color: "#606060" }}>Sofort in deinem Feed teilen</p>
          </div>
        </button>
        <button
          onClick={() => { onQuote(); onClose(); }}
          className="w-full flex items-center gap-3 p-4 rounded-2xl text-left"
          style={{ background: "#252525" }}
        >
          <MessageCircle size={20} color="#FFD700" />
          <div>
            <p className="text-sm text-white font-semibold">Zitat-Repost</p>
            <p className="text-xs" style={{ color: "#606060" }}>Mit deinem Kommentar teilen</p>
          </div>
        </button>
      </motion.div>
    </motion.div>
  );
}

// ─── Post Detail Modal ────────────────────────────────────────────────────────

function PostDetailModal({
  post,
  author,
  currentUserAvatar,
  currentUserId,
  onClose,
  onRepost,
  isAlreadyReposted,
}: {
  post: Post & { localLikes: number; localLiked: boolean; localComments: number };
  author: { username: string; displayName: string; avatar: string; isVerified?: boolean; isPremium?: boolean };
  currentUserAvatar: string;
  currentUserId: string;
  onClose: () => void;
  onRepost?: (postId: string) => void;
  isAlreadyReposted?: boolean;
}) {
  const [liked, setLiked] = useState(post.localLiked);
  const [likes, setLikes] = useState(post.localLikes);
  const [comments, setComments] = useState<Comment[]>(() => getPostComments(post.id));
  const [commentText, setCommentText] = useState("");
  const [bookmarked, setBookmarked] = useState(false);
  const [showRepostMenu, setShowRepostMenu] = useState(false);
  const [reposted, setReposted] = useState(isAlreadyReposted ?? false);
  const [repostToast, setRepostToast] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const reloadComments = () => setComments(getPostComments(post.id));

  const handleLike = () => {
    setLiked((l) => {
      setLikes((c) => (l ? c - 1 : c + 1));
      return !l;
    });
  };

  const handleSendComment = () => {
    if (!commentText.trim()) return;
    const newComment: Comment = {
      id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      postId: post.id,
      userId: currentUserId,
      username: author.username,
      avatar: currentUserAvatar,
      text: commentText.trim(),
      timestamp: new Date().toISOString(),
      likes: 0,
      isLiked: false,
    };
    addComment(post.id, newComment);
    reloadComments();
    setCommentText("");
  };

  const showToast = (msg: string) => {
    setRepostToast(msg);
    setTimeout(() => setRepostToast(""), 2500);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex flex-col"
      style={{ background: "rgba(0,0,0,0.92)" }}
    >
      <AnimatePresence>
        {repostToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-14 left-1/2 -translate-x-1/2 z-[300] px-4 py-2.5 rounded-2xl text-sm text-white whitespace-nowrap"
            style={{
              background: "#1A1A1A",
              border: "1px solid rgba(50,205,50,0.4)",
              boxShadow: "0 0 16px rgba(50,205,50,0.25)",
            }}
          >
            {repostToast}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showRepostMenu && (
          <RepostMenu
            onRepost={() => {
              setReposted(true);
              onRepost?.(post.id);
              showToast("🔁 Repost erfolgreich!");
            }}
            onQuote={() => showToast("💬 Zitat-Repost geöffnet")}
            onClose={() => setShowRepostMenu(false)}
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: "spring", damping: 26, stiffness: 280 }}
        className="flex flex-col h-full overflow-hidden"
        style={{ background: "#0D0D0D" }}
      >
        {/* Header */}
        <div
          className="flex items-center gap-3 px-4 pt-5 pb-3 flex-shrink-0"
          style={{ borderBottom: "1px solid #1A1A1A" }}
        >
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: "#1A1A1A" }}
          >
            <X size={16} color="#fff" />
          </button>
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <img
              src={author.avatar}
              alt={author.username}
              className="w-9 h-9 rounded-full object-cover flex-shrink-0"
              style={{ border: "2px solid #32CD32" }}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-sm text-white truncate" style={{ fontWeight: 700 }}>
                  {author.displayName}
                </span>
                {author.isVerified && <BadgeCheck size={14} color="#32CD32" className="flex-shrink-0" />}
                {author.isPremium && <span className="text-xs flex-shrink-0">💎</span>}
              </div>
              <p className="text-xs" style={{ color: "#606060" }}>
                @{author.username} · {post.timestamp}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setBookmarked((b) => !b)}
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "#1A1A1A" }}
            >
              <Bookmark size={16} color={bookmarked ? "#FFD700" : "#A0A0A0"} fill={bookmarked ? "#FFD700" : "none"} />
            </button>
            <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "#1A1A1A" }}>
              <MoreHorizontal size={16} color="#A0A0A0" />
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          <div className="w-full" style={{ maxHeight: "360px", aspectRatio: "1/1" }}>
            <img src={post.image} alt={post.caption} className="w-full h-full object-cover" style={{ maxHeight: "360px" }} />
          </div>

          {/* Action bar */}
          <div className="flex items-center gap-1 px-4 py-3" style={{ borderBottom: "1px solid #1A1A1A" }}>
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={handleLike}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl"
              style={{ background: liked ? "rgba(255,50,80,0.12)" : "transparent" }}
            >
              <motion.div animate={liked ? { scale: [1, 1.4, 1] } : { scale: 1 }} transition={{ duration: 0.25 }}>
                <Heart size={22} color={liked ? "#FF3050" : "#A0A0A0"} fill={liked ? "#FF3050" : "none"} />
              </motion.div>
              <span className="text-sm" style={{ color: liked ? "#FF3050" : "#A0A0A0", fontWeight: liked ? 700 : 500 }}>
                {formatCount(likes)}
              </span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={() => inputRef.current?.focus()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl"
            >
              <MessageCircle size={22} color="#A0A0A0" />
              <span className="text-sm" style={{ color: "#A0A0A0", fontWeight: 500 }}>
                {formatCount(comments.length)}
              </span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={() => setShowRepostMenu(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl"
              style={{ background: reposted ? "rgba(50,205,50,0.1)" : "transparent" }}
            >
              <Repeat2 size={22} color={reposted ? "#32CD32" : "#A0A0A0"} />
              {reposted && <span className="text-sm" style={{ color: "#32CD32", fontWeight: 600 }}>Repost</span>}
            </motion.button>

            <motion.button whileTap={{ scale: 0.92 }} className="flex items-center gap-1.5 px-3 py-2 rounded-xl ml-auto">
              <Share2 size={20} color="#A0A0A0" />
            </motion.button>
          </div>

          {/* Caption */}
          {post.caption && (
            <div className="px-4 py-3" style={{ borderBottom: "1px solid #1A1A1A" }}>
              <p className="text-sm leading-relaxed" style={{ color: "#E0E0E0" }}>
                <span className="text-white font-semibold">@{author.username} </span>
                {post.caption}
              </p>
              {post.category && (
                <span
                  className="inline-block mt-2 px-2.5 py-1 rounded-full text-xs"
                  style={{ background: "rgba(50,205,50,0.1)", color: "#32CD32", fontWeight: 600 }}
                >
                  #{post.category}
                </span>
              )}
            </div>
          )}

          {/* Comments */}
          <div className="px-4 pt-3 pb-2">
            <p className="text-xs mb-3" style={{ color: "#606060", fontWeight: 700, letterSpacing: "0.06em" }}>
              KOMMENTARE
            </p>
            <div className="flex flex-col gap-4">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <img
                    src={c.avatar}
                    alt={c.username}
                    className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                    style={{ border: "1.5px solid #2A2A2A" }}
                  />
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs text-white font-semibold">@{c.username}</span>
                      <span className="text-[10px]" style={{ color: "#505050" }}>{timeAgo(c.timestamp)}</span>
                    </div>
                    <p className="text-sm mt-0.5" style={{ color: "#C0C0C0" }}>{c.text}</p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <button className="flex items-center gap-1 text-[11px]" style={{ color: "#606060" }}>
                        <Heart size={11} /> {c.likes}
                      </button>
                      <button className="text-[11px]" style={{ color: "#606060" }}>Antworten</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="h-20" />
        </div>

        {/* Comment input */}
        <div
          className="flex-shrink-0 flex items-center gap-3 px-4 py-3"
          style={{ borderTop: "1px solid #1A1A1A", background: "#0D0D0D" }}
        >
          <img
            src={currentUserAvatar}
            alt="me"
            className="w-8 h-8 rounded-full object-cover flex-shrink-0"
            style={{ border: "2px solid #32CD32" }}
          />
          <div
            className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-2xl"
            style={{ background: "#1A1A1A", border: "1px solid #252525" }}
          >
            <input
              ref={inputRef}
              placeholder="Kommentar schreiben..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendComment()}
              className="flex-1 bg-transparent outline-none text-sm text-white placeholder-gray-600"
              style={{ fontFamily: "Inter, sans-serif" }}
            />
            <AnimatePresence>
              {commentText.trim() && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleSendComment}
                >
                  <Send size={16} color="#32CD32" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyPosts({ isOwn }: { isOwn: boolean }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8">
      <div
        className="w-20 h-20 rounded-3xl flex items-center justify-center mb-5"
        style={{ background: "rgba(50,205,50,0.07)", border: "1px solid rgba(50,205,50,0.15)" }}
      >
        <Grid3X3 size={32} color="rgba(50,205,50,0.5)" />
      </div>
      <p className="text-base text-white text-center mb-2" style={{ fontWeight: 700, fontFamily: "Inter, sans-serif" }}>
        {isOwn ? "Noch keine Posts" : "Keine Posts vorhanden"}
      </p>
      <p className="text-sm text-center leading-relaxed mb-6" style={{ color: "#505050", fontFamily: "Inter, sans-serif" }}>
        {isOwn ? "Teile deinen ersten Moment mit der Community 🌿" : "Dieser User hat noch nichts gepostet."}
      </p>
      {isOwn && (
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => navigate("/upload")}
          className="px-6 py-3 rounded-2xl text-sm"
          style={{
            background: "linear-gradient(135deg, #32CD32, #28A428)",
            color: "#000",
            fontWeight: 700,
            fontFamily: "Inter, sans-serif",
            boxShadow: "0 0 20px rgba(50,205,50,0.35)",
          }}
        >
          Ersten Post erstellen 📸
        </motion.button>
      )}
    </div>
  );
}

// ─── Not Found ────────────────────────────────────────────────────────────────

function ProfileNotFound() {
  const navigate = useNavigate();
  return (
    <div
      className="w-full min-h-full flex flex-col items-center justify-center"
      style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}
    >
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
        style={{ background: "rgba(50,205,50,0.08)", border: "1px solid rgba(50,205,50,0.15)" }}
      >
        <span className="text-3xl">🌿</span>
      </div>
      <p className="text-white font-bold text-base mb-1">Profil nicht gefunden</p>
      <p className="text-sm mb-5" style={{ color: "#505050" }}>Dieser Account existiert nicht.</p>
      <button
        onClick={() => navigate(-1)}
        className="px-5 py-2.5 rounded-2xl text-sm text-white"
        style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
      >
        Zurück
      </button>
    </div>
  );
}

// ─── StatItem ─────────────────────────────────────────────────────────────────

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 flex flex-col items-center gap-0.5">
      <span className="text-lg text-white" style={{ fontWeight: 800 }}>{value}</span>
      <span className="text-xs" style={{ color: "#A0A0A0" }}>{label}</span>
    </div>
  );
}

// ─── PostThumb ────────────────────────────────────────────────────────────────

function PostThumb({
  post,
  state,
  isFav,
  onOpen,
  onFav,
  showFavBadge,
}: {
  post: Post;
  state?: { liked: boolean; likes: number; comments: number };
  isFav: boolean;
  onOpen: () => void;
  onFav: () => void;
  showFavBadge?: boolean;
}) {
  return (
    <motion.div
      key={post.id}
      whileTap={{ scale: 0.96 }}
      className="relative aspect-square cursor-pointer overflow-hidden group"
    >
      <img
        src={post.image}
        alt=""
        className="w-full h-full object-cover"
        onClick={onOpen}
      />
      {/* Hover overlay */}
      <div
        className="absolute inset-0 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        style={{ background: "rgba(0,0,0,0.5)" }}
        onClick={onOpen}
      >
        <div className="flex items-center gap-1">
          <Heart size={14} fill={state?.liked ? "#FF3050" : "#fff"} color={state?.liked ? "#FF3050" : "#fff"} />
          <span className="text-white text-xs font-semibold">{formatCount(state?.likes ?? post.likes)}</span>
        </div>
        <div className="flex items-center gap-1">
          <MessageCircle size={14} color="#fff" />
          <span className="text-white text-xs font-semibold">{formatCount(state?.comments ?? post.comments)}</span>
        </div>
      </div>
      {/* Fav button */}
      <button
        className="absolute top-1 right-1 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10"
        style={{ background: "rgba(0,0,0,0.6)" }}
        onClick={(e) => { e.stopPropagation(); onFav(); }}
      >
        <Bookmark
          size={12}
          fill={isFav ? "#FFD700" : "none"}
          color={isFav ? "#FFD700" : "#fff"}
        />
      </button>
      {/* Liked dot */}
      {state?.liked && (
        <div
          className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full"
          style={{ background: "#FF3050", boxShadow: "0 0 6px rgba(255,48,80,0.8)" }}
        />
      )}
      {/* Fav badge (in favorites tab) */}
      {showFavBadge && (
        <div className="absolute bottom-1 right-1">
          <Bookmark size={10} fill="#FFD700" color="#FFD700" />
        </div>
      )}
    </motion.div>
  );
}

// ─── Helper ───────────────────────────────────────────────────────────────────

function timeAgo(timestamp: string): string {
  const now = new Date();
  const date = new Date(timestamp);
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(months / 12);

  if (years > 0) return `${years} ${years === 1 ? "Jahr" : "Jahre"} ago`;
  if (months > 0) return `${months} ${months === 1 ? "Monat" : "Monate"} ago`;
  if (days > 0) return `${days} ${days === 1 ? "Tag" : "Tage"} ago`;
  if (hours > 0) return `${hours} ${hours === 1 ? "Stunde" : "Stunden"} ago`;
  if (minutes > 0) return `${minutes} ${minutes === 1 ? "Minute" : "Minuten"} ago`;
  return "jetzt";
}

// ─── Main ProfileScreen ───────────────────────────────────────────────────────

export function ProfileScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userId: currentUserId, user: authUser } = useAuth();
  const userId = id || currentUserId;
  const isOwnProfile = userId === currentUserId;

  // 1. Zuerst aus Mock-Daten (sofort)
  const mockUser = users.find((u) => u.id === userId);

  // 2. Server-User-State (für echte KV-Store-User)
  const [serverUser, setServerUser] = useState<any | null>(null);
  const [loadingUser, setLoadingUser] = useState(!mockUser && !isOwnProfile);
  const [notFound, setNotFound] = useState(false);

  // Share Modal State
  const [showShareModal, setShowShareModal] = useState(false);

  // Wenn nicht in Mock → vom Server laden
  useEffect(() => {
    if (mockUser || !userId) return;
    if (isOwnProfile && authUser) {
      setLoadingUser(false);
      return;
    }
    setLoadingUser(true);
    setNotFound(false);
    api.getUser(userId)
      .then((profile: any) => {
        if (profile && (profile.id || profile.username)) {
          setServerUser(profile);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoadingUser(false));
  }, [userId, mockUser, isOwnProfile, authUser]);

  // Aufgelöster User: Mock > Server > authUser (eigenes Profil)
  const resolvedUser = mockUser ?? serverUser ?? (isOwnProfile && authUser ? (authUser as any) : null);

  // ── Posts: Mock-Posts + localStorage-Posts + Server-Posts ──
  const [localPosts, setLocalPosts] = useState(() => getUserLocalPosts(userId ?? ""));
  const [serverUserPosts, setServerUserPosts] = useState<Post[]>([]);

  useEffect(() => {
    if (!userId) return;
    setLocalPosts(getUserLocalPosts(userId));
    api.getUserPosts(userId).then((data) => {
      if (Array.isArray(data)) setServerUserPosts(data);
    }).catch(() => {});
  }, [userId]);

  useEffect(() => {
    const onFocus = () => {
      if (userId) {
        setLocalPosts(getUserLocalPosts(userId));
        api.getUserPosts(userId).then((data) => {
          if (Array.isArray(data)) setServerUserPosts(data);
        }).catch(() => {});
      }
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [userId]);

  const serverPostIds = new Set(serverUserPosts.map((p) => p.id));
  const localOnlyPosts = localPosts.filter((p) => !serverPostIds.has(p.id));
  const userPosts = [...serverUserPosts, ...localOnlyPosts].sort((a, b) => {
    const tA = new Date(a.timestamp).getTime();
    const tB = new Date(b.timestamp).getTime();
    return isNaN(tB) || isNaN(tA) ? 0 : tB - tA;
  });

  const baseFollowers = resolvedUser?.friendsCount ?? resolvedUser?.followerCount ?? 0;
  const { isFollowing, followerCount, toggleFollow } = useSocial(
    userId ?? "",
    baseFollowers,
  );

  const [ownFollowerCount, setOwnFollowerCount] = useState<number | null>(null);
  useEffect(() => {
    if (!isOwnProfile || !userId) return;
    api.getFollowerCount(userId)
      .then(({ count }) => setOwnFollowerCount(count))
      .catch(() => {});
    const interval = setInterval(() => {
      api.getFollowerCount(userId)
        .then(({ count }) => setOwnFollowerCount(count))
        .catch(() => {});
    }, 15_000);
    return () => clearInterval(interval);
  }, [isOwnProfile, userId]);

  const [postStates] = useState<Record<string, { liked: boolean; likes: number; comments: number }>>(
    Object.fromEntries(
      userPosts.map((p) => [p.id, { liked: p.isLiked, likes: p.likes, comments: p.comments }]),
    ),
  );
  const [openPost, setOpenPost] = useState<(typeof userPosts)[0] | null>(null);

  const [activeTab, setActiveTab] = useState<"posts" | "reposts" | "favorites">("posts");

  const FAVS_KEY = `420v_favs_${userId}`;
  const [favorites, setFavorites] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(FAVS_KEY) || "[]"); } catch { return []; }
  });
  const saveFavorite = (postId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId];
      localStorage.setItem(FAVS_KEY, JSON.stringify(next));
      return next;
    });
  };
  const favoritePosts = allPosts.filter((p) => favorites.includes(p.id));

  const REPOSTS_KEY = `420v_reposts_${userId}`;
  const [repostedIds, setRepostedIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(REPOSTS_KEY) || "[]"); } catch { return []; }
  });

  const toggleRepost = (postId: string) => {
    if (userId !== currentUserId) return;
    setRepostedIds((prev) => {
      const next = prev.includes(postId)
        ? prev.filter((rid) => rid !== postId)
        : [...prev, postId];
      localStorage.setItem(REPOSTS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const repostPosts = allPosts.filter(
    (p) => repostedIds.includes(p.id) && p.userId !== userId
  );

  // Loading State
  if (loadingUser) {
    return (
      <div className="w-full min-h-full flex flex-col" style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}>
        <div className="h-44 animate-pulse" style={{ background: "#1A1A1A" }} />
        <div className="px-4 pt-2">
          <div className="flex justify-between items-end -mt-12 mb-4">
            <div className="w-24 h-24 rounded-full animate-pulse" style={{ background: "#252525", border: "3px solid #1A1A1A" }} />
          </div>
          <div className="w-40 h-5 rounded-xl animate-pulse mb-2" style={{ background: "#1A1A1A" }} />
          <div className="w-24 h-3.5 rounded-xl animate-pulse mb-4" style={{ background: "#1A1A1A" }} />
          <div className="w-full h-16 rounded-2xl animate-pulse" style={{ background: "#1A1A1A" }} />
        </div>
      </div>
    );
  }

  if (notFound || !resolvedUser) return <ProfileNotFound />;

  const user = resolvedUser;
  const currentUserAvatar = authUser?.avatar ?? "https://api.dicebear.com/7.x/avataaars/svg?seed=LXVibes-admin-420";
  const profileUrl = `${window.location.origin}/profile/${userId}`;

  const handleOpenChat = () => navigate(`/chat/${userId}`);
  const handleShareProfile = () => setShowShareModal(true);

  return (
    <div className="w-full min-h-full" style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}>

      {/* Share Profile Modal */}
      <AnimatePresence>
        {showShareModal && (
          <ShareProfileModal
            username={user.username ?? "user"}
            displayName={user.displayName ?? user.username ?? "User"}
            profileUrl={profileUrl}
            onClose={() => setShowShareModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Post Detail Overlay */}
      <AnimatePresence>
        {openPost && (
          <PostDetailModal
            post={{
              ...openPost,
              localLikes: postStates[openPost.id]?.likes ?? openPost.likes,
              localLiked: postStates[openPost.id]?.liked ?? openPost.isLiked,
              localComments: postStates[openPost.id]?.comments ?? openPost.comments,
            }}
            author={user}
            currentUserAvatar={currentUserAvatar}
            currentUserId={currentUserId}
            onClose={() => setOpenPost(null)}
            onRepost={(postId) => toggleRepost(postId)}
            isAlreadyReposted={repostedIds.includes(openPost.id)}
          />
        )}
      </AnimatePresence>

      {/* Cover image */}
      <div className="relative h-44">
        <img
          src={user.coverImage || "https://images.unsplash.com/photo-1731279206366-0374d8fd4d28?w=800&q=80"}
          alt=""
          className="w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, transparent 50%, rgba(13,13,13,0.85) 100%)" }}
        />

        {/* Top nav */}
        <div className="absolute top-4 left-0 right-0 flex items-center justify-between px-4">
          {!isOwnProfile ? (
            <button
              onClick={() => navigate(-1)}
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(8px)" }}
            >
              <ArrowLeft size={18} color="#fff" />
            </button>
          ) : (
            <div className="w-9" />
          )}
          <div className="flex gap-2">
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={handleShareProfile}
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(8px)" }}
            >
              <Share2 size={16} color="#fff" />
            </motion.button>
            {isOwnProfile && (
              <button
                onClick={() => navigate("/edit-profile")}
                className="w-9 h-9 rounded-full flex items-center justify-center"
                style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(8px)" }}
              >
                <Settings size={16} color="#fff" />
              </button>
            )}
            {isOwnProfile && user.isAdmin && (
              <button
                onClick={() => navigate("/admin")}
                className="px-3 h-9 rounded-full text-xs flex items-center"
                style={{
                  background: "rgba(255,215,0,0.15)",
                  border: "1px solid rgba(255,215,0,0.3)",
                  color: "#FFD700",
                  fontWeight: 600,
                  backdropFilter: "blur(8px)",
                }}
              >
                🛡️ Admin
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Profile info */}
      <div className="px-4 pt-2">
        {/* Avatar */}
        <div className="relative -mt-14 mb-3 flex items-end justify-between">
          <div className="relative">
            <img
              src={user.avatar}
              alt={user.username}
              className="w-24 h-24 rounded-full object-cover"
              style={{ border: "3px solid #32CD32", boxShadow: "0 0 20px rgba(50,205,50,0.4)" }}
            />
            {user.isOnline && (
              <div
                className="absolute bottom-1 right-1 w-4 h-4 rounded-full"
                style={{ background: "#32CD32", border: "2px solid #0D0D0D" }}
              />
            )}
          </div>
        </div>

        {/* Name + Badges */}
        <div className="mb-2">
          {user.isPremium && (
            <div className="flex justify-start mb-1.5">
              <div
                className="px-3 py-1 rounded-full text-xs flex items-center gap-1.5"
                style={{
                  background: "linear-gradient(135deg, rgba(255,215,0,0.18), rgba(50,205,50,0.12))",
                  border: "1px solid rgba(255,215,0,0.4)",
                  color: "#FFD700",
                  fontWeight: 700,
                  boxShadow: "0 0 10px rgba(255,215,0,0.15)",
                }}
              >
                💎 Premium Member
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap mb-0.5">
            {user.isVerified && (
              <div
                className="flex items-center gap-1 px-2 py-0.5 rounded-full"
                style={{ background: "rgba(50,205,50,0.12)", border: "1px solid rgba(50,205,50,0.3)" }}
              >
                <BadgeCheck size={12} color="#32CD32" />
                <span className="text-xs" style={{ color: "#32CD32", fontWeight: 600 }}>Verified</span>
              </div>
            )}
            {user.isAdmin && (
              <div
                className="flex items-center gap-1 px-2 py-0.5 rounded-full"
                style={{ background: "rgba(167,139,250,0.12)", border: "1px solid rgba(167,139,250,0.3)" }}
              >
                <span className="text-xs" style={{ color: "#A78BFA", fontWeight: 600 }}>🛡️ Admin</span>
              </div>
            )}
          </div>

          <h2 className="text-xl text-white" style={{ fontWeight: 800 }}>
            {user.displayName}
          </h2>
          <p className="text-sm mt-0.5" style={{ color: "#A0A0A0" }}>@{user.username}</p>

          {(user.zodiac || user.bundesland) && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {user.zodiac && (
                <span
                  className="text-xs px-2.5 py-1 rounded-full"
                  style={{ background: "rgba(167,139,250,0.1)", border: "1px solid rgba(167,139,250,0.25)", color: "#C4B5FD" }}
                >
                  {user.zodiac}
                </span>
              )}
              {user.bundesland && (
                <span
                  className="text-xs px-2.5 py-1 rounded-full"
                  style={{ background: "rgba(50,205,50,0.08)", border: "1px solid rgba(50,205,50,0.2)", color: "#86EFAC" }}
                >
                  📍 {user.bundesland}
                </span>
              )}
            </div>
          )}
        </div>

        {user.bio && (
          <p className="text-sm leading-relaxed mb-4" style={{ color: "#E0E0E0" }}>{user.bio}</p>
        )}

        {/* Stats */}
        <div className="flex gap-1 my-4 p-4 rounded-2xl" style={{ background: "#1A1A1A" }}>
          <StatItem label="Posts" value={formatCount(userPosts.length)} />
          <div className="w-px" style={{ background: "#2A2A2A" }} />
          {isOwnProfile ? (
            <StatItem label="Follower" value={formatCount(ownFollowerCount ?? user.followerCount ?? user.friendsCount ?? 0)} />
          ) : (
            <StatItem label="Follower" value={formatCount(followerCount)} />
          )}
          <div className="w-px" style={{ background: "#2A2A2A" }} />
          <StatItem label="Likes" value={formatCount(user.likesCount)} />
        </div>

        {/* Action buttons */}
        {isOwnProfile ? (
          <div className="flex gap-3 mb-5">
            <button
              onClick={() => navigate("/edit-profile")}
              className="flex-1 py-3 rounded-2xl text-sm"
              style={{ background: "#1A1A1A", border: "1px solid #2A2A2A", color: "#fff", fontWeight: 600 }}
            >
              Profil bearbeiten
            </button>
            <button
              onClick={() => navigate("/premium")}
              className="flex-1 py-3 rounded-2xl text-sm"
              style={{
                background: "linear-gradient(135deg, rgba(255,215,0,0.15), rgba(50,205,50,0.1))",
                border: "1px solid rgba(255,215,0,0.3)",
                color: "#FFD700",
                fontWeight: 600,
              }}
            >
              💎 Premium
            </button>
          </div>
        ) : (
          <div className="flex gap-3 mb-5">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleOpenChat}
              className="flex-1 py-3 rounded-2xl text-sm flex items-center justify-center gap-2"
              style={{
                background: "#1A1A1A",
                border: "1px solid #2A2A2A",
                color: "#fff",
                fontWeight: 600,
                transition: "all 0.2s ease",
              }}
            >
              <MessageCircle size={15} color="#32CD32" />
              Nachricht senden
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={toggleFollow}
              className="flex-1 py-3 rounded-2xl text-sm"
              style={{
                background: isFollowing
                  ? "rgba(50,205,50,0.12)"
                  : "linear-gradient(135deg, #32CD32, #28A428)",
                border: isFollowing ? "1px solid #32CD32" : "none",
                color: isFollowing ? "#32CD32" : "#000",
                fontWeight: 700,
                boxShadow: isFollowing ? "none" : "0 0 16px rgba(50,205,50,0.4)",
                transition: "all 0.2s ease",
              }}
            >
              {isFollowing ? "Folge ich ✓" : "Folgen"}
            </motion.button>
          </div>
        )}
      </div>

      {/* Posts section */}
      <div>
        {/* Tab Bar */}
        <div className="flex" style={{ borderBottom: "1px solid #1A1A1A" }}>
          {([
            { key: "posts",     icon: <Grid3X3 size={15} />,    label: "Posts",     count: userPosts.length },
            { key: "reposts",   icon: <Repeat2 size={15} />,    label: "Reposts",   count: repostPosts.length },
            { key: "favorites", icon: <Bookmark size={15} />,   label: "Favoriten", count: favoritePosts.length },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="flex-1 flex items-center justify-center gap-1.5 py-3 text-xs relative transition-colors duration-150"
              style={{
                color: activeTab === tab.key ? "#32CD32" : "#505050",
                fontWeight: activeTab === tab.key ? 700 : 500,
              }}
            >
              <span style={{ color: activeTab === tab.key ? "#32CD32" : "#505050" }}>
                {tab.icon}
              </span>
              {tab.label}
              {tab.count > 0 && (
                <span
                  className="text-[9px] px-1.5 py-0.5 rounded-full"
                  style={{
                    background: activeTab === tab.key ? "rgba(50,205,50,0.15)" : "#1A1A1A",
                    color: activeTab === tab.key ? "#32CD32" : "#505050",
                  }}
                >
                  {tab.count}
                </span>
              )}
              {activeTab === tab.key && (
                <div
                  className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full"
                  style={{ background: "#32CD32" }}
                />
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            {/* POSTS TAB */}
            {activeTab === "posts" && (
              userPosts.length === 0 ? (
                <EmptyPosts isOwn={isOwnProfile} />
              ) : (
                <div className="grid grid-cols-3 gap-0.5">
                  {userPosts.map((post) => {
                    const state = postStates[post.id];
                    return (
                      <PostThumb
                        key={post.id}
                        post={post}
                        state={state}
                        isFav={favorites.includes(post.id)}
                        onOpen={() => setOpenPost(post)}
                        onFav={() => saveFavorite(post.id)}
                      />
                    );
                  })}
                </div>
              )
            )}

            {/* REPOSTS TAB */}
            {activeTab === "reposts" && (
              repostPosts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <Repeat2 size={36} color="#2A2A2A" />
                  <p className="text-sm text-center" style={{ color: "#505050" }}>Noch keine Reposts</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-0.5">
                  {repostPosts.map((post) => {
                    const repostAuthor = users.find((u) => u.id === post.userId);
                    return (
                      <motion.button
                        key={post.id}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setOpenPost(post)}
                        className="relative aspect-square cursor-pointer overflow-hidden"
                      >
                        <img src={post.image} alt="" className="w-full h-full object-cover" />
                        <div
                          className="absolute top-1 left-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full"
                          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
                        >
                          <Repeat2 size={9} color="#32CD32" />
                          <span className="text-[8px]" style={{ color: "#32CD32" }}>
                            @{repostAuthor?.username?.slice(0, 8)}
                          </span>
                        </div>
                        <div
                          className="absolute inset-0 flex items-center justify-center gap-3 opacity-0 hover:opacity-100 transition-opacity duration-200"
                          style={{ background: "rgba(0,0,0,0.5)" }}
                        >
                          <div className="flex items-center gap-1">
                            <Heart size={14} color="#fff" />
                            <span className="text-white text-xs font-semibold">{formatCount(post.likes)}</span>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )
            )}

            {/* FAVORITES TAB */}
            {activeTab === "favorites" && (
              favoritePosts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: "rgba(255,215,0,0.06)", border: "1px solid rgba(255,215,0,0.12)" }}
                  >
                    <Bookmark size={26} color="#2A2A2A" />
                  </div>
                  <p className="text-sm font-semibold" style={{ color: "#404040" }}>Noch keine Favoriten</p>
                  <p className="text-xs text-center px-8" style={{ color: "#303030" }}>
                    Tippe auf 🔖 bei einem Beitrag um ihn hier zu speichern
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-0.5">
                  {favoritePosts.map((post) => {
                    const state = postStates[post.id];
                    return (
                      <PostThumb
                        key={post.id}
                        post={post}
                        state={state}
                        isFav={true}
                        onOpen={() => setOpenPost(post)}
                        onFav={() => saveFavorite(post.id)}
                        showFavBadge
                      />
                    );
                  })}
                </div>
              )
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="h-6" />
    </div>
  );
}
