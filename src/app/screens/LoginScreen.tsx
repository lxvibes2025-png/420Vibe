import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { Eye, EyeOff, Calendar, Leaf, AlertCircle, Loader2, Wifi, WifiOff } from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import { checkHealth } from "../lib/api";
import { toast } from "sonner";

type Tab = "login" | "register";

export function LoginScreen() {
  const navigate = useNavigate();
  const { signIn, signUp, enterDemoMode } = useAuth();
  const [tab, setTab] = useState<Tab>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);

  // Check server connectivity on mount
  useEffect(() => {
    let cancelled = false;
    checkHealth().then((ok) => {
      if (!cancelled) setServerOnline(ok);
    });
    return () => { cancelled = true; };
  }, []);

  const handleSubmit = async () => {
    setError("");
    if (!email || !password) {
      setError("Bitte fülle alle Felder aus.");
      return;
    }
    if (tab === "register") {
      if (!username) { setError("Bitte gib einen Username ein."); return; }
      if (!birthdate) { setError("Bitte gib dein Geburtsdatum ein."); return; }
      const age = (Date.now() - new Date(birthdate).getTime()) / (365.25 * 24 * 3600 * 1000);
      if (age < 18) { setError("Du musst mindestens 18 Jahre alt sein."); return; }
    }
    setLoading(true);
    try {
      const result = tab === "login"
        ? await signIn(email, password)
        : await signUp(email, password, username);
      if (result?.error) {
        if (result.error.startsWith("SERVER_UNREACHABLE:")) {
          setError("🔌 Server nicht erreichbar. Bitte öffne die App in einem echten Browser-Tab.");
        } else {
          setError(result.error);
        }
      } else {
        toast.success(tab === "login" ? "Willkommen zurück! 🌿" : "Account erstellt! 🌱");
        navigate("/feed");
      }
    } catch (e: any) {
      const msg: string = e.message || "Unbekannter Fehler";
      if (msg.startsWith("SERVER_UNREACHABLE:") || msg.includes("nicht möglich")) {
        setError("🔌 Server nicht erreichbar. Bitte öffne die App in einem echten Browser-Tab.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    toast.success("Demo-Modus aktiv 🌿");
    navigate("/feed");
  };

  return (
    <div
      className="relative w-full min-h-full flex flex-col overflow-hidden"
      style={{ background: "#0D0D0D" }}
    >
      {/* Background gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(50,205,50,0.08) 0%, transparent 60%)",
        }}
      />

      {/* Header */}
      <div className="flex flex-col items-center pt-14 pb-8 px-6">
        <div style={{ filter: "drop-shadow(0 0 20px rgba(50,205,50,0.5))" }}>
          <Leaf size={40} color="#32CD32" />
        </div>
        <h1
          className="mt-3 text-3xl"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 800,
            background: "linear-gradient(135deg, #32CD32, #7FFF00)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          420 Vibes
        </h1>
        <p className="text-sm mt-1" style={{ color: "#A0A0A0" }}>
          {tab === "login" ? "Willkommen zurück 🌿" : "Werde Teil der Community 🌱"}
        </p>

        {/* Server status indicator */}
        {serverOnline !== null && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-2 flex items-center gap-1.5 px-3 py-1 rounded-full"
            style={{
              background: serverOnline
                ? "rgba(50,205,50,0.1)"
                : "rgba(255,80,80,0.1)",
              border: `1px solid ${serverOnline ? "rgba(50,205,50,0.3)" : "rgba(255,80,80,0.3)"}`,
            }}
          >
            {serverOnline ? (
              <Wifi size={12} color="#32CD32" />
            ) : (
              <WifiOff size={12} color="#FF5050" />
            )}
            <span
              className="text-xs"
              style={{
                color: serverOnline ? "#32CD32" : "#FF7070",
                fontFamily: "Inter, sans-serif",
              }}
            >
              {serverOnline ? "Server online" : "Server offline – Demo nutzen"}
            </span>
          </motion.div>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="px-6 mb-6">
        <div className="flex rounded-2xl p-1" style={{ background: "#1A1A1A" }}>
          {(["login", "register"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(""); }}
              className="flex-1 py-3 rounded-xl text-sm transition-all duration-200"
              style={{
                background: tab === t ? "#32CD32" : "transparent",
                color: tab === t ? "#000" : "#707070",
                fontWeight: tab === t ? 700 : 500,
                fontFamily: "Inter, sans-serif",
                boxShadow: tab === t ? "0 0 16px rgba(50,205,50,0.4)" : "none",
              }}
            >
              {t === "login" ? "Login" : "Registrieren"}
            </button>
          ))}
        </div>
      </div>

      {/* Server offline banner */}
      <AnimatePresence>
        {serverOnline === false && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-6 mb-4 overflow-hidden"
          >
            <div
              className="flex items-start gap-3 px-4 py-3 rounded-2xl"
              style={{
                background: "rgba(255,165,0,0.08)",
                border: "1px solid rgba(255,165,0,0.25)",
              }}
            >
              <WifiOff size={16} color="#FFA500" className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold" style={{ color: "#FFA500", fontFamily: "Inter, sans-serif" }}>
                  Server nicht erreichbar
                </p>
                <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "#A07030", fontFamily: "Inter, sans-serif" }}>
                  Die App läuft in einer Sandbox-Vorschau. Öffne sie in einem echten Browser-Tab oder nutze den Demo-Modus.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error banner */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            className="mx-6 mb-4 flex items-start gap-2.5 px-4 py-3 rounded-2xl overflow-hidden"
            style={{
              background: "rgba(255,60,60,0.1)",
              border: "1px solid rgba(255,60,60,0.3)",
            }}
          >
            <AlertCircle size={16} color="#FF4444" className="flex-shrink-0 mt-0.5" />
            <p className="text-xs" style={{ color: "#FF8080", fontFamily: "Inter, sans-serif" }}>
              {error}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, x: tab === "login" ? -20 : 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: tab === "login" ? 20 : -20 }}
          transition={{ duration: 0.25 }}
          className="px-6 flex flex-col gap-4"
        >
          {tab === "register" && (
            <InputField
              label="Username"
              placeholder="@dein_username"
              value={username}
              onChange={setUsername}
              icon="@"
            />
          )}

          <InputField
            label="E-Mail"
            placeholder="deine@email.com"
            value={email}
            onChange={setEmail}
            type="email"
          />

          <div>
            <label
              className="block text-sm mb-2"
              style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif" }}
            >
              Passwort
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                className="w-full px-4 py-4 rounded-2xl pr-12 outline-none transition-all duration-200"
                style={{
                  background: "#1A1A1A",
                  border: "1px solid #2A2A2A",
                  color: "#fff",
                  fontFamily: "Inter, sans-serif",
                }}
                onFocus={(e) => {
                  e.target.style.border = "1px solid #32CD32";
                  e.target.style.boxShadow = "0 0 12px rgba(50,205,50,0.2)";
                }}
                onBlur={(e) => {
                  e.target.style.border = "1px solid #2A2A2A";
                  e.target.style.boxShadow = "none";
                }}
              />
              <button
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2"
                style={{ color: "#A0A0A0" }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {tab === "register" && (
            <>
              <div>
                <label
                  className="block text-sm mb-2"
                  style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif" }}
                >
                  Geburtsdatum
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={birthdate}
                    onChange={(e) => setBirthdate(e.target.value)}
                    className="w-full px-4 py-4 rounded-2xl outline-none transition-all duration-200 pr-12"
                    style={{
                      background: "#1A1A1A",
                      border: "1px solid #2A2A2A",
                      color: "#fff",
                      fontFamily: "Inter, sans-serif",
                      colorScheme: "dark",
                    }}
                    onFocus={(e) => {
                      e.target.style.border = "1px solid #32CD32";
                      e.target.style.boxShadow = "0 0 12px rgba(50,205,50,0.2)";
                    }}
                    onBlur={(e) => {
                      e.target.style.border = "1px solid #2A2A2A";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                  <Calendar size={18} className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "#A0A0A0" }} />
                </div>
              </div>

              <div
                className="flex items-start gap-3 p-4 rounded-2xl"
                style={{ background: "rgba(50,205,50,0.08)", border: "1px solid rgba(50,205,50,0.2)" }}
              >
                <span className="text-lg">🔞</span>
                <p className="text-xs leading-relaxed" style={{ color: "#A0A0A0" }}>
                  Du musst mindestens <span style={{ color: "#32CD32" }}>18 Jahre alt</span> sein,
                  um 420 Vibes zu nutzen.
                </p>
              </div>
            </>
          )}

          {/* Submit Button */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-4 rounded-2xl mt-2 text-black flex items-center justify-center gap-2"
            style={{
              background: "linear-gradient(135deg, #32CD32, #28A428)",
              boxShadow: "0 0 24px rgba(50,205,50,0.45)",
              fontFamily: "Inter, sans-serif",
              fontWeight: 700,
              fontSize: "16px",
              opacity: loading ? 0.8 : 1,
            }}
          >
            {loading && <Loader2 size={18} className="animate-spin" />}
            {loading
              ? "Bitte warten..."
              : tab === "login"
              ? "Einloggen 🌿"
              : "Account erstellen 🌱"}
          </motion.button>

          {tab === "login" && (
            <button
              className="text-sm text-center"
              style={{ color: "#32CD32", fontFamily: "Inter, sans-serif" }}
            >
              Passwort vergessen?
            </button>
          )}

          {/* ── Demo / Gast-Modus ─────────────────────────────────────── */}
          <div className="relative flex items-center gap-3 my-1">
            <div className="flex-1 h-px" style={{ background: "#252525" }} />
            <span className="text-xs" style={{ color: "#404040", fontFamily: "Inter, sans-serif" }}>oder</span>
            <div className="flex-1 h-px" style={{ background: "#252525" }} />
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleDemo}
            className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 text-sm"
            style={{
              background: "rgba(50,205,50,0.06)",
              border: "1px solid rgba(50,205,50,0.2)",
              fontFamily: "Inter, sans-serif",
            }}
          >
            <span className="text-xl">👀</span>
            <div className="text-left">
              <p className="font-bold" style={{ color: "#32CD32" }}>Als Gast ansehen</p>
              <p className="text-xs mt-0.5" style={{ color: "#505050" }}>
                Nur Vorschau · keine Beiträge · keine Interaktion
              </p>
            </div>
          </motion.button>

          {/* Premium hint */}
          <motion.div
            className="flex items-center gap-3 p-4 rounded-2xl mt-1 cursor-pointer"
            style={{
              background: "linear-gradient(135deg, rgba(255,215,0,0.08), rgba(50,205,50,0.06))",
              border: "1px solid rgba(255,215,0,0.25)",
            }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/feed")}
          >
            <span className="text-2xl">💎</span>
            <div>
              <p className="text-sm" style={{ color: "#FFD700", fontWeight: 600, fontFamily: "Inter, sans-serif" }}>
                Premium entdecken
              </p>
              <p className="text-xs mt-0.5" style={{ color: "#A0A0A0" }}>
                Werbefrei · AI Feed · Verified Badge
              </p>
            </div>
            <span className="ml-auto text-sm" style={{ color: "#FFD700" }}>→</span>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      <div className="h-12" />
    </div>
  );
}

function InputField({
  label,
  placeholder,
  value,
  onChange,
  type = "text",
  icon,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  icon?: string;
}) {
  return (
    <div>
      <label
        className="block text-sm mb-2"
        style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif" }}
      >
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span
            className="absolute left-4 top-1/2 -translate-y-1/2 text-sm"
            style={{ color: "#A0A0A0" }}
          >
            {icon}
          </span>
        )}
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-4 py-4 rounded-2xl outline-none transition-all duration-200"
          style={{
            background: "#1A1A1A",
            border: "1px solid #2A2A2A",
            color: "#fff",
            fontFamily: "Inter, sans-serif",
            paddingLeft: icon ? "36px" : "16px",
          }}
          onFocus={(e) => {
            e.target.style.border = "1px solid #32CD32";
            e.target.style.boxShadow = "0 0 12px rgba(50,205,50,0.2)";
          }}
          onBlur={(e) => {
            e.target.style.border = "1px solid #2A2A2A";
            e.target.style.boxShadow = "none";
          }}
        />
      </div>
    </div>
  );
}