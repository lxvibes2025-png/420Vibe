import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Heart, Send, Trash2, MessageCircle } from "lucide-react";
import {
  getPostComments,
  addComment,
  deleteComment,
  toggleCommentLike,
  type Comment,
  users,
} from "../data/mockData";
import { useAuth } from "../lib/AuthContext";

interface CommentSheetProps {
  postId: string;
  postAuthorId: string;
  open: boolean;
  onClose: () => void;
  onCommentCountChange?: (count: number) => void;
}

function timeAgo(ts: string): string {
  try {
    const diff = Date.now() - new Date(ts).getTime();
    const s = Math.floor(diff / 1000);
    if (s < 60) return "Gerade eben";
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    return `${d}d`;
  } catch {
    return "";
  }
}

export function CommentSheet({
  postId,
  postAuthorId,
  open,
  onClose,
  onCommentCountChange,
}: CommentSheetProps) {
  const { userId } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Aktueller User aus mockData oder Fallback
  const currentUser = users.find((u) => u.id === userId);
  const currentUsername = currentUser?.username ?? "Du";
  const currentAvatar =
    currentUser?.avatar ?? `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`;

  // Laden
  const load = () => {
    const loaded = getPostComments(postId);
    setComments(loaded);
    onCommentCountChange?.(loaded.length);
  };

  useEffect(() => {
    if (open) {
      load();
      setTimeout(() => inputRef.current?.focus(), 400);
    }
  }, [open, postId]);

  // Scrollen ans Ende nach neuen Kommentaren
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [comments.length]);

  const handleSend = () => {
    if (!text.trim() || !userId || sending) return;
    setSending(true);

    const newComment: Comment = {
      id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      postId,
      userId,
      username: currentUsername,
      avatar: currentAvatar,
      text: text.trim(),
      timestamp: new Date().toISOString(),
      likes: 0,
      isLiked: false,
    };

    addComment(postId, newComment);
    setText("");
    load();
    setSending(false);
  };

  const handleDelete = (commentId: string) => {
    deleteComment(postId, commentId);
    load();
  };

  const handleLike = (commentId: string) => {
    toggleCommentLike(postId, commentId);
    load();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-40"
            style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Sheet */}
          <motion.div
            className="fixed left-0 right-0 bottom-0 z-50 flex flex-col"
            style={{
              background: "#111111",
              borderRadius: "24px 24px 0 0",
              maxHeight: "80vh",
              boxShadow: "0 -8px 40px rgba(0,0,0,0.6)",
              border: "1px solid #1E1E1E",
              borderBottom: "none",
            }}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full" style={{ background: "#2A2A2A" }} />
            </div>

            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-3"
              style={{ borderBottom: "1px solid #1A1A1A" }}
            >
              <div className="flex items-center gap-2">
                <MessageCircle size={16} color="#32CD32" />
                <span className="text-white text-sm" style={{ fontWeight: 700 }}>
                  Kommentare
                </span>
                <span
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(50,205,50,0.15)", color: "#32CD32", fontWeight: 600 }}
                >
                  {comments.length}
                </span>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: "#1E1E1E" }}
              >
                <X size={15} color="#808080" />
              </button>
            </div>

            {/* Comment List */}
            <div
              ref={listRef}
              className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-4"
              style={{ overscrollBehavior: "contain" }}
            >
              {comments.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center"
                    style={{ background: "rgba(50,205,50,0.08)" }}
                  >
                    <MessageCircle size={24} color="#32CD32" />
                  </div>
                  <p className="text-sm" style={{ color: "#505050" }}>
                    Noch keine Kommentare
                  </p>
                  <p className="text-xs" style={{ color: "#383838" }}>
                    Sei der Erste! 🌿
                  </p>
                </div>
              ) : (
                comments.map((comment) => {
                  const isOwn = comment.userId === userId;
                  const isPostAuthor = userId === postAuthorId;
                  const canDelete = isOwn || isPostAuthor;

                  return (
                    <motion.div
                      key={comment.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-start gap-3"
                    >
                      {/* Avatar */}
                      <img
                        src={comment.avatar}
                        alt={comment.username}
                        className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                        style={{ border: "1.5px solid #1E1E1E" }}
                      />

                      {/* Bubble */}
                      <div className="flex-1 min-w-0">
                        <div
                          className="px-3 py-2.5 rounded-2xl rounded-tl-sm"
                          style={{
                            background: isOwn ? "rgba(50,205,50,0.08)" : "#1A1A1A",
                            border: isOwn ? "1px solid rgba(50,205,50,0.15)" : "1px solid #222",
                          }}
                        >
                          <div className="flex items-center gap-1.5 mb-1">
                            <span
                              className="text-xs"
                              style={{
                                color: isOwn ? "#32CD32" : "#A0A0A0",
                                fontWeight: 700,
                              }}
                            >
                              @{comment.username}
                            </span>
                            {isOwn && (
                              <span
                                className="text-[9px] px-1.5 py-0.5 rounded-full"
                                style={{ background: "rgba(50,205,50,0.15)", color: "#32CD32" }}
                              >
                                Du
                              </span>
                            )}
                            <span className="text-[10px] ml-auto" style={{ color: "#404040" }}>
                              {timeAgo(comment.timestamp)}
                            </span>
                          </div>
                          <p className="text-sm leading-snug" style={{ color: "#E0E0E0" }}>
                            {comment.text}
                          </p>
                        </div>

                        {/* Actions under bubble */}
                        <div className="flex items-center gap-3 mt-1 px-1">
                          <button
                            onClick={() => handleLike(comment.id)}
                            className="flex items-center gap-1"
                          >
                            <Heart
                              size={13}
                              fill={comment.isLiked ? "#FF4444" : "none"}
                              color={comment.isLiked ? "#FF4444" : "#505050"}
                              strokeWidth={1.8}
                            />
                            {comment.likes > 0 && (
                              <span
                                className="text-[10px]"
                                style={{ color: comment.isLiked ? "#FF4444" : "#505050" }}
                              >
                                {comment.likes}
                              </span>
                            )}
                          </button>

                          {canDelete && (
                            <button
                              onClick={() => handleDelete(comment.id)}
                              className="flex items-center gap-1 ml-auto"
                            >
                              <Trash2 size={12} color="#404040" />
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>

            {/* Input */}
            <div
              className="flex items-center gap-3 px-4 py-3"
              style={{
                borderTop: "1px solid #1A1A1A",
                paddingBottom: "max(12px, env(safe-area-inset-bottom, 12px))",
              }}
            >
              <img
                src={currentAvatar}
                alt="Du"
                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                style={{ border: "1.5px solid #32CD32" }}
              />
              <div
                className="flex-1 flex items-center gap-2 px-3 rounded-2xl"
                style={{ background: "#1A1A1A", border: "1px solid #2A2A2A", minHeight: "40px" }}
              >
                <input
                  ref={inputRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Kommentar schreiben… 🌿"
                  maxLength={300}
                  className="flex-1 bg-transparent outline-none text-sm"
                  style={{
                    color: "#fff",
                    fontFamily: "Inter, sans-serif",
                  }}
                  onFocus={(e) => {
                    const parent = e.target.parentElement;
                    if (parent) {
                      parent.style.border = "1px solid #32CD32";
                      parent.style.boxShadow = "0 0 10px rgba(50,205,50,0.1)";
                    }
                  }}
                  onBlur={(e) => {
                    const parent = e.target.parentElement;
                    if (parent) {
                      parent.style.border = "1px solid #2A2A2A";
                      parent.style.boxShadow = "none";
                    }
                  }}
                />
              </div>
              <motion.button
                whileTap={{ scale: 0.88 }}
                onClick={handleSend}
                disabled={!text.trim() || sending}
                className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200"
                style={{
                  background: text.trim()
                    ? "linear-gradient(135deg, #32CD32, #28A428)"
                    : "#1A1A1A",
                  boxShadow: text.trim() ? "0 0 14px rgba(50,205,50,0.35)" : "none",
                }}
              >
                <Send
                  size={15}
                  color={text.trim() ? "#000" : "#404040"}
                  style={{ transform: "translateX(1px)" }}
                />
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
