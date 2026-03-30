import { useEffect } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { useAuth } from "../lib/AuthContext";

export function SplashScreen() {
  const navigate = useNavigate();
  const { session, isDemoMode, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    const timer = setTimeout(() => {
      if (session || isDemoMode) {
        navigate("/feed");
      } else {
        navigate("/login");
      }
    }, 2800);
    return () => clearTimeout(timer);
  }, [navigate, session, isDemoMode, isLoading]);

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden"
      style={{ background: "#0D0D0D", minHeight: "100%" }}
    >
      {/* Background glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, rgba(50,205,50,0.1) 0%, rgba(0,100,0,0.06) 40%, transparent 70%)",
        }}
      />

      {/* Floating leaf particles */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute text-2xl"
          initial={{
            x: Math.random() * 300 - 150,
            y: Math.random() * 600 - 300,
            opacity: 0,
            scale: 0,
          }}
          animate={{
            y: [null, -30, 20, -10],
            opacity: [0, 0.15, 0.1, 0.05],
            scale: [0, 1, 0.8, 0.6],
            rotate: [0, 15, -10, 5],
          }}
          transition={{
            duration: 3,
            delay: i * 0.2,
            ease: "easeOut",
          }}
          style={{
            left: `${10 + (i * 11) % 80}%`,
            top: `${5 + (i * 13) % 90}%`,
          }}
        >
          🌿
        </motion.div>
      ))}

      {/* Logo container */}
      <motion.div
        className="flex flex-col items-center gap-6"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        {/* Animated leaf icon */}
        <motion.div
          animate={{
            scale: [1, 1.05, 1],
            rotate: [0, 3, -3, 0],
          }}
          transition={{
            duration: 2.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{
            filter: "drop-shadow(0 0 30px rgba(50,205,50,0.6))",
          }}
        >
          <LeafLogo />
        </motion.div>

        {/* App name */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <h1
            className="text-5xl tracking-tight"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 900,
              background: "linear-gradient(135deg, #32CD32, #7FFF00)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              textShadow: "none",
            }}
          >
            420 Vibes
          </h1>
          <p
            className="mt-2 text-sm tracking-widest uppercase"
            style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif" }}
          >
            Good Vibes Only 🌿
          </p>
        </motion.div>
      </motion.div>

      {/* Loading dots */}
      <motion.div
        className="absolute bottom-20 flex gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 rounded-full"
            animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.8, delay: i * 0.2, repeat: Infinity }}
            style={{ background: "#32CD32" }}
          />
        ))}
      </motion.div>
    </div>
  );
}

function LeafLogo() {
  return (
    <svg width="100" height="100" viewBox="0 0 100 100" fill="none">
      {/* Cannabis-style leaf */}
      <path
        d="M50 5 C50 5, 35 20, 30 35 C25 50, 28 65, 35 72 L50 95 L65 72 C72 65, 75 50, 70 35 C65 20, 50 5, 50 5Z"
        fill="#32CD32"
        opacity="0.9"
      />
      <path
        d="M50 35 C50 35, 20 25, 10 40 C5 52, 15 65, 30 68 L50 65"
        fill="#28A428"
        opacity="0.85"
      />
      <path
        d="M50 35 C50 35, 80 25, 90 40 C95 52, 85 65, 70 68 L50 65"
        fill="#28A428"
        opacity="0.85"
      />
      <path
        d="M50 50 C50 50, 15 48, 8 58 C5 65, 12 72, 25 72 L50 70"
        fill="#32CD32"
        opacity="0.7"
      />
      <path
        d="M50 50 C50 50, 85 48, 92 58 C95 65, 88 72, 75 72 L50 70"
        fill="#32CD32"
        opacity="0.7"
      />
      {/* Stem */}
      <line x1="50" y1="70" x2="50" y2="95" stroke="#28A428" strokeWidth="3" strokeLinecap="round" />
      {/* Center vein */}
      <line x1="50" y1="15" x2="50" y2="70" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}