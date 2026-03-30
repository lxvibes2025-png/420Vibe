import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import type { UserStories } from "./StoriesBar";

interface Props {
  groups: UserStories[];
  initialGroupIndex: number;
  currentUserId: string;
  onClose: () => void;
  onStoryViewed: (storyId: string) => void;
}

const STORY_DURATION = 5000;

export function StoryViewer({
  groups,
  initialGroupIndex,
  currentUserId,
  onClose,
  onStoryViewed,
}: Props) {
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [storyIdx, setStoryIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const elapsedRef = useRef<number>(0);

  const group = groups[groupIdx];
  const story = group?.stories[storyIdx];

  const goNextStory = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    elapsedRef.current = 0;
    setProgress(0);
    if (storyIdx < (group?.stories.length ?? 1) - 1) {
      setStoryIdx((i) => i + 1);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((i) => i + 1);
      setStoryIdx(0);
    } else {
      onClose();
    }
  }, [storyIdx, group, groupIdx, groups.length, onClose]);

  const goPrevStory = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    elapsedRef.current = 0;
    setProgress(0);
    if (storyIdx > 0) {
      setStoryIdx((i) => i - 1);
    } else if (groupIdx > 0) {
      const prev = groupIdx - 1;
      setGroupIdx(prev);
      setStoryIdx(groups[prev].stories.length - 1);
    }
  }, [storyIdx, groupIdx, groups]);

  // Auto-progress timer
  useEffect(() => {
    if (paused) return;
    startTimeRef.current = Date.now();
    const tick = 50;
    intervalRef.current = setInterval(() => {
      const elapsed = elapsedRef.current + (Date.now() - startTimeRef.current);
      const pct = Math.min((elapsed / STORY_DURATION) * 100, 100);
      setProgress(pct);
      if (pct >= 100) {
        goNextStory();
      }
    }, tick);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      elapsedRef.current += Date.now() - startTimeRef.current;
    };
  }, [paused, storyIdx, groupIdx, goNextStory]);

  // Mark viewed
  useEffect(() => {
    if (story && !story.viewedBy.includes(currentUserId)) {
      onStoryViewed(story.id);
    }
    // Reset elapsed on story change
    elapsedRef.current = 0;
  }, [story?.id]);

  if (!group || !story) return null;

  const formatTime = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    if (diff < 60000) return "Gerade eben";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
    return `${Math.floor(diff / 86400000)}d`;
  };

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.95)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div
        className="relative overflow-hidden"
        style={{
          width: "min(390px, 100vw)",
          height: "min(844px, 100svh)",
          borderRadius: "clamp(0px, 5vw, 48px)",
          background: "#000",
        }}
      >
        {/* Story Image */}
        <AnimatePresence mode="wait">
          <motion.img
            key={`${groupIdx}-${storyIdx}`}
            src={story.imageUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          />
        </AnimatePresence>

        {/* Gradient overlays */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 28%, transparent 62%, rgba(0,0,0,0.7) 100%)",
          }}
        />

        {/* Progress bars */}
        <div className="absolute top-0 left-0 right-0 px-3 pt-3 flex gap-1 z-20">
          {group.stories.map((s, i) => (
            <div
              key={s.id}
              className="flex-1 rounded-full overflow-hidden"
              style={{ height: "2.5px", background: "rgba(255,255,255,0.3)" }}
            >
              <div
                className="h-full rounded-full transition-none"
                style={{
                  background: "#fff",
                  width:
                    i < storyIdx
                      ? "100%"
                      : i === storyIdx
                      ? `${progress}%`
                      : "0%",
                }}
              />
            </div>
          ))}
        </div>

        {/* User info header */}
        <div className="absolute top-7 left-0 right-0 px-4 flex items-center gap-3 z-20">
          <img
            src={group.userAvatar}
            alt={group.username}
            className="w-9 h-9 rounded-full object-cover flex-shrink-0"
            style={{
              border: "2px solid #32CD32",
              boxShadow: "0 0 8px rgba(50,205,50,0.5)",
            }}
          />
          <div className="flex-1 min-w-0">
            <p
              className="text-sm text-white leading-none"
              style={{ fontWeight: 600, fontFamily: "Inter, sans-serif" }}
            >
              @{group.username}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "rgba(255,255,255,0.6)" }}>
              {formatTime(story.createdAt)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full flex-shrink-0"
            style={{ background: "rgba(0,0,0,0.45)" }}
          >
            <X size={18} color="#fff" />
          </button>
        </div>

        {/* Caption */}
        {story.caption && (
          <div className="absolute bottom-16 left-4 right-4 z-20 pointer-events-none">
            <p
              className="text-sm text-white text-center leading-relaxed px-4 py-2.5 rounded-2xl"
              style={{
                background: "rgba(0,0,0,0.5)",
                fontFamily: "Inter, sans-serif",
                backdropFilter: "blur(8px)",
              }}
            >
              {story.caption}
            </p>
          </div>
        )}

        {/* Views count */}
        <div className="absolute bottom-6 left-4 z-20 pointer-events-none">
          <p className="text-[11px]" style={{ color: "rgba(255,255,255,0.5)" }}>
            👁 {story.viewedBy.length} Aufrufe
          </p>
        </div>

        {/* Group navigation dots */}
        {groups.length > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 z-20 pointer-events-none">
            {groups.map((_, i) => (
              <div
                key={i}
                className="rounded-full transition-all duration-200"
                style={{
                  width: i === groupIdx ? "16px" : "6px",
                  height: "6px",
                  background: i === groupIdx ? "#32CD32" : "rgba(255,255,255,0.3)",
                }}
              />
            ))}
          </div>
        )}

        {/* Navigation tap areas */}
        <div
          className="absolute inset-0 flex z-10"
          onPointerDown={() => {
            setPaused(true);
            elapsedRef.current += Date.now() - startTimeRef.current;
          }}
          onPointerUp={() => {
            setPaused(false);
            startTimeRef.current = Date.now();
          }}
          onPointerLeave={() => {
            if (paused) {
              setPaused(false);
              startTimeRef.current = Date.now();
            }
          }}
        >
          {/* Left tap → prev */}
          <div
            className="w-1/3"
            onClick={(e) => { e.stopPropagation(); goPrevStory(); }}
          />
          {/* Middle → pause */}
          <div className="flex-1" />
          {/* Right tap → next */}
          <div
            className="w-1/3"
            onClick={(e) => { e.stopPropagation(); goNextStory(); }}
          />
        </div>

        {/* Desktop arrow buttons */}
        <button
          className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full items-center justify-center hidden md:flex z-30"
          style={{ background: "rgba(0,0,0,0.4)" }}
          onClick={goPrevStory}
        >
          <ChevronLeft size={20} color="#fff" />
        </button>
        <button
          className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full items-center justify-center hidden md:flex z-30"
          style={{ background: "rgba(0,0,0,0.4)" }}
          onClick={goNextStory}
        >
          <ChevronRight size={20} color="#fff" />
        </button>
      </div>
    </motion.div>
  );
}
