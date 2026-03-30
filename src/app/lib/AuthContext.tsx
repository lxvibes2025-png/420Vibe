import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import * as api from "./api";

interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  coverImage?: string;
  bio?: string;
  isVerified: boolean;
  isPremium: boolean;
  isAdmin?: boolean;
}

interface AuthCtx {
  session: Session | null;
  user: AuthUser | null;
  userId: string;
  isLoading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    email: string,
    password: string,
    username: string,
  ) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  enterDemoMode: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx>({} as AuthCtx);

const PROFILE_CACHE_KEY = (uid: string) => `420v_profile_cache_${uid}`;
const DEMO_MODE_KEY = "420v_guest_mode";

const DEMO_GUEST_USER: AuthUser = {
  id: "demo_guest_420",
  username: "Gast_Besucher",
  displayName: "Gast 👀",
  avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=GuestVibes420",
  coverImage: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80",
  bio: "🌿 Ich schaue mir 420 Vibes an – ohne Mitgliedschaft",
  isVerified: false,
  isPremium: false,
  isAdmin: false,
};

function readCachedProfile(uid: string): AuthUser | null {
  try {
    const raw = localStorage.getItem(PROFILE_CACHE_KEY(uid));
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function writeCachedProfile(uid: string, profile: AuthUser) {
  try {
    localStorage.setItem(PROFILE_CACHE_KEY(uid), JSON.stringify(profile));
  } catch {
    //
  }
}

/** Räumt alle localStorage-Schlüssel der alten Mock-User (IDs 2–6) auf. */
function purgeLegacyMockData() {
  try {
    const LEGACY_IDS = ["1", "2", "3", "4", "5", "6"];
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      // Posts, Reposts, Kommentare, Profil-Cache, Social-Store alter Mock-IDs
      if (
        key === "420vibes_social_v3" ||
        key === "420v_demo" ||
        LEGACY_IDS.some(
          (id) =>
            key === `420v_posts_${id}` ||
            key === `420v_reposts_${id}` ||
            key === `420v_profile_cache_${id}` ||
            key === `420v_comments_${id}`,
        ) ||
        // Alle Kommentar-Keys alter Mock-Posts (IDs "3" und "4" aus mockData)
        key === "420v_comments_3" ||
        key === "420v_comments_4"
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    if (keysToRemove.length > 0) {
      console.log(`[420Vibes] Legacy mock data purged: ${keysToRemove.join(", ")}`);
    }
  } catch {
    //
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  // Einmalig beim App-Start: alten Mock-Datenmüll aus localStorage entfernen
  useEffect(() => {
    purgeLegacyMockData();
  }, []);

  /**
   * Baut ein Minimal-Profil aus Supabase-Session-Daten.
   * Wird als letzter Fallback verwendet, wenn der Server nicht erreichbar ist.
   */
  const buildProfileFromSession = useCallback((supaUser: any): AuthUser => {
    const meta = supaUser.user_metadata || {};
    const email: string = supaUser.email || "";
    const username: string =
      meta.username ||
      meta.user_name ||
      email.split("@")[0] ||
      "User";
    return {
      id: supaUser.id,
      username,
      displayName: meta.displayName || meta.full_name || username,
      avatar:
        meta.avatar_url ||
        meta.picture ||
        `https://api.dicebear.com/7.x/avataaars/svg?seed=${supaUser.id}`,
      coverImage: meta.cover_image,
      bio: meta.bio || "🌿 420 Vibes Mitglied",
      isVerified: false,
      isPremium: false,
      isAdmin:
        email === "adminvibes420@gmail.com" ||
        username === "420VibesAdmin",
    };
  }, []);

  const loadUserProfile = useCallback(
    async (uid: string, supaUser?: any) => {
      const email: string = supaUser?.email || "";

      // ── Admin-Sonderfall ──────────────────────────────────────────────────────
      if (email === "adminvibes420@gmail.com") {
        const cached = readCachedProfile(uid);
        if (cached) setUser({ ...cached, isAdmin: true, isVerified: true, isPremium: true });

        api.getUser(uid).then((profile) => {
          if (profile?.id) {
            const adminProfile: AuthUser = {
              ...(profile as AuthUser),
              isAdmin: true,
              isVerified: true,
              isPremium: true,
            };
            setUser(adminProfile);
            writeCachedProfile(uid, adminProfile);
          } else {
            const fallback: AuthUser = {
              id: uid,
              username: "420VibesAdmin",
              displayName: "420VibesAdmin",
              avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin-420vibes",
              coverImage: "https://images.unsplash.com/photo-1731279206366-0374d8fd4d28?w=800&q=80",
              bio: "👑 Admin | 420 Vibes Official 💚",
              isVerified: true,
              isPremium: true,
              isAdmin: true,
            };
            setUser(fallback);
            writeCachedProfile(uid, fallback);
          }
        }).catch(() => {
          setUser({
            id: uid,
            username: "420VibesAdmin",
            displayName: "420VibesAdmin",
            avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin-420vibes",
            coverImage: "https://images.unsplash.com/photo-1731279206366-0374d8fd4d28?w=800&q=80",
            bio: "👑 Admin | 420 Vibes Official 💚",
            isVerified: true,
            isPremium: true,
            isAdmin: true,
          });
        });
        return;
      }

      // 1. Sofort: gecachtes Profil verwenden (kein Netzwerk nötig)
      const cached = readCachedProfile(uid);
      if (cached) {
        setUser(cached);
        api.getUser(uid).then((profile) => {
          if (profile?.id) {
            const updated = profile as AuthUser;
            setUser(updated);
            writeCachedProfile(uid, updated);
          }
        }).catch(() => { /* Server nicht erreichbar – Cache bleibt gültig */ });
        return;
      }

      // 2. Sofort aus Session-Metadaten bauen (kein Netzwerk nötig)
      if (supaUser) {
        const sessionProfile = buildProfileFromSession(supaUser);
        setUser(sessionProfile);
        writeCachedProfile(uid, sessionProfile);
      }

      // 3. Server im Hintergrund anfragen
      api.getUser(uid).then((profile) => {
        if (profile?.id) {
          const serverProfile = profile as AuthUser;
          setUser(serverProfile);
          writeCachedProfile(uid, serverProfile);
        }
      }).catch(() => { /* Server nicht erreichbar – Session-Fallback bleibt aktiv */ });
    },
    [buildProfileFromSession],
  );

  useEffect(() => {
    // Demo-Flag aus vorheriger Session wiederherstellen
    const wasDemo = localStorage.getItem(DEMO_MODE_KEY) === "true";
    if (wasDemo) {
      setIsDemoMode(true);
      setUser(DEMO_GUEST_USER);
      setIsLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user?.id) {
        loadUserProfile(session.user.id, session.user).finally(() =>
          setIsLoading(false)
        );
      } else {
        setIsLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        if (session?.user?.id) {
          loadUserProfile(session.user.id, session.user);
        } else if (!isDemoMode) {
          setUser(null);
        }
      },
    );

    return () => subscription.unsubscribe();
  }, [loadUserProfile]);

  const signIn = async (email: string, password: string) => {
    const { error, data } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };

    if (data.session?.user?.id) {
      const uid = data.session.user.id;
      const meta = data.session.user.user_metadata || {};
      api.ensureUserProfile(uid, {
        username: meta.username || meta.user_name || email.split("@")[0],
        displayName: meta.displayName || meta.full_name || meta.username || email.split("@")[0],
        avatar: meta.avatar_url || meta.picture,
      }).catch(() => {});
    }

    return {};
  };

  const signUp = async (email: string, password: string, username: string) => {
    try {
      await api.signup(email, password, username);
      return await signIn(email, password);
    } catch (e: any) {
      return { error: e.message };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setIsDemoMode(false);
    localStorage.removeItem(DEMO_MODE_KEY);
  };

  const enterDemoMode = () => {
    localStorage.setItem(DEMO_MODE_KEY, "true");
    setIsDemoMode(true);
    setUser(DEMO_GUEST_USER);
  };

  const refreshUser = async () => {
    const uid = session?.user?.id;
    if (uid) await loadUserProfile(uid, session?.user);
  };

  const userId = isDemoMode ? DEMO_GUEST_USER.id : (session?.user?.id || "");

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        userId,
        isLoading,
        isDemoMode,
        signIn,
        signUp,
        signOut,
        enterDemoMode,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);