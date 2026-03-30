import { useState, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import { Plus, X } from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import * as api from "../lib/api";
import { StoryViewer } from "./StoryViewer";

export interface Story {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  imageUrl: string;
  caption: string;
  createdAt: string;
  expiresAt: string;
  viewedBy: string[];
}

export interface UserStories {
  userId: string;
  username: string;
  userAvatar: string;
  stories: Story[];
  hasUnread: boolean;
}

export function StoriesBar() {
  const { userId, user } = useAuth();
  const [allStories, setAllStories] = useState<Story[]>([]);
  const [grouped, setGrouped] = useState<UserStories[]>([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0); // which UserStories group
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api.getStories();
      setAllStories(data);
    } catch (e) {
      console.error("Stories load failed:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 60_000);
    return () => clearInterval(interval);
  }, [load]);

  // Group stories by user
  useEffect(() => {
    const map = new Map<string, UserStories>();
    for (const s of allStories) {
      if (s.userId === userId) continue; // own stories handled separately
      if (!map.has(s.userId)) {
        map.set(s.userId, {
          userId: s.userId,
          username: s.username,
          userAvatar: s.userAvatar,
          stories: [],
          hasUnread: false,
        });
      }
      const group = map.get(s.userId)!;
      group.stories.push(s);
      if (!s.viewedBy.includes(userId)) group.hasUnread = true;
    }
    const groups = Array.from(map.values());
    // Sort: unread first
    groups.sort((a, b) => Number(b.hasUnread) - Number(a.hasUnread));
    setGrouped(groups);
  }, [allStories, userId]);

  const ownStories = allStories.filter((s) => s.userId === userId);
  const hasOwnStory = ownStories.length > 0;
  const ownHasUnread = ownStories.some((s) => !s.viewedBy.includes(userId));

  const openViewer = (idx: number) => {
    setViewerIndex(idx);
    setViewerOpen(true);
  };

  // Build display list including own stories group
  const displayList: UserStories[] = [];
  if (hasOwnStory) {
    displayList.push({
      userId,
      username: user?.username || "Ich",
      userAvatar: user?.avatar || "",
      stories: ownStories,
      hasUnread: ownHasUnread,
    });
  }
  displayList.push(...grouped);

  const handleStoryViewed = async (storyId: string) => {
    try {
      await api.viewStory(storyId, userId);
      load();
    } catch {}
  };

  if (loading && allStories.length === 0) {
    return (
      <div className="flex gap-3 px-4 py-3 overflow-x-auto no-scrollbar">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col items-center gap-1.5 flex-shrink-0">
            <div
              className="w-[58px] h-[58px] rounded-full animate-pulse"
              style={{ background: "#1E1E1E" }}
            />
            <div className="w-10 h-2 rounded-full animate-pulse" style={{ background: "#1E1E1E" }} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="flex gap-3 px-4 py-3 overflow-x-auto no-scrollbar">
        {/* My Story: Add button */}
        {!hasOwnStory && (
          <AddMyStoryBtn user={user} onCreated={load} />
        )}

        {/* Story items */}
        {displayList.map((group, idx) => (
          <motion.button
            key={group.userId}
            className="flex flex-col items-center gap-1.5 flex-shrink-0"
            whileTap={{ scale: 0.93 }}
            onClick={() => openViewer(idx)}
          >
            {/* Avatar with ring */}
            <div className="relative">
              <div
                className="w-[58px] h-[58px] rounded-full p-[2.5px]"
                style={{
                  background: group.hasUnread
                    ? "linear-gradient(135deg, #32CD32, #7FFF00, #32CD32)"
                    : "linear-gradient(135deg, #333, #222)",
                  boxShadow: group.hasUnread
                    ? "0 0 10px rgba(50,205,50,0.5)"
                    : "none",
                }}
              >
                <img
                  src={group.userAvatar}
                  alt={group.username}
                  className="w-full h-full rounded-full object-cover"
                  style={{ border: "2px solid #0D0D0D" }}
                />
              </div>
              {/* Own story badge */}
              {group.userId === userId && (
                <div
                  className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center"
                  style={{
                    background: "linear-gradient(135deg, #32CD32, #28A428)",
                    border: "2px solid #0D0D0D",
                    boxShadow: "0 0 6px rgba(50,205,50,0.5)",
                  }}
                >
                  <span className="text-[10px] text-black font-bold">✓</span>
                </div>
              )}
            </div>
            <span
              className="text-[10px] truncate"
              style={{
                color: group.hasUnread ? "#fff" : "#606060",
                maxWidth: "56px",
                fontFamily: "Inter, sans-serif",
              }}
            >
              {group.userId === userId ? "Meine" : group.username.split("_")[0]}
            </span>
          </motion.button>
        ))}
      </div>

      {/* Story Viewer */}
      {viewerOpen && displayList.length > 0 && (
        <StoryViewer
          groups={displayList}
          initialGroupIndex={viewerIndex}
          currentUserId={userId}
          onClose={() => setViewerOpen(false)}
          onStoryViewed={handleStoryViewed}
        />
      )}
    </>
  );
}

// ── Add My Story Button ───────────────────────────────────────────────────────

function AddMyStoryBtn({ user, onCreated }: { user: any; onCreated: () => void }) {
  const [showInput, setShowInput] = useState(false);
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [loading, setLoading] = useState(false);
  const { userId } = useAuth();

  const submit = async () => {
    if (!url.trim()) return;
    setLoading(true);
    try {
      await api.createStory(
        userId,
        user?.username || "Me",
        user?.avatar || "",
        url.trim(),
        caption.trim(),
      );
      setShowInput(false);
      setUrl("");
      setCaption("");
      onCreated();
    } catch (e) {
      console.error("Story create failed:", e);
    } finally {
      setLoading(false);
    }
  };

  if (showInput) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="fixed inset-0 z-50 flex items-end justify-center"
        style={{ background: "rgba(0,0,0,0.8)" }}
        onClick={() => setShowInput(false)}
      >
        <div
          className="w-full max-w-[390px] p-5 rounded-t-3xl"
          style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-bold" style={{ fontFamily: "Inter, sans-serif" }}>
              🌿 Story hinzufügen
            </h3>
            <button onClick={() => setShowInput(false)}>
              <X size={20} color="#A0A0A0" />
            </button>
          </div>
          <input
            autoFocus
            type="url"
            placeholder="Bild-URL eingeben..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl outline-none text-white text-sm mb-3"
            style={{ background: "#0D0D0D", border: "1px solid #32CD32" }}
          />
          <input
            type="text"
            placeholder="Caption (optional)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl outline-none text-white text-sm mb-4"
            style={{ background: "#0D0D0D", border: "1px solid #2A2A2A" }}
          />
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={submit}
            disabled={loading || !url.trim()}
            className="w-full py-3 rounded-2xl text-black font-bold text-sm"
            style={{
              background: url.trim()
                ? "linear-gradient(135deg, #32CD32, #28A428)"
                : "#2A2A2A",
              boxShadow: url.trim() ? "0 0 16px rgba(50,205,50,0.35)" : "none",
              color: url.trim() ? "#000" : "#505050",
              fontFamily: "Inter, sans-serif",
            }}
          >
            {loading ? "Wird erstellt..." : "Story posten 🌿"}
          </motion.button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.button
      className="flex flex-col items-center gap-1.5 flex-shrink-0"
      whileTap={{ scale: 0.93 }}
      onClick={() => setShowInput(true)}
    >
      <div className="relative">
        <div
          className="w-[58px] h-[58px] rounded-full p-[2.5px]"
          style={{
            background: "linear-gradient(135deg, #1E1E1E, #2A2A2A)",
            border: "1.5px dashed #32CD32",
          }}
        >
          <div
            className="w-full h-full rounded-full flex items-center justify-center"
            style={{ background: "#0D0D0D" }}
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt="me"
                className="w-full h-full rounded-full object-cover opacity-60"
              />
            ) : (
              <Plus size={22} color="#32CD32" />
            )}
          </div>
        </div>
        <div
          className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center"
          style={{
            background: "linear-gradient(135deg, #32CD32, #28A428)",
            border: "2px solid #0D0D0D",
            boxShadow: "0 0 6px rgba(50,205,50,0.5)",
          }}
        >
          <Plus size={10} color="#000" strokeWidth={3} />
        </div>
      </div>
      <span
        className="text-[10px]"
        style={{ color: "#32CD32", fontFamily: "Inter, sans-serif" }}
      >
        Meine Story
      </span>
    </motion.button>
  );
}