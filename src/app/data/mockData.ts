export interface User {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  coverImage?: string;
  bio?: string;
  isVerified: boolean;
  isPremium: boolean;
  isAdmin?: boolean;
  postsCount: number;
  friendsCount: number;
  likesCount: number;
  isOnline: boolean;
  isFollowing?: boolean;
  isFriend?: boolean;
}

export interface Post {
  id: string;
  userId: string;
  image: string;
  caption: string;
  likes: number;
  comments: number;
  isLiked: boolean;
  timestamp: string;
  category?: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  username: string;
  avatar: string;
  text: string;
  timestamp: string;
  likes: number;
  isLiked: boolean;
}

export interface Chat {
  id: string;
  userId: string;
  lastMessage: string;
  timestamp: string;
  unread: number;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: "like" | "follow" | "friend_request" | "comment";
  message: string;
  timestamp: string;
  isRead: boolean;
}

export const currentUserId = "1";

// ─── Dauerhaft ausgeblendete User-IDs ────────────────────────────────────────
// Leer – alle Mock-User wurden vollständig entfernt.
export const BLOCKED_FEED_USER_IDS: ReadonlySet<string> = new Set();

export const users: User[] = [];

export const posts: Post[] = [];

export const chats: Chat[] = [];

export const messages: Message[] = [];

export const notifications: Notification[] = [];

export function formatCount(n: number): string {
  if (n == null || isNaN(n)) return "0";
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

// ─── Lokaler Post-Store (localStorage) ───────────────────────────────────────
// Jeder User hat seinen eigenen Schlüssel: 420v_posts_{userId}
// Gespeicherte Posts werden in ProfileScreen + FeedScreen zusammengeführt.

export interface LocalPost extends Post {
  isLocal: true;
  mediaType: "image" | "video";
  videoThumbnail?: string; // Base64-Thumbnail für Videos
}

export function getLocalPostsKey(userId: string) {
  return `420v_posts_${userId}`;
}

export function getUserLocalPosts(userId: string): LocalPost[] {
  try {
    const raw = localStorage.getItem(getLocalPostsKey(userId));
    if (!raw) return [];
    return JSON.parse(raw) as LocalPost[];
  } catch {
    return [];
  }
}

export function saveLocalPost(userId: string, post: LocalPost): void {
  // Pruning: max. 30 Posts pro User, damit localStorage nicht überläuft
  const existing = getUserLocalPosts(userId);
  const updated = [post, ...existing].slice(0, 30);

  // Alte Posts bei Speichermangel schrittweise entfernen
  let toStore = updated;
  while (toStore.length > 0) {
    try {
      localStorage.setItem(getLocalPostsKey(userId), JSON.stringify(toStore));
      return; // Erfolg
    } catch (e) {
      if (toStore.length <= 1) {
        // Auch mit einem einzigen Post kein Platz → Fehler nach oben weitergeben
        throw e;
      }
      // Ältesten Post entfernen und nochmal versuchen
      toStore = toStore.slice(0, toStore.length - 1);
    }
  }
}

export function deleteLocalPost(userId: string, postId: string): void {
  try {
    const existing = getUserLocalPosts(userId);
    const updated = existing.filter((p) => p.id !== postId);
    localStorage.setItem(getLocalPostsKey(userId), JSON.stringify(updated));
  } catch {
    //
  }
}

// Alle Posts (Mock + localStorage aller User) für den Feed
export function getAllPostsWithLocal(): Post[] {
  // Alle 420v_posts_* Keys aus localStorage dynamisch scannen
  const localPosts: Post[] = [];
  const seenIds = new Set<string>();

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("420v_posts_")) {
        const uid = key.replace("420v_posts_", "");
        // Geblockte User überspringen
        if (BLOCKED_FEED_USER_IDS.has(uid)) continue;
        getUserLocalPosts(uid).forEach((p) => {
          if (!seenIds.has(p.id)) {
            seenIds.add(p.id);
            localPosts.push(p);
          }
        });
      }
    }
  } catch {
    // localStorage not available
  }

  // Lokale Posts nach ISO-Timestamp sortieren (neueste zuerst)
  localPosts.sort((a, b) => {
    const tA = new Date(a.timestamp).getTime();
    const tB = new Date(b.timestamp).getTime();
    const validA = !isNaN(tA);
    const validB = !isNaN(tB);
    if (validA && validB) return tB - tA;
    if (validA) return -1;
    if (validB) return 1;
    return 0;
  });

  // Mock-Posts ebenfalls filtern
  const filteredMock = posts.filter((p) => !BLOCKED_FEED_USER_IDS.has(p.userId));

  // Lokale Posts (echte Uploads) kommen zuerst, danach Mock-Posts
  return [...localPosts, ...filteredMock];
}

// Freunde-Feed: Nur Posts von Usern, denen der aktuelle User folgt
export function getFriendsFeedPosts(followedIds: string[]): Post[] {
  if (!followedIds.length) return [];
  const all = getAllPostsWithLocal();
  return all.filter(
    (p) => followedIds.includes(p.userId) && !BLOCKED_FEED_USER_IDS.has(p.userId)
  );
}

// ─── Kommentar-Store (localStorage) ──────────────────────────────────────────
export function getCommentsKey(postId: string) {
  return `420v_comments_${postId}`;
}

export function getPostComments(postId: string): Comment[] {
  try {
    const raw = localStorage.getItem(getCommentsKey(postId));
    if (!raw) return [];
    return JSON.parse(raw) as Comment[];
  } catch {
    return [];
  }
}

export function addComment(postId: string, comment: Comment): void {
  try {
    const existing = getPostComments(postId);
    localStorage.setItem(getCommentsKey(postId), JSON.stringify([...existing, comment]));
  } catch (e) {
    console.error("addComment error:", e);
  }
}

export function deleteComment(postId: string, commentId: string): void {
  try {
    const existing = getPostComments(postId);
    localStorage.setItem(getCommentsKey(postId), JSON.stringify(existing.filter((c) => c.id !== commentId)));
  } catch {
    //
  }
}

export function toggleCommentLike(postId: string, commentId: string): void {
  try {
    const comments = getPostComments(postId);
    const updated = comments.map((c) =>
      c.id === commentId
        ? { ...c, isLiked: !c.isLiked, likes: c.isLiked ? c.likes - 1 : c.likes + 1 }
        : c
    );
    localStorage.setItem(getCommentsKey(postId), JSON.stringify(updated));
  } catch {
    //
  }
}

export function getCommentCount(postId: string): number {
  return getPostComments(postId).length;
}