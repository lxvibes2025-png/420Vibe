import { motion } from "motion/react";
import { useNavigate } from "react-router";
import { useAuth } from "../lib/AuthContext";

interface GuestLockOverlayProps {
  icon?: string;
  title?: string;
  subtitle?: string;
  /** Volle Seite sperren (default false = nur ein Hinweis-Banner oben) */
  fullPage?: boolean;
}

export function GuestLockOverlay({
  icon = "🔒",
  title = "Nur für Mitglieder",
  subtitle = "Registriere dich kostenlos und entdecke die Community.",
  fullPage = false,
}: GuestLockOverlayProps) {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const handleRegister = () => {
    signOut().then(() => navigate("/login"));
  };

  if (fullPage) {
    return (
      <div
        className="w-full min-h-full flex flex-col items-center justify-center px-8 gap-6"
        style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}
      >
        {/* Glow ring */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 16, stiffness: 200 }}
          className="w-24 h-24 rounded-full flex items-center justify-center text-5xl"
          style={{
            background: "radial-gradient(circle, rgba(50,205,50,0.12) 0%, transparent 70%)",
            border: "1px solid rgba(50,205,50,0.2)",
            boxShadow: "0 0 40px rgba(50,205,50,0.15)",
          }}
        >
          {icon}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-center"
        >
          <h2 className="text-xl font-bold text-white mb-2">{title}</h2>
          <p className="text-sm leading-relaxed" style={{ color: "#606060" }}>
            {subtitle}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex flex-col gap-3 w-full"
        >
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleRegister}
            className="w-full py-4 rounded-2xl text-black font-bold text-sm"
            style={{
              background: "linear-gradient(135deg, #32CD32, #28A428)",
              boxShadow: "0 0 24px rgba(50,205,50,0.4)",
            }}
          >
            Jetzt kostenlos registrieren 🌱
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleRegister}
            className="w-full py-3.5 rounded-2xl text-sm font-semibold"
            style={{
              background: "#1A1A1A",
              border: "1px solid #2A2A2A",
              color: "#A0A0A0",
            }}
          >
            Ich habe bereits ein Konto → Login
          </motion.button>
        </motion.div>
      </div>
    );
  }

  // Banner-Variante (für Feed oben)
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-4 my-3 flex items-center gap-3 p-4 rounded-2xl"
      style={{
        background: "rgba(50,205,50,0.05)",
        border: "1px solid rgba(50,205,50,0.18)",
      }}
    >
      <span className="text-2xl flex-shrink-0">👀</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold" style={{ color: "#32CD32" }}>
          Gast-Modus aktiv
        </p>
        <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "#505050" }}>
          Beiträge anderer Mitglieder sind nur für eingeloggte User sichtbar.
        </p>
      </div>
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={handleRegister}
        className="flex-shrink-0 px-3 py-2 rounded-xl text-xs font-bold"
        style={{
          background: "linear-gradient(135deg, #32CD32, #28A428)",
          color: "#000",
          boxShadow: "0 0 12px rgba(50,205,50,0.3)",
        }}
      >
        Jetzt an&shy;melden
      </motion.button>
    </motion.div>
  );
}
