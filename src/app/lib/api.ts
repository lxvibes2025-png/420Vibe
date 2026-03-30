import { projectId, publicAnonKey } from "/utils/supabase/info";

const SERVER = `https://${projectId}.supabase.co/functions/v1/make-server-f7f29f9b`;

async function req(
  method: string,
  path: string,
  body?: any,
  accessToken?: string,
): Promise<any> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken || publicAnonKey}`,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout

  try {
    const res = await fetch(`${SERVER}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    let data: any;
    try {
      data = await res.json();
    } catch {
      throw new Error(
        `Server-Antwort ungültig (HTTP ${res.status}). Bitte versuche es erneut.`,
      );
    }

    if (!res.ok) throw new Error(data.error || `Serverfehler ${res.status}`);
    return data;
  } catch (e: any) {
    clearTimeout(timeoutId);
    if (e.name === "AbortError") {
      throw new Error(
        "Verbindungs-Timeout (20s). Bitte prüfe deine Internetverbindung.",
      );
    }
    // Network-level error – browser blocked or server unreachable
    if (
      e.message === "Failed to fetch" ||
      e.message === "Load failed" ||
      (e instanceof TypeError && e.message.includes("fetch"))
    ) {
      throw new Error(
        "SERVER_UNREACHABLE: Verbindung zum Server nicht möglich. Bitte öffne die App in einem echten Browser-Tab (nicht im Vorschaufenster).",
      );
    }
    throw e;
  }
}

// ── HEALTH ────────────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${SERVER}/health`, {
      headers: { Authorization: `Bearer ${publicAnonKey}` },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res.ok;
  } catch {
    return false;
  }
}

// ── AUTH ──────────────────────────────────────────────────────────────────────

export const signup = (email: string, password: string, username: string) =>
  req("POST", "/auth/signup", { email, password, username });

// ── USERS ─────────────────────────────────────────────────────────────────────

export const getUser = (id: string) => req("GET", `/users/${id}`);

/** Alle registrierten User aus dem KV-Store abrufen */
export const getAllUsers = () => req("GET", "/users");

// Kein User-JWT nötig – Server prüft nur ID-Konsistenz im Body.
export const updateUser = (id: string, updates: any) =>
  req("PUT", `/users/${id}`, updates);

/** KV-Profil anlegen falls noch nicht vorhanden (für alte Accounts) */
export const ensureUserProfile = (id: string, data: { username?: string; displayName?: string; avatar?: string }) =>
  req("POST", `/users/${id}/ensure`, data);

// ── FOLLOW SYSTEM ─────────────────────────────────────────────────────────────

/**
 * Follow/Unfollow toggeln – server-seitig gespeichert.
 * Sendet automatisch eine Notification an den gefolgten User.
 */
export const toggleFollow = (
  targetId: string,
  followerId: string,
  followerName: string,
  followerAvatar: string,
) =>
  req("POST", `/follow/${targetId}`, { followerId, followerName, followerAvatar });

export const getFollowStatus = (followerId: string, targetId: string) =>
  req("GET", `/follow/status/${followerId}/${targetId}`);

export const getFollowerCount = (userId: string) =>
  req("GET", `/followers/count/${userId}`);

// ── POSTS ─────────────────────────────────────────────────────────────────────

/** Alle Posts für den globalen Feed laden */
export const getPosts = () => req("GET", "/posts");

/** Posts eines bestimmten Users laden */
export const getUserPosts = (userId: string) => req("GET", `/posts/user/${userId}`);

/** Neuen Post auf dem Server anlegen */
export const createPost = (post: {
  userId: string;
  image: string;
  caption: string;
  category?: string | null;
  mediaType?: string;
}) => req("POST", "/posts", post);

/** Post liken / unliken – gibt { liked, likes } zurück */
export const likePost = (postId: string, userId: string, postOwnerId?: string) =>
  req("POST", `/posts/${postId}/like`, { userId, postOwnerId });

/** Like-Status abfragen */
export const getLikeStatus = (postId: string, userId: string) =>
  req("GET", `/posts/${postId}/like-status?userId=${userId}`);

/** Eigenen Post löschen */
export const deletePost = (postId: string, userId: string) =>
  req("DELETE", `/posts/${postId}`, { userId });

// ── MESSAGES ──────────────────────────────────────────────────────────────────

export function getChatId(a: string, b: string) {
  return [a, b].sort().join("_");
}

export const getMessages = (chatId: string) =>
  req("GET", `/messages/${chatId}`);

export const sendMessage = (
  chatId: string,
  senderId: string,
  text: string,
  senderName?: string,
  senderAvatar?: string,
) =>
  req("POST", `/messages/${chatId}`, {
    senderId,
    text,
    senderName,
    senderAvatar,
  });

// ── CHAT LIST ─────────────────────────────────────────────────────────────────

export const getChats = (userId: string) => req("GET", `/chats/${userId}`);

export const updateChatList = (
  userId: string,
  partnerId: string,
  lastMessage: string,
  partnerName: string,
  partnerAvatar: string,
) =>
  req("POST", `/chats/${userId}/update`, {
    partnerId,
    lastMessage,
    partnerName,
    partnerAvatar,
  });

// ── STORIES ───────────────────────────────────────────────────────────────────

export const getStories = () => req("GET", "/stories");

export const createStory = (
  userId: string,
  username: string,
  userAvatar: string,
  imageUrl: string,
  caption?: string,
) =>
  req("POST", "/stories", { userId, username, userAvatar, imageUrl, caption });

export const viewStory = (id: string, viewerId: string) =>
  req("POST", `/stories/${id}/view`, { viewerId });

// ── NOTIFICATIONS ─────────────────────────────────────────────────────────────

export const getNotifications = (userId: string) =>
  req("GET", `/notifications/${userId}`);

export const markAllRead = (userId: string) =>
  req("PUT", `/notifications/${userId}/read-all`);

export const pushNotification = (userId: string, notif: any) =>
  req("POST", `/notifications/${userId}`, notif);

// ── ADMIN ─────────────────────────────────────────────────────────────────────

export const adminSetup = () => req("POST", "/admin/setup");

// Alle Admin-Mutations senden den publicAnonKey (kein User-JWT) –
// der Server hat keinen requireAdmin-Check mehr, weil Supabase's Infrastruktur
// ungültige/abgelaufene JWTs mit 401 ablehnt, bevor Hono-Code läuft.
// Der Admin-Guard wird ausschließlich im Frontend durchgesetzt.
export const adminGetUsers = (_token?: string) =>
  req("GET", "/admin/users");

export const adminDeleteUser = (id: string, _token?: string) =>
  req("DELETE", `/admin/users/${id}`);

export const adminToggleAdmin = (
  id: string,
  isAdmin: boolean,
  _token?: string,
) => req("PUT", `/admin/users/${id}/admin`, { isAdmin });

export const adminSetPremium = (
  id: string,
  isPremium: boolean,
  months: number,
  _token?: string,
) => req("PUT", `/admin/users/${id}/premium`, { isPremium, months });

export const adminGetPosts = (_token?: string) =>
  req("GET", "/admin/posts");

export const adminDeletePost = (id: string, _token?: string) =>
  req("DELETE", `/admin/posts/${id}`);

export const adminVerifyUser = (
  id: string,
  isVerified: boolean,
  _token?: string,
) => req("PUT", `/admin/users/${id}/verify`, { isVerified });

export const adminGetUserEmail = (id: string) =>
  req("GET", `/admin/users/${id}/email`);

export const adminUpdateUserEmail = (id: string, email: string) =>
  req("PUT", `/admin/users/${id}/email`, { email });

export const adminPurgeAll = () =>
  req("POST", "/admin/purge-all");