/**
 * socialStore.ts
 * Globaler Store für Follow-Status.
 * - Optimistisches UI (sofort lokal sichtbar)
 * - Persistiert server-seitig via API (KV-Store → Notification an Ziel-User)
 * - localStorage als Cache, um den Status beim nächsten Mount schnell zu laden
 */

import * as api from "./api";

const STORAGE_KEY = "420vibes_social_v3";

interface SocialData {
  followed: string[];            // User-IDs denen der aktuelle User folgt
  followerDeltas: Record<string, number>; // lokale Zähler-Deltas (für sofortiges UI-Feedback)
}

type Listener = () => void;

// ── Singleton State ─────────────────────────────────────────────────────────

function loadFromStorage(): SocialData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { followed: [], followerDeltas: {} };
}

function saveToStorage(data: SocialData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

let state: SocialData = loadFromStorage();
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((fn) => fn());
}

// ── Public API ──────────────────────────────────────────────────────────────

export const socialStore = {
  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  isFollowing(userId: string): boolean {
    return state.followed.includes(userId);
  },

  getFollowerDelta(userId: string): number {
    return state.followerDeltas[userId] ?? 0;
  },

  /**
   * Follow/Unfollow toggeln.
   * 1. Optimistisches UI (sofort lokal)
   * 2. Server-API (KV + Notification an Ziel-User)
   */
  async toggleFollow(
    targetUserId: string,
    currentUserId: string,
    currentUserName: string,
    currentUserAvatar: string,
  ) {
    const already = state.followed.includes(targetUserId);
    const currentDelta = state.followerDeltas[targetUserId] ?? 0;

    // 1. Sofort lokal updaten (optimistisch)
    if (already) {
      state = {
        ...state,
        followed: state.followed.filter((id) => id !== targetUserId),
        followerDeltas: { ...state.followerDeltas, [targetUserId]: currentDelta - 1 },
      };
    } else {
      state = {
        ...state,
        followed: [...state.followed, targetUserId],
        followerDeltas: { ...state.followerDeltas, [targetUserId]: currentDelta + 1 },
      };
    }
    saveToStorage(state);
    notify();

    // 2. Server-seitig speichern (async, kein Warten auf Ergebnis für UI)
    try {
      await api.toggleFollow(targetUserId, currentUserId, currentUserName, currentUserAvatar);
    } catch (e) {
      console.error("Follow server sync failed:", e);
      // Bei Fehler: lokalen State nicht zurückrollen (optimistisch bleibt)
    }
  },

  /**
   * Follow-Status vom Server laden (beim Profil-Mount).
   * Überschreibt den lokalen Cache für diesen User.
   */
  async syncFromServer(targetUserId: string, currentUserId: string) {
    if (!currentUserId || !targetUserId || currentUserId === targetUserId) return;
    try {
      const { following } = await api.getFollowStatus(currentUserId, targetUserId);
      const alreadyLocal = state.followed.includes(targetUserId);

      if (following && !alreadyLocal) {
        state = { ...state, followed: [...state.followed, targetUserId] };
        saveToStorage(state);
        notify();
      } else if (!following && alreadyLocal) {
        state = { ...state, followed: state.followed.filter((id) => id !== targetUserId) };
        saveToStorage(state);
        notify();
      }
    } catch {
      // Server nicht erreichbar → lokalen Cache behalten
    }
  },
};
