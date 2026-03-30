import { useState } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  Check,
  Zap,
  Shield,
  Star,
  Rocket,
  Eye,
  Cpu,
  Heart,
  BadgeCheck,
  Loader2,
} from "lucide-react";

const MONTHLY_PRICE = 4.99;
const YEARLY_PRICE = 39.99;
const YEARLY_PER_MONTH = (YEARLY_PRICE / 12).toFixed(2);
const YEARLY_SAVINGS = (MONTHLY_PRICE * 12 - YEARLY_PRICE).toFixed(2);

const features = [
  {
    icon: <Eye size={20} color="#FFD700" />,
    title: "Werbefrei genießen",
    desc: "420 Vibes komplett ohne Unterbrechungen erleben",
    emoji: "🚫",
    color: "#FFD700",
  },
  {
    icon: <Cpu size={20} color="#32CD32" />,
    title: "AI Feed & Personalisierung",
    desc: "Erweiterte KI-Algorithmen für deinen perfekten Feed",
    emoji: "🤖",
    color: "#32CD32",
  },
  {
    icon: <BadgeCheck size={20} color="#FFD700" />,
    title: "Verified Premium Badge",
    desc: "Exklusives Premium-Siegel auf deinem Profil & Posts",
    emoji: "💎",
    color: "#FFD700",
  },
  {
    icon: <Star size={20} color="#32CD32" />,
    title: "Exklusive Creator Features",
    desc: "Erweiterte Analytics, Creator-Tools & mehr Reichweite",
    emoji: "🌟",
    color: "#32CD32",
  },
  {
    icon: <Zap size={20} color="#FFD700" />,
    title: "3× Daily Boosts",
    desc: "Bringe deine Posts täglich in die Trending-Section",
    emoji: "⚡",
    color: "#FFD700",
  },
  {
    icon: <Rocket size={20} color="#32CD32" />,
    title: "Viral Priority",
    desc: "Deine Inhalte werden zuerst im Feed angezeigt",
    emoji: "🚀",
    color: "#32CD32",
  },
];

export function PremiumScreen() {
  const navigate = useNavigate();
  const [plan, setPlan] = useState<"monthly" | "yearly">("yearly");
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async () => {
    setLoading(true);
    // Simulate payment processing
    await new Promise((res) => setTimeout(res, 1800));
    setLoading(false);
    setSubscribed(true);
  };

  return (
    <div
      className="w-full min-h-full"
      style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}
    >
      {/* Hero Header */}
      <div className="relative overflow-hidden">
        {/* Background */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(160deg, #0D1F00 0%, #0D0D0D 45%, #1A1200 100%)",
          }}
        />
        {/* Glow orbs */}
        <div
          className="absolute -top-10 -left-10 w-56 h-56 rounded-full opacity-25"
          style={{ background: "radial-gradient(circle, #32CD32, transparent)" }}
        />
        <div
          className="absolute -top-6 right-0 w-44 h-44 rounded-full opacity-15"
          style={{ background: "radial-gradient(circle, #FFD700, transparent)" }}
        />
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-64 h-20 opacity-20"
          style={{ background: "radial-gradient(ellipse, #32CD32, transparent)" }}
        />

        <div className="relative px-4 pt-6 pb-10">
          {/* Back button */}
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 rounded-full flex items-center justify-center mb-8"
            style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)" }}
          >
            <ArrowLeft size={16} color="#fff" />
          </button>

          {/* Crown & Title */}
          <div className="text-center">
            <motion.div
              animate={{ scale: [1, 1.08, 1], rotate: [0, 4, -4, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="text-6xl mb-5"
              style={{ filter: "drop-shadow(0 0 28px rgba(255,215,0,0.7))" }}
            >
              👑
            </motion.div>
            <h1
              className="text-3xl mb-2"
              style={{
                fontWeight: 900,
                background: "linear-gradient(135deg, #FFD700 0%, #FFA500 50%, #32CD32 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                letterSpacing: "-0.03em",
              }}
            >
              420 Vibes Premium
            </h1>
            <p
              className="text-sm px-8 leading-relaxed"
              style={{ color: "rgba(255,255,255,0.65)" }}
            >
              Erlebe das volle Cannabis-Vibe-Erlebnis 🌿
            </p>
          </div>
        </div>
      </div>

      {/* Support Banner */}
      <div className="px-4 mb-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="flex items-center gap-3 p-4 rounded-2xl"
          style={{
            background: "linear-gradient(135deg, rgba(50,205,50,0.08), rgba(255,215,0,0.05))",
            border: "1px solid rgba(50,205,50,0.2)",
          }}
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(50,205,50,0.12)" }}
          >
            <Heart size={18} color="#32CD32" fill="#32CD32" />
          </div>
          <div className="flex-1">
            <p
              className="text-sm text-white"
              style={{ fontWeight: 700 }}
            >
              Unterstütze 420 Vibes 💚
            </p>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "#A0A0A0" }}>
              Mit deiner Premium-Mitgliedschaft hilfst du aktiv beim Aufbau der App & Community.
            </p>
          </div>
        </motion.div>
      </div>

      {/* Plan Selector */}
      <div className="px-4 mb-5">
        <div
          className="flex rounded-2xl p-1.5 gap-1.5"
          style={{ background: "#141414", border: "1px solid #1E1E1E" }}
        >
          {/* Monthly */}
          <button
            onClick={() => setPlan("monthly")}
            className="flex-1 py-4 px-3 rounded-xl transition-all duration-200"
            style={{
              background: plan === "monthly" ? "#1A1A1A" : "transparent",
              border: plan === "monthly" ? "1px solid #2A2A2A" : "1px solid transparent",
            }}
          >
            <p
              className="text-sm"
              style={{
                color: plan === "monthly" ? "#fff" : "#606060",
                fontWeight: plan === "monthly" ? 700 : 500,
              }}
            >
              Monatlich
            </p>
            <p
              className="text-base mt-0.5"
              style={{
                color: plan === "monthly" ? "#32CD32" : "#404040",
                fontWeight: 800,
              }}
            >
              {MONTHLY_PRICE.toFixed(2).replace(".", ",")} €
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: "#505050" }}>
              pro Monat
            </p>
          </button>

          {/* Yearly */}
          <button
            onClick={() => setPlan("yearly")}
            className="flex-1 py-4 px-3 rounded-xl relative transition-all duration-200"
            style={{
              background:
                plan === "yearly"
                  ? "linear-gradient(135deg, rgba(255,215,0,0.08), rgba(50,205,50,0.06))"
                  : "transparent",
              border:
                plan === "yearly"
                  ? "1px solid rgba(255,215,0,0.35)"
                  : "1px solid transparent",
            }}
          >
            {/* Best Deal badge */}
            <div
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[9px] whitespace-nowrap"
              style={{
                background: "linear-gradient(90deg, #FFD700, #FFA500)",
                color: "#000",
                fontWeight: 800,
                letterSpacing: "0.05em",
              }}
            >
              BESTES ANGEBOT
            </div>
            <p
              className="text-sm"
              style={{
                color: plan === "yearly" ? "#FFD700" : "#606060",
                fontWeight: plan === "yearly" ? 700 : 500,
              }}
            >
              Jährlich
            </p>
            <p
              className="text-base mt-0.5"
              style={{
                color: plan === "yearly" ? "#FFD700" : "#404040",
                fontWeight: 800,
              }}
            >
              {YEARLY_PRICE.toFixed(2).replace(".", ",")} €
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: plan === "yearly" ? "#A07000" : "#404040" }}>
              ({YEARLY_PER_MONTH.replace(".", ",")} €/Monat)
            </p>
          </button>
        </div>

        {/* Savings info */}
        <AnimatePresence>
          {plan === "yearly" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div
                className="mt-2.5 flex items-center justify-center gap-2 py-2.5 rounded-xl"
                style={{
                  background: "rgba(50,205,50,0.07)",
                  border: "1px solid rgba(50,205,50,0.2)",
                }}
              >
                <span className="text-sm">🎉</span>
                <p className="text-xs font-semibold" style={{ color: "#32CD32" }}>
                  Du sparst {YEARLY_SAVINGS.replace(".", ",")} € im Vergleich zum Monatsabo
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Features */}
      <div className="px-4 mb-5">
        <p
          className="text-xs mb-3"
          style={{
            color: "#606060",
            fontWeight: 700,
            letterSpacing: "0.08em",
          }}
        >
          PREMIUM FEATURES
        </p>
        <div className="flex flex-col gap-2">
          {features.map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex items-center gap-3 p-3.5 rounded-2xl"
              style={{
                background: "#141414",
                border: "1px solid #1E1E1E",
              }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: `${feature.color}12`,
                  border: `1px solid ${feature.color}22`,
                }}
              >
                {feature.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white" style={{ fontWeight: 600 }}>
                  {feature.emoji} {feature.title}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "#606060" }}>
                  {feature.desc}
                </p>
              </div>
              <div
                className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(50,205,50,0.15)" }}
              >
                <Check size={11} color="#32CD32" strokeWidth={3} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Price Summary Box */}
      <div className="px-4 mb-5">
        <div
          className="p-4 rounded-2xl"
          style={{
            background: plan === "yearly"
              ? "linear-gradient(135deg, rgba(255,215,0,0.06), rgba(50,205,50,0.04))"
              : "rgba(50,205,50,0.05)",
            border: plan === "yearly"
              ? "1px solid rgba(255,215,0,0.2)"
              : "1px solid rgba(50,205,50,0.2)",
          }}
        >
          <div className="flex justify-between items-center mb-1">
            <span className="text-sm" style={{ color: "#A0A0A0" }}>
              {plan === "yearly" ? "Jahresabo" : "Monatsabo"}
            </span>
            <span
              className="text-lg"
              style={{
                color: plan === "yearly" ? "#FFD700" : "#32CD32",
                fontWeight: 800,
              }}
            >
              {plan === "yearly"
                ? `${YEARLY_PRICE.toFixed(2).replace(".", ",")} €`
                : `${MONTHLY_PRICE.toFixed(2).replace(".", ",")} €`}
            </span>
          </div>
          <p className="text-xs" style={{ color: "#505050" }}>
            {plan === "yearly"
              ? `Einmalige Zahlung · ${YEARLY_PER_MONTH.replace(".", ",")} €/Monat · Jederzeit kündbar`
              : "Monatliche Abrechnung · Jederzeit kündbar"}
          </p>
        </div>
      </div>

      {/* CTA Button */}
      <div className="px-4 pb-10">
        <AnimatePresence mode="wait">
          {subscribed ? (
            <motion.div
              key="success"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full py-5 rounded-2xl flex items-center justify-center gap-3"
              style={{
                background: "linear-gradient(135deg, rgba(50,205,50,0.12), rgba(0,100,0,0.08))",
                border: "2px solid rgba(50,205,50,0.5)",
              }}
            >
              <Check size={22} color="#32CD32" />
              <span style={{ color: "#32CD32", fontWeight: 800, fontSize: "17px" }}>
                Premium aktiviert! 🎉
              </span>
            </motion.div>
          ) : (
            <motion.button
              key="cta"
              whileTap={{ scale: 0.97 }}
              onClick={handleSubscribe}
              disabled={loading}
              className="w-full py-5 rounded-2xl text-black flex items-center justify-center gap-2"
              style={{
                background:
                  plan === "yearly"
                    ? "linear-gradient(135deg, #FFD700, #FFA500)"
                    : "linear-gradient(135deg, #32CD32, #28A428)",
                boxShadow:
                  plan === "yearly"
                    ? "0 0 36px rgba(255,215,0,0.45), 0 8px 28px rgba(0,0,0,0.35)"
                    : "0 0 36px rgba(50,205,50,0.45), 0 8px 28px rgba(0,0,0,0.35)",
                fontWeight: 800,
                fontSize: "16px",
                opacity: loading ? 0.85 : 1,
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Wird verarbeitet...
                </>
              ) : plan === "yearly" ? (
                `💎 Jetzt für ${YEARLY_PRICE.toFixed(2).replace(".", ",")} €/Jahr starten`
              ) : (
                `🌿 Jetzt für ${MONTHLY_PRICE.toFixed(2).replace(".", ",")} €/Monat starten`
              )}
            </motion.button>
          )}
        </AnimatePresence>

        <p className="text-center text-xs mt-3" style={{ color: "#404040" }}>
          Jederzeit kündbar · Kein Risiko · Sichere Zahlung 🔒
        </p>

        {/* Community support note */}
        {!subscribed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-4 text-center"
          >
            <p className="text-xs leading-relaxed" style={{ color: "#505050" }}>
              💚 Jedes Premium-Abo unterstützt direkt den Aufbau von 420 Vibes.{" "}
              <span style={{ color: "#32CD32" }}>Danke für dein Vertrauen!</span>
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
