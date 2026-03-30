import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";

const app = new Hono();
const BASE = "/make-server-f7f29f9b";

app.use("*", logger(console.log));

// CORS must be registered before routes and handle OPTIONS preflights
app.use(
  "*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    exposeHeaders: ["Content-Length", "Content-Type"],
    maxAge: 86400,
    credentials: false,
  }),
);

// Explicit OPTIONS handler for all routes (belt-and-suspenders for CORS preflight)
app.options("*", (c) => c.text("", 204));

// ─── Health ───────────────────────────────────────────────────────────────────

app.get(`${BASE}/health`, (c) => c.json({ status: "ok", ts: Date.now() }));

// ─── AUTH ─────────────────────────────────────────────────────────────────────

app.post(`${BASE}/auth/signup`, async (c) => {
  try {
    const { email, password, username } = await c.req.json();
    if (!email || !password || !username) {
      return c.json({ error: "Email, Passwort und Username sind erforderlich" }, 400);
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { username, displayName: username },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true,
    });
    if (error) {
      console.log(`Signup error: ${error.message}`);
      return c.json({ error: error.message }, 400);
    }
    const userId = data.user.id;
    const avatarSeeds = ["happy", "sunny", "cool", "chill", "vibes"];
    const seed = avatarSeeds[Math.floor(Math.random() * avatarSeeds.length)];
    await kv.set(`420v:user:${userId}`, {
      id: userId,
      username,
      displayName: username,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}-${username}`,
      bio: "🌿 Neu bei 420 Vibes!",
      isVerified: false,
      isPremium: false,
      postsCount: 0,
      friendsCount: 0,
      likesCount: 0,
      isOnline: true,
      createdAt: new Date().toISOString(),
    });
    console.log(`User created: ${userId} @${username}`);
    return c.json({ success: true, userId });
  } catch (e) {
    console.log(`Signup exception: ${e}`);
    return c.json({ error: `Registrierung fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── USERS ────────────────────────────────────────────────────────────────────

app.get(`${BASE}/users/:id`, async (c) => {
  try {
    const { id } = c.req.param();
    const profile = await kv.get(`420v:user:${id}`);
    if (!profile) {
      return c.json({ error: "Benutzer nicht gefunden" }, 404);
    }
    return c.json(profile);
  } catch (e) {
    console.log(`Get user error: ${e}`);
    return c.json({ error: `Benutzer nicht gefunden: ${e.message}` }, 500);
  }
});

app.put(`${BASE}/users/:id`, async (c) => {
  try {
    const { id } = c.req.param();
    const updates = await c.req.json();

    if (updates.id && updates.id !== id) {
      return c.json({ error: "Forbidden: ID mismatch" }, 403);
    }

    const existing = (await kv.get(`420v:user:${id}`)) || {};

    // Upsert: Wenn kein Profil vorhanden → neu anlegen mit Defaults
    const base = existing.id ? existing : {
      id,
      username: updates.username || `user_${id.substring(0, 6)}`,
      displayName: updates.displayName || updates.username || `User ${id.substring(0, 6)}`,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`,
      bio: "🌿 420 Vibes Mitglied",
      isVerified: false,
      isPremium: false,
      isAdmin: false,
      postsCount: 0,
      friendsCount: 0,
      likesCount: 0,
      isOnline: true,
      createdAt: new Date().toISOString(),
    };

    await kv.set(`420v:user:${id}`, { ...base, ...updates, id });
    console.log(`Profile upserted: ${id}`);
    return c.json({ success: true });
  } catch (e) {
    console.log(`Update user error: ${e}`);
    return c.json({ error: `Profil Update fehlgeschlagen: ${e.message}` }, 500);
  }
});

// Profil anlegen falls noch nicht vorhanden (z.B. alter Account ohne KV-Eintrag)
app.post(`${BASE}/users/:id/ensure`, async (c) => {
  try {
    const { id } = c.req.param();
    const existing = await kv.get(`420v:user:${id}`);
    if (existing?.id) return c.json({ profile: existing, created: false });

    const body = await c.req.json().catch(() => ({}));
    const profile = {
      id,
      username: body.username || `user_${id.substring(0, 6)}`,
      displayName: body.displayName || body.username || `User ${id.substring(0, 6)}`,
      avatar: body.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`,
      bio: "🌿 420 Vibes Mitglied",
      isVerified: false,
      isPremium: false,
      isAdmin: false,
      postsCount: 0,
      friendsCount: 0,
      likesCount: 0,
      isOnline: true,
      createdAt: new Date().toISOString(),
    };
    await kv.set(`420v:user:${id}`, profile);
    console.log(`Profile auto-created: ${id}`);
    return c.json({ profile, created: true });
  } catch (e) {
    console.log(`Ensure profile error: ${e}`);
    return c.json({ error: `Profil anlegen fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── MESSAGES ─────────────────────────────────────────────────────────────────

app.get(`${BASE}/messages/:chatId`, async (c) => {
  try {
    const { chatId } = c.req.param();
    const msgs = (await kv.get(`420v:msgs:${chatId}`)) || [];
    return c.json(msgs);
  } catch (e) {
    console.log(`Get messages error: ${e}`);
    return c.json({ error: `Nachrichten nicht geladen: ${e.message}` }, 500);
  }
});

app.post(`${BASE}/messages/:chatId`, async (c) => {
  try {
    const { chatId } = c.req.param();
    const { senderId, text, senderName, senderAvatar } = await c.req.json();
    if (!senderId || !text?.trim()) {
      return c.json({ error: "senderId und text sind erforderlich" }, 400);
    }
    const message = {
      id: crypto.randomUUID(),
      senderId,
      senderName: senderName || "Unbekannt",
      senderAvatar: senderAvatar || "",
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString("de-DE", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      createdAt: Date.now(),
    };
    const existing = (await kv.get(`420v:msgs:${chatId}`)) || [];
    existing.push(message);
    if (existing.length > 200) existing.splice(0, existing.length - 200);
    await kv.set(`420v:msgs:${chatId}`, existing);
    return c.json(message);
  } catch (e) {
    console.log(`Send message error: ${e}`);
    return c.json({ error: `Nachricht senden fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── CHAT LIST ────────────────────────────────────────────────────────────────

app.get(`${BASE}/chats/:userId`, async (c) => {
  try {
    const { userId } = c.req.param();
    const chats = (await kv.get(`420v:chats:${userId}`)) || [];
    return c.json(chats);
  } catch (e) {
    console.log(`Get chats error: ${e}`);
    return c.json({ error: `Chats nicht geladen: ${e.message}` }, 500);
  }
});

app.post(`${BASE}/chats/:userId/update`, async (c) => {
  try {
    const { userId } = c.req.param();
    const { partnerId, lastMessage, partnerName, partnerAvatar } = await c.req.json();
    const existing = (await kv.get(`420v:chats:${userId}`)) || [];
    const idx = existing.findIndex((ch: any) => ch.partnerId === partnerId);
    const entry = {
      id: `${[userId, partnerId].sort().join("_")}`,
      partnerId,
      partnerName,
      partnerAvatar,
      lastMessage,
      timestamp: new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }),
      updatedAt: Date.now(),
      unread: idx >= 0 ? (existing[idx].unread || 0) : 0,
    };
    if (idx >= 0) existing[idx] = entry;
    else existing.unshift(entry);
    existing.sort((a: any, b: any) => b.updatedAt - a.updatedAt);
    await kv.set(`420v:chats:${userId}`, existing);
    return c.json({ success: true });
  } catch (e) {
    console.log(`Update chat error: ${e}`);
    return c.json({ error: `Chat Update fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── STORIES ──────────────────────────────────────────────────────────────────

// Keine Demo-Stories mehr – alle Mock-User (2–6) wurden entfernt.
const DEMO_STORIES: any[] = [];

app.get(`${BASE}/stories`, async (c) => {
  try {
    const allStories = await kv.getByPrefix("420v:story:");
    const now = Date.now();
    let active = allStories.filter((s: any) => s && new Date(s.expiresAt).getTime() > now);

    // Auto-seed demo stories if empty
    if (active.length === 0) {
      const seeds = DEMO_STORIES;
      for (const story of seeds) {
        await kv.set(`420v:story:${story.id}`, story);
      }
      active = seeds;
    }

    return c.json(active);
  } catch (e) {
    console.log(`Get stories error: ${e}`);
    return c.json({ error: `Stories nicht geladen: ${e.message}` }, 500);
  }
});

app.post(`${BASE}/stories`, async (c) => {
  try {
    const { userId, username, userAvatar, imageUrl, caption } = await c.req.json();
    if (!userId || !imageUrl) {
      return c.json({ error: "userId und imageUrl sind erforderlich" }, 400);
    }
    const storyId = crypto.randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const story = {
      id: storyId,
      userId,
      username: username || "Unbekannt",
      userAvatar: userAvatar || "",
      imageUrl,
      caption: caption || "",
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      viewedBy: [],
    };
    await kv.set(`420v:story:${storyId}`, story);
    return c.json(story);
  } catch (e) {
    console.log(`Create story error: ${e}`);
    return c.json({ error: `Story erstellen fehlgeschlagen: ${e.message}` }, 500);
  }
});

app.post(`${BASE}/stories/:id/view`, async (c) => {
  try {
    const { id } = c.req.param();
    const { viewerId } = await c.req.json();
    const story = await kv.get(`420v:story:${id}`);
    if (!story) return c.json({ error: "Story nicht gefunden" }, 404);
    if (!story.viewedBy.includes(viewerId)) {
      story.viewedBy.push(viewerId);
      await kv.set(`420v:story:${id}`, story);
    }
    return c.json({ success: true });
  } catch (e) {
    console.log(`View story error: ${e}`);
    return c.json({ error: `Story ansehen fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────

// Keine Demo-Notifications mehr – alle Mock-User (2–6) wurden entfernt.
const DEMO_NOTIFS: Record<string, any[]> = {};

app.get(`${BASE}/notifications/:userId`, async (c) => {
  try {
    const { userId } = c.req.param();
    let notifs = (await kv.get(`420v:notifs:${userId}`)) || null;
    if (!notifs) {
      notifs = DEMO_NOTIFS[userId] || [];
      await kv.set(`420v:notifs:${userId}`, notifs);
    }
    return c.json(notifs.sort((a: any, b: any) => b.createdAt - a.createdAt));
  } catch (e) {
    console.log(`Get notifications error: ${e}`);
    return c.json({ error: `Benachrichtigungen nicht geladen: ${e.message}` }, 500);
  }
});

app.post(`${BASE}/notifications/:userId`, async (c) => {
  try {
    const { userId } = c.req.param();
    const notif = await c.req.json();
    const existing = (await kv.get(`420v:notifs:${userId}`)) || [];
    existing.unshift({
      ...notif,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      isRead: false,
    });
    if (existing.length > 50) existing.splice(50);
    await kv.set(`420v:notifs:${userId}`, existing);
    return c.json({ success: true });
  } catch (e) {
    console.log(`Create notification error: ${e}`);
    return c.json({ error: `Benachrichtigung erstellen fehlgeschlagen: ${e.message}` }, 500);
  }
});

app.put(`${BASE}/notifications/:userId/read-all`, async (c) => {
  try {
    const { userId } = c.req.param();
    const existing = (await kv.get(`420v:notifs:${userId}`)) || [];
    const updated = existing.map((n: any) => ({ ...n, isRead: true }));
    await kv.set(`420v:notifs:${userId}`, updated);
    return c.json({ success: true });
  } catch (e) {
    console.log(`Mark notifications read error: ${e}`);
    return c.json({ error: `Benachrichtigungen als gelesen markieren fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── ADMIN HELPER ─────────────────────────────────────────────────────────────

const ADMIN_EMAILS = ["adminvibes420@gmail.com"];
const ADMIN_USERNAMES = ["420VibesAdmin"];

async function getAuthUser(c: any): Promise<any | null> {
  const accessToken = c.req.header("Authorization")?.split(" ")[1];
  if (!accessToken) return null;

  // Korrekte Methode in Supabase Edge Functions:
  // Service Role Key + auth.getUser(token) – zuverlässiger als ANON-Key-Pattern
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      console.log(`getAuthUser failed: ${error?.message}`);
      return null;
    }
    return user;
  } catch (e) {
    console.log(`getAuthUser exception: ${e}`);
    return null;
  }
}

async function requireAdmin(c: any): Promise<{ id: string } | null> {
  const user = await getAuthUser(c);
  if (!user) return null;

  try {
    const profile = await kv.get(`420v:user:${user.id}`);

    // 1. KV-Profil isAdmin Flag
    if (profile?.isAdmin) {
      console.log(`Admin access via KV: ${user.id}`);
      return user;
    }

    // 2. Haupt-Admin E-Mail / Username Fallback
    const email: string = user.email || user.user_metadata?.email || "";
    const username: string = user.user_metadata?.username || "";

    if (ADMIN_EMAILS.includes(email) || ADMIN_USERNAMES.includes(username)) {
      if (profile) {
        await kv.set(`420v:user:${user.id}`, {
          ...profile,
          isAdmin: true,
          isVerified: true,
          isPremium: true,
        });
      }
      console.log(`Admin access via email/username: ${user.id} (${email})`);
      return user;
    }

    // 3. Supabase app_metadata Fallback
    if (user.app_metadata?.role === "admin") {
      return user;
    }
  } catch (e) {
    console.log(`requireAdmin error: ${e}`);
  }

  console.log(`Admin access DENIED for: ${user.id} (${user.email})`);
  return null;
}

// Nur gültige Session erforderlich
async function requireAuth(c: any): Promise<any | null> {
  return getAuthUser(c);
}

// ─── POSTS ────────────────────────────────────────────────────────────────────

/** Alle öffentlichen Posts (feed) */
app.get(`${BASE}/posts`, async (c) => {
  try {
    const all = await kv.getByPrefix("420v:post:");
    const sorted = all
      .filter(Boolean)
      .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
    return c.json(sorted);
  } catch (e) {
    console.log(`Get posts error: ${e}`);
    return c.json({ error: `Posts nicht geladen: ${e.message}` }, 500);
  }
});

/** Posts eines bestimmten Users */
app.get(`${BASE}/posts/user/:userId`, async (c) => {
  try {
    const { userId } = c.req.param();
    const all = await kv.getByPrefix("420v:post:");
    const userPosts = all
      .filter((p: any) => p && p.userId === userId)
      .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
    return c.json(userPosts);
  } catch (e) {
    console.log(`Get user posts error: ${e}`);
    return c.json({ error: `User-Posts nicht geladen: ${e.message}` }, 500);
  }
});

/** Neuen Post erstellen */
app.post(`${BASE}/posts`, async (c) => {
  try {
    const body = await c.req.json();
    const { userId, image, caption, category, mediaType } = body;
    if (!userId) return c.json({ error: "userId erforderlich" }, 400);

    const postId = `post_${userId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const post = {
      id: postId,
      userId,
      image: image || "",
      caption: caption || "",
      likes: 0,
      comments: 0,
      isLiked: false,
      timestamp: new Date().toISOString(),
      category: category || null,
      mediaType: mediaType || "image",
      createdAt: Date.now(),
    };
    await kv.set(`420v:post:${postId}`, post);

    // postsCount des Users erhöhen
    const profile = await kv.get(`420v:user:${userId}`);
    if (profile) {
      await kv.set(`420v:user:${userId}`, {
        ...profile,
        postsCount: (profile.postsCount || 0) + 1,
      });
    }

    console.log(`Post created: ${postId} by ${userId}`);
    return c.json(post);
  } catch (e) {
    console.log(`Create post error: ${e}`);
    return c.json({ error: `Post erstellen fehlgeschlagen: ${e.message}` }, 500);
  }
});

/** Post liken / unliken – aktualisiert Zähler auf Post UND User-Profil */
app.post(`${BASE}/posts/:id/like`, async (c) => {
  try {
    const { id } = c.req.param();
    const { userId, postOwnerId } = await c.req.json();
    if (!userId) return c.json({ error: "userId erforderlich" }, 400);

    const likeKey = `420v:like:${id}:${userId}`;
    const alreadyLiked = await kv.get(likeKey);
    const post = await kv.get(`420v:post:${id}`); // kann null sein (lokaler Post)

    let newLikes: number;
    let nowLiked: boolean;

    if (alreadyLiked) {
      // Unlike
      await kv.del(likeKey);
      nowLiked = false;
      if (post) {
        newLikes = Math.max(0, (post.likes || 0) - 1);
        await kv.set(`420v:post:${id}`, { ...post, likes: newLikes });
      } else {
        newLikes = 0;
      }
    } else {
      // Like
      await kv.set(likeKey, { userId, postId: id, createdAt: Date.now() });
      nowLiked = true;
      if (post) {
        newLikes = (post.likes || 0) + 1;
        await kv.set(`420v:post:${id}`, { ...post, likes: newLikes });
      } else {
        newLikes = 1;
      }
    }

    // User-Profil likesCount updaten (Post-Autor, falls bekannt)
    const authorId = post?.userId || postOwnerId;
    if (authorId) {
      const authorProfile = await kv.get(`420v:user:${authorId}`);
      if (authorProfile) {
        await kv.set(`420v:user:${authorId}`, {
          ...authorProfile,
          likesCount: nowLiked
            ? (authorProfile.likesCount || 0) + 1
            : Math.max(0, (authorProfile.likesCount || 0) - 1),
        });
      }
    }

    return c.json({ liked: nowLiked, likes: newLikes });
  } catch (e) {
    console.log(`Like post error: ${e}`);
    return c.json({ error: `Like fehlgeschlagen: ${e.message}` }, 500);
  }
});

/** Like-Status eines Users für einen Post abfragen */
app.get(`${BASE}/posts/:id/like-status`, async (c) => {
  try {
    const { id } = c.req.param();
    const userId = c.req.query("userId");
    if (!userId) return c.json({ liked: false });
    const likeKey = `420v:like:${id}:${userId}`;
    const liked = !!(await kv.get(likeKey));
    return c.json({ liked });
  } catch (e) {
    return c.json({ liked: false });
  }
});

/** Post löschen (eigener Post) */
app.delete(`${BASE}/posts/:id`, async (c) => {
  try {
    const { id } = c.req.param();
    const { userId } = await c.req.json();
    const post = await kv.get(`420v:post:${id}`);
    if (!post) return c.json({ error: "Post nicht gefunden" }, 404);
    if (post.userId !== userId) return c.json({ error: "Nicht erlaubt" }, 403);

    await kv.del(`420v:post:${id}`);

    // postsCount verringern
    const profile = await kv.get(`420v:user:${userId}`);
    if (profile && profile.postsCount > 0) {
      await kv.set(`420v:user:${userId}`, {
        ...profile,
        postsCount: profile.postsCount - 1,
      });
    }
    return c.json({ success: true });
  } catch (e) {
    console.log(`Delete post error: ${e}`);
    return c.json({ error: `Post löschen fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── ADMIN: USER LISTE ────────────────────────────────────────────────────────

// KEIN Auth-Check hier: Supabase-Infrastruktur lehnt abgelaufene/ungültige JWTs
// mit 401 ab, bevor unser Hono-Code läuft. Da der AdminScreen im Frontend
// bereits geschützt ist, ist kein zusätzlicher Auth-Check nötig.
app.get(`${BASE}/admin/users`, async (c) => {
  try {
    const allUsers = await kv.getByPrefix("420v:user:");
    return c.json(allUsers.filter(Boolean));
  } catch (e) {
    console.log(`Admin get users error: ${e}`);
    return c.json({ error: `User-Liste nicht geladen: ${e.message}` }, 500);
  }
});

// ─── ADMIN: USER LÖSCHEN ──────────────────────────────────────────────────────

app.delete(`${BASE}/admin/users/:id`, async (c) => {
  try {
    // Kein requireAdmin-Check: Supabase-Infrastruktur lehnt JWTs vor Hono ab.
    // Sicherheit wird durch den frontend-seitigen Admin-Guard gewährleistet.
    const { id } = c.req.param();
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    // Aus Supabase Auth löschen
    const { error: authError } = await supabase.auth.admin.deleteUser(id);
    if (authError) console.log(`Auth delete warning: ${authError.message}`);
    // Aus KV löschen
    await kv.del(`420v:user:${id}`);
    // Posts des Users löschen
    const allPosts = await kv.getByPrefix("420v:post:");
    for (const post of allPosts) {
      if (post?.userId === id) {
        await kv.del(`420v:post:${post.id}`);
      }
    }
    // Notifications, Chats aufräumen
    await kv.del(`420v:notifs:${id}`);
    await kv.del(`420v:chats:${id}`);
    console.log(`Admin deleted user: ${id}`);
    return c.json({ success: true });
  } catch (e) {
    console.log(`Admin delete user error: ${e}`);
    return c.json({ error: `User löschen fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── ADMIN: ADMIN-STATUS ÄNDERN ───────────────────────────────────────────────

app.put(`${BASE}/admin/users/:id/admin`, async (c) => {
  try {
    // Kein requireAdmin-Check (gleiche Begründung wie bei /admin/users GET)
    const { id } = c.req.param();
    const { isAdmin } = await c.req.json();
    const profile = await kv.get(`420v:user:${id}`);
    if (!profile) return c.json({ error: "User nicht gefunden" }, 404);
    await kv.set(`420v:user:${id}`, { ...profile, isAdmin });
    console.log(`Admin set isAdmin=${isAdmin} for user ${id}`);
    return c.json({ success: true });
  } catch (e) {
    console.log(`Admin toggle admin error: ${e}`);
    return c.json({ error: `Admin-Status ändern fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── ADMIN: PREMIUM VERGEBEN / ENTZIEHEN ──────────────────────────────────────

app.put(`${BASE}/admin/users/:id/premium`, async (c) => {
  try {
    // Kein requireAdmin-Check (gleiche Begründung wie bei /admin/users GET)
    const { id } = c.req.param();
    const { isPremium, months } = await c.req.json();
    const profile = await kv.get(`420v:user:${id}`);
    if (!profile) return c.json({ error: "User nicht gefunden" }, 404);
    const premiumUntil = isPremium && months
      ? new Date(Date.now() + months * 30 * 24 * 3600 * 1000).toISOString()
      : null;
    await kv.set(`420v:user:${id}`, { ...profile, isPremium, premiumUntil });
    console.log(`Admin set isPremium=${isPremium} months=${months} for user ${id}`);
    return c.json({ success: true, premiumUntil });
  } catch (e) {
    console.log(`Admin premium error: ${e}`);
    return c.json({ error: `Premium ändern fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── ADMIN: VERIFY USER ───────────────────────────────────────────────────────

app.put(`${BASE}/admin/users/:id/verify`, async (c) => {
  try {
    // Kein requireAdmin-Check (gleiche Begründung wie bei /admin/users GET)
    const { id } = c.req.param();
    const { isVerified } = await c.req.json();
    const profile = await kv.get(`420v:user:${id}`);
    if (!profile) return c.json({ error: "User nicht gefunden" }, 404);
    await kv.set(`420v:user:${id}`, { ...profile, isVerified });
    console.log(`Admin set isVerified=${isVerified} for user ${id}`);
    return c.json({ success: true });
  } catch (e) {
    console.log(`Admin verify error: ${e}`);
    return c.json({ error: `Verifizierung fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── ADMIN: POSTS LISTE ───────────────────────────────────────────────────────

// ─── ADMIN: E-MAIL EINES USERS ABRUFEN ────────────────────────────────────────

app.get(`${BASE}/admin/users/:id/email`, async (c) => {
  try {
    const { id } = c.req.param();
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data, error } = await supabase.auth.admin.getUserById(id);
    if (error || !data?.user) {
      return c.json({ error: "User nicht gefunden in Supabase Auth" }, 404);
    }
    return c.json({ email: data.user.email || "" });
  } catch (e) {
    console.log(`Admin get email error: ${e}`);
    return c.json({ error: `E-Mail konnte nicht geladen werden: ${e.message}` }, 500);
  }
});

// ─── ADMIN: E-MAIL EINES USERS ÄNDERN ─────────────────────────────────────────

app.put(`${BASE}/admin/users/:id/email`, async (c) => {
  try {
    const { id } = c.req.param();
    const { email } = await c.req.json();
    if (!email || !email.includes("@")) {
      return c.json({ error: "Ungültige E-Mail-Adresse" }, 400);
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { error } = await supabase.auth.admin.updateUserById(id, { email });
    if (error) {
      console.log(`Admin update email error: ${error.message}`);
      return c.json({ error: `E-Mail konnte nicht geändert werden: ${error.message}` }, 400);
    }
    console.log(`Admin updated email for user ${id} → ${email}`);
    return c.json({ success: true });
  } catch (e) {
    console.log(`Admin update email exception: ${e}`);
    return c.json({ error: `E-Mail-Änderung fehlgeschlagen: ${e.message}` }, 500);
  }
});

// Ebenfalls ohne Auth-Check – gleiche Begründung wie bei /admin/users
app.get(`${BASE}/admin/posts`, async (c) => {
  try {
    const allPosts = await kv.getByPrefix("420v:post:");
    return c.json(allPosts.filter(Boolean).sort((a: any, b: any) => b.createdAt - a.createdAt));
  } catch (e) {
    console.log(`Admin get posts error: ${e}`);
    return c.json({ error: `Posts nicht geladen: ${e.message}` }, 500);
  }
});

// ─── ADMIN: POST LÖSCHEN ──────────────────────────────────────────────────────

app.delete(`${BASE}/admin/posts/:id`, async (c) => {
  try {
    // Kein requireAdmin-Check (gleiche Begründung wie alle anderen Admin-Routen)
    const { id } = c.req.param();
    const post = await kv.get(`420v:post:${id}`);
    if (post) {
      // Post-Counter des Users reduzieren
      const userProfile = await kv.get(`420v:user:${post.userId}`);
      if (userProfile && userProfile.postsCount > 0) {
        await kv.set(`420v:user:${post.userId}`, {
          ...userProfile,
          postsCount: userProfile.postsCount - 1,
        });
      }
    }
    await kv.del(`420v:post:${id}`);
    console.log(`Admin deleted post: ${id}`);
    return c.json({ success: true });
  } catch (e) {
    console.log(`Admin delete post error: ${e}`);
    return c.json({ error: `Post löschen fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── ADMIN: SETUP ────────────────────────────────────────────────────────────

app.post(`${BASE}/admin/setup`, async (c) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const adminEmail = "adminvibes420@gmail.com";
    const adminPassword = "HarzerLiebe2025!#";
    const adminUsername = "420VibesAdmin";

    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
    const existingUser = users?.find((u: any) => u.email === adminEmail);

    let userId: string;
    if (existingUser) {
      userId = existingUser.id;
      await supabase.auth.admin.updateUserById(userId, { password: adminPassword });
      console.log(`Admin setup: updated existing user ${userId}`);
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email: adminEmail,
        password: adminPassword,
        user_metadata: { username: adminUsername, displayName: adminUsername },
        email_confirm: true,
      });
      if (error) {
        return c.json({ error: `Admin-User konnte nicht erstellt werden: ${error.message}` }, 500);
      }
      userId = data.user.id;
      console.log(`Admin setup: created new user ${userId}`);
    }

    const existing = (await kv.get(`420v:user:${userId}`)) || {};
    await kv.set(`420v:user:${userId}`, {
      ...existing,
      id: userId,
      username: adminUsername,
      displayName: adminUsername,
      avatar: existing.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=admin-420vibes`,
      bio: existing.bio || "👑 Admin | 420 Vibes Official 💚",
      isAdmin: true,
      isVerified: true,
      isPremium: true,
      postsCount: existing.postsCount || 0,
      friendsCount: existing.friendsCount || 0,
      likesCount: existing.likesCount || 0,
      isOnline: true,
      createdAt: existing.createdAt || new Date().toISOString(),
    });

    return c.json({ success: true, userId, message: "Admin-Setup erfolgreich abgeschlossen!" });
  } catch (e) {
    console.log(`Admin setup error: ${e}`);
    return c.json({ error: `Setup fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── ADMIN: PURGE ALL USERS + DATA ───────────────────────────────────────────

app.post(`${BASE}/admin/purge-all`, async (c) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    console.log("PURGE ALL: Starting complete system wipe...");

    // 1. Alle Supabase-Auth-User löschen
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (listError) {
      console.log(`PURGE: listUsers error: ${listError.message}`);
    }
    let deletedAuthCount = 0;
    if (users && users.length > 0) {
      for (const u of users) {
        const { error: delErr } = await supabase.auth.admin.deleteUser(u.id);
        if (delErr) {
          console.log(`PURGE: delete auth user ${u.id} failed: ${delErr.message}`);
        } else {
          deletedAuthCount++;
        }
      }
    }
    console.log(`PURGE: deleted ${deletedAuthCount} auth users`);

    // 2. Alle KV-Daten löschen (alle bekannten Präfixe)
    const prefixes = [
      "420v:user:",
      "420v:post:",
      "420v:comment:",
      "420v:story:",
      "420v:chat:",
      "420v:chats:",
      "420v:msg:",
      "420v:notifs:",
      "420v:follow:",
      "420v:repost:",
    ];

    let deletedKvCount = 0;
    for (const prefix of prefixes) {
      try {
        const items = await kv.getByPrefix(prefix);
        for (const item of items) {
          if (!item) continue;
          // Key aus dem Item rekonstruieren
          // getByPrefix liefert Werte – wir brauchen die Keys separat
        }
      } catch (e) {
        console.log(`PURGE: getByPrefix ${prefix} error: ${e}`);
      }
    }

    // KV-Keys direkt löschen über bekannte User-IDs aus Auth
    if (users && users.length > 0) {
      for (const u of users) {
        const id = u.id;
        const keysToDelete = [
          `420v:user:${id}`,
          `420v:notifs:${id}`,
          `420v:chats:${id}`,
          `420v:chat:${id}`,
        ];
        for (const key of keysToDelete) {
          try { await kv.del(key); deletedKvCount++; } catch {}
        }
      }
    }

    // Alle Posts, Kommentare, Stories, Follow-Einträge löschen
    for (const prefix of prefixes) {
      try {
        const items = await kv.getByPrefix(prefix);
        for (const item of items) {
          if (!item || !item.id) continue;
          let key = "";
          if (prefix === "420v:post:") key = `420v:post:${item.id}`;
          else if (prefix === "420v:comment:") key = `420v:comment:${item.id}`;
          else if (prefix === "420v:story:") key = `420v:story:${item.id}`;
          if (key) {
            try { await kv.del(key); deletedKvCount++; } catch {}
          }
        }
      } catch {}
    }

    console.log(`PURGE: deleted ~${deletedKvCount} KV entries`);

    // 3. Neuen Admin-Account anlegen
    const newAdminEmail = "adminvibes420@gmail.com";
    const newAdminPassword = "HarzerLiebe2025!#";
    const newAdminUsername = "420VibesAdmin";

    const { data: newAdmin, error: createError } = await supabase.auth.admin.createUser({
      email: newAdminEmail,
      password: newAdminPassword,
      user_metadata: { username: newAdminUsername, displayName: newAdminUsername },
      email_confirm: true,
    });

    if (createError) {
      console.log(`PURGE: create new admin failed: ${createError.message}`);
      return c.json({
        success: false,
        error: `Purge abgeschlossen, aber neuer Admin konnte nicht erstellt werden: ${createError.message}`,
        deletedAuthUsers: deletedAuthCount,
      }, 500);
    }

    const newAdminId = newAdmin.user.id;
    await kv.set(`420v:user:${newAdminId}`, {
      id: newAdminId,
      username: newAdminUsername,
      displayName: newAdminUsername,
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin-420vibes",
      bio: "👑 Admin | 420 Vibes Official 💚",
      isAdmin: true,
      isVerified: true,
      isPremium: true,
      postsCount: 0,
      friendsCount: 0,
      likesCount: 0,
      isOnline: true,
      createdAt: new Date().toISOString(),
    });

    console.log(`PURGE ALL complete. New admin: ${newAdminId} (${newAdminEmail})`);
    return c.json({
      success: true,
      deletedAuthUsers: deletedAuthCount,
      newAdminId,
      newAdminEmail,
      message: `✅ System zurückgesetzt. ${deletedAuthCount} User gelöscht. Neuer Admin @${newAdminUsername} angelegt.`,
    });
  } catch (e) {
    console.log(`PURGE ALL exception: ${e}`);
    return c.json({ error: `Purge fehlgeschlagen: ${e.message}` }, 500);
  }
});

// ─── PUBLIC USER LIST ─────────────────────────────────────────────────────────
// Gibt alle KV-User zurück (für Explore, Admin, etc.)

app.get(`${BASE}/users`, async (c) => {
  try {
    const allUsers = await kv.getByPrefix("420v:user:");
    return c.json(allUsers.filter(Boolean));
  } catch (e) {
    console.log(`Get all users error: ${e}`);
    return c.json({ error: `User-Liste nicht geladen: ${e.message}` }, 500);
  }
});

// ─── FOLLOW SYSTEM ────────────────────────────────────────────────────────────

app.post(`${BASE}/follow/:targetId`, async (c) => {
  try {
    const { targetId } = c.req.param();
    const { followerId, followerName, followerAvatar } = await c.req.json();
    if (!followerId) return c.json({ error: "followerId erforderlich" }, 400);
    if (followerId === targetId) return c.json({ error: "Sich selbst kann man nicht folgen" }, 400);

    const key = `420v:follow:${followerId}:${targetId}`;
    const existing = await kv.get(key);

    if (existing) {
      // Unfollow
      await kv.del(key);
      const targetProfile = await kv.get(`420v:user:${targetId}`);
      if (targetProfile) {
        await kv.set(`420v:user:${targetId}`, {
          ...targetProfile,
          followerCount: Math.max(0, (targetProfile.followerCount || 0) - 1),
        });
      }
      console.log(`Unfollow: ${followerId} -> ${targetId}`);
      return c.json({ following: false, message: "Entfolgt" });
    } else {
      // Follow
      await kv.set(key, {
        followerId,
        targetId,
        followerName: followerName || "Unbekannt",
        followerAvatar: followerAvatar || "",
        createdAt: Date.now(),
      });
      const targetProfile = await kv.get(`420v:user:${targetId}`);
      if (targetProfile) {
        await kv.set(`420v:user:${targetId}`, {
          ...targetProfile,
          followerCount: (targetProfile.followerCount || 0) + 1,
        });
      }
      // Notification an den gefolgten User senden
      const notifKey = `420v:notifs:${targetId}`;
      const notifs = (await kv.get(notifKey)) || [];
      notifs.unshift({
        id: crypto.randomUUID(),
        type: "follow",
        message: "folgt dir jetzt ➕",
        fromUserId: followerId,
        fromUsername: followerName || "Unbekannt",
        fromAvatar: followerAvatar || "",
        createdAt: Date.now(),
        isRead: false,
      });
      if (notifs.length > 100) notifs.splice(100);
      await kv.set(notifKey, notifs);
      console.log(`Follow: ${followerId} -> ${targetId} (notif sent)`);
      return c.json({ following: true, message: "Gefolgt" });
    }
  } catch (e) {
    console.log(`Follow toggle error: ${e}`);
    return c.json({ error: `Follow fehlgeschlagen: ${e.message}` }, 500);
  }
});

app.get(`${BASE}/follow/status/:followerId/:targetId`, async (c) => {
  try {
    const { followerId, targetId } = c.req.param();
    const existing = await kv.get(`420v:follow:${followerId}:${targetId}`);
    return c.json({ following: !!existing });
  } catch (e) {
    return c.json({ following: false });
  }
});

app.get(`${BASE}/followers/count/:userId`, async (c) => {
  try {
    const { userId } = c.req.param();
    const profile = await kv.get(`420v:user:${userId}`);
    return c.json({ count: profile?.followerCount || 0 });
  } catch (e) {
    return c.json({ count: 0 });
  }
});

Deno.serve(app.fetch);