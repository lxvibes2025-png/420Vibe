import { useEffect } from "react";
import { Outlet, useLocation, Navigate } from "react-router";
import { Toaster } from "sonner";
import { BottomNav } from "./components/BottomNav";
import { AuthProvider, useAuth } from "./lib/AuthContext";

const BOTTOM_NAV_PATHS = ["/feed", "/explore", "/upload", "/chat", "/profile"];
const FULLSCREEN_PATHS = ["/feed"];
const NO_OVERFLOW_PATHS = ["/feed", "/chat/"];
const PUBLIC_PATHS = ["/splash", "/login"];

function AppShell() {
  const location = useLocation();
  const { isLoading, userId, isDemoMode, session } = useAuth();

  const isPublic = PUBLIC_PATHS.some((p) => location.pathname.startsWith(p));
  const isAuthenticated = isDemoMode || !!session || !!userId;

  const showBottomNav = BOTTOM_NAV_PATHS.some(
    (p) => location.pathname === p || location.pathname.startsWith(p + "/"),
  );
  const isFullscreen = FULLSCREEN_PATHS.includes(location.pathname);
  const isNoOverflow = NO_OVERFLOW_PATHS.some((p) =>
    p.endsWith("/")
      ? location.pathname.startsWith(p)
      : location.pathname === p,
  );

  // ── Fix Viewport für iOS Safe-Area (Notch / Dynamic Island) ──────────────────
  useEffect(() => {
    const existing = document.querySelector('meta[name="viewport"]');
    const content =
      "width=device-width, initial-scale=1.0, maximum-scale=1.0, viewport-fit=cover";
    if (existing) {
      existing.setAttribute("content", content);
    } else {
      const meta = document.createElement("meta");
      meta.name = "viewport";
      meta.content = content;
      document.head.prepend(meta);
    }
  }, []);

  // ── Loading ───────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div
        className="w-screen h-[100dvh] flex items-center justify-center"
        style={{ background: "#050505" }}
      >
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #32CD32, #28A428)",
              boxShadow: "0 0 28px rgba(50,205,50,0.55)",
            }}
          >
            <span className="text-2xl">🌿</span>
          </div>
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full"
                style={{
                  background: "#32CD32",
                  animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                  opacity: 0.7,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Auth guard ────────────────────────────────────────────────────────────────
  if (!isAuthenticated && !isPublic) {
    return <Navigate to="/login" replace />;
  }

  return (
    // ── Outer Wrapper – füllt den gesamten Bildschirm ──────────────────────────
    <div
      className="w-screen h-[100dvh] overflow-hidden flex items-center justify-center"
      style={{ background: "#050505" }}
    >
      {/* Ambient glow im Hintergrund – nur auf Tablet/Desktop sichtbar */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, rgba(50,205,50,0.04) 0%, transparent 60%)",
        }}
      />

      {/*
        ── App-Container ──────────────────────────────────────────────────────
        Telefon  (< 640px):  100vw × 100dvh  – Vollbild, keine Rundung
        Tablet   (≥ 640px):  520px × 95dvh   – zentrierte Karte mit Rahmen
        Desktop  (≥ 1024px): 540px × 95dvh   – etwas breiter
      */}
      <div
        className={[
          "relative overflow-hidden flex flex-col",
          // Dimensionen
          "w-full h-[100dvh]",
          "sm:w-[520px] sm:h-[95dvh] sm:max-h-[920px]",
          "lg:w-[540px]",
          // Rahmen & Rundung
          "sm:rounded-[44px]",
        ].join(" ")}
        style={{
          background: "#0D0D0D",
          // Rahmen + Glow nur ab sm sichtbar (auf Handy liegt der Container randbündig)
          boxShadow:
            "0 0 0 1px rgba(30,30,30,0.9), 0 0 60px rgba(50,205,50,0.09), 0 40px 100px rgba(0,0,0,0.85)",
        }}
      >
        {/* Subtile Blatt-Glows im Hintergrund */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          <div
            className="absolute -top-20 -right-20 w-64 h-64 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(50,205,50,0.04), transparent 70%)",
            }}
          />
          <div
            className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(0,100,0,0.05), transparent 70%)",
            }}
          />
        </div>

        {/* ── Screen-Inhalt ───────────────────────────────────────────────── */}
        <div
          className="relative z-10 flex-1 min-h-0"
          style={{
            overflowY: isNoOverflow ? "hidden" : "auto",
            overflowX: "hidden",
            // Padding für BottomNav + Safe-Area-Inset (iPhone Notch/Home-Bar)
            paddingBottom:
              showBottomNav && !isFullscreen
                ? "calc(72px + env(safe-area-inset-bottom, 0px))"
                : "env(safe-area-inset-bottom, 0px)",
          }}
        >
          <Outlet />
        </div>

        {/* ── Bottom Navigation ───────────────────────────────────────────── */}
        {showBottomNav && <BottomNav />}
      </div>

      {/* ── Toast Notifications ─────────────────────────────────────────────── */}
      <Toaster
        position="top-center"
        theme="dark"
        toastOptions={{
          style: {
            background: "#1A1A1A",
            border: "1px solid #2A2A2A",
            color: "#fff",
            fontFamily: "Inter, sans-serif",
            fontSize: "13px",
            borderRadius: "16px",
          },
        }}
      />
    </div>
  );
}

export function Root() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
