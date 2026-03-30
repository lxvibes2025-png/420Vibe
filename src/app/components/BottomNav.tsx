import { useNavigate, useLocation } from "react-router";
import { Home, Search, MessageCircle, User, Plus } from "lucide-react";
import { useAuth } from "../lib/AuthContext";

const tabs = [
  { path: "/feed",    icon: Home,          label: "Feed"    },
  { path: "/explore", icon: Search,        label: "Explore" },
  { path: "/upload",  icon: Plus,          label: "Post",   isCenter: true },
  { path: "/chat",    icon: MessageCircle, label: "Chat"    },
  { path: "/profile", icon: User,          label: "Profil"  },
];

export function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDemoMode } = useAuth();

  return (
    <div
      className="absolute bottom-0 left-0 right-0 z-50"
      style={{
        background: "linear-gradient(to top, #080808 55%, #0D0D0D)",
        borderTop: "1px solid #1E1E1E",
      }}
    >
      <div
        className="flex items-center justify-around px-1"
        style={{
          paddingTop: "6px",
          paddingBottom: "max(env(safe-area-inset-bottom, 0px), 6px)",
        }}
      >
        {tabs.map((tab) => {
          const isActive =
            location.pathname === tab.path ||
            location.pathname.startsWith(tab.path + "/");

          /* ── Upload-Button (Mitte) ── */
          if (tab.isCenter) {
            return (
              <button
                key={tab.path}
                onClick={() => navigate(tab.path)}
                className="relative -top-2 flex items-center justify-center rounded-full transition-all duration-200 active:scale-90"
                style={{
                  width: "40px",
                  height: "40px",
                  background: "linear-gradient(135deg, #32CD32, #28a428)",
                  boxShadow: "0 0 18px rgba(50,205,50,0.55), 0 3px 10px rgba(0,0,0,0.4)",
                  flexShrink: 0,
                }}
                aria-label="Post erstellen"
              >
                <Plus size={18} color="#fff" strokeWidth={2.5} />
              </button>
            );
          }

          /* ── Normale Tabs ── */
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className="flex flex-col items-center flex-1 transition-all duration-150 active:scale-90"
              style={{ gap: "2px", padding: "2px 4px" }}
              aria-label={tab.label}
            >
              <tab.icon
                size={18}
                color={isActive ? "#32CD32" : "#505050"}
                strokeWidth={isActive ? 2.2 : 1.8}
                style={
                  isActive
                    ? { filter: "drop-shadow(0 0 5px rgba(50,205,50,0.5))" }
                    : {}
                }
              />
              <span
                style={{
                  fontSize: "9px",
                  lineHeight: 1,
                  color: isActive ? "#32CD32" : "#505050",
                  fontFamily: "Inter, sans-serif",
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
