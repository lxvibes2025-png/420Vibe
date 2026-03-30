import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  Shield,
  Crown,
  UserX,
  Trash2,
  Search,
  RefreshCw,
  Users,
  LayoutDashboard,
  Image,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Settings2,
  BadgeCheck,
  Wifi,
  WifiOff,
  UserCheck,
  BadgeX,
  UserPlus,
  X,
  Eye,
  EyeOff,
  Mail,
  Copy,
  Pencil,
} from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import * as api from "../lib/api";
import { users as mockUsers, posts as mockPosts } from "../data/mockData";
import { toast } from "sonner";

type Tab = "dashboard" | "users" | "posts";
type PremiumDuration = 1 | 3 | 6 | 12;

interface AdminUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  bio?: string;
  email?: string;
  isVerified: boolean;
  isPremium: boolean;
  isAdmin?: boolean;
  postsCount: number;
  friendsCount: number;
  likesCount: number;
  isOnline: boolean;
  premiumUntil?: string;
  createdAt?: string;
}

interface AdminPost {
  id: string;
  userId: string;
  username?: string;
  userAvatar?: string;
  image: string;
  caption: string;
  likes: number;
  comments: number;
  timestamp: string;
  category?: string;
}

interface ConfirmDialog {
  title: string;
  message: string;
  confirmLabel: string;
  confirmColor: string;
  onConfirm: () => void;
}

// ─── Confirm Dialog ───────────────────────────────────────────────────────────

function ConfirmModal({
  dialog,
  onClose,
}: {
  dialog: ConfirmDialog;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{ background: "rgba(0,0,0,0.75)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        transition={{ type: "spring", damping: 20, stiffness: 300 }}
        className="w-full max-w-sm rounded-3xl p-6"
        style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
          style={{ background: "rgba(255,60,60,0.12)" }}
        >
          <AlertTriangle size={22} color="#FF5050" />
        </div>
        <h3
          className="text-center text-lg text-white mb-2"
          style={{ fontFamily: "Inter, sans-serif", fontWeight: 700 }}
        >
          {dialog.title}
        </h3>
        <p
          className="text-center text-sm mb-6 leading-relaxed"
          style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif" }}
        >
          {dialog.message}
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl text-sm"
            style={{
              background: "#252525",
              border: "1px solid #333",
              color: "#A0A0A0",
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
            }}
          >
            Abbrechen
          </button>
          <button
            onClick={() => {
              dialog.onConfirm();
              onClose();
            }}
            className="flex-1 py-3 rounded-2xl text-sm text-white"
            style={{
              background: dialog.confirmColor,
              fontFamily: "Inter, sans-serif",
              fontWeight: 700,
              boxShadow: `0 0 20px ${dialog.confirmColor}55`,
            }}
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Toast Notification ───────────────────────────────────────────────────────

function ToastItem({ msg, color }: { msg: string; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      className="flex items-center gap-2.5 px-4 py-3 rounded-2xl text-sm text-white"
      style={{
        background: "#141414",
        border: `1px solid ${color}55`,
        boxShadow: `0 0 20px ${color}33`,
        maxWidth: "320px",
      }}
    >
      <CheckCircle2 size={16} color={color} />
      <span style={{ fontFamily: "Inter, sans-serif" }}>{msg}</span>
    </motion.div>
  );
}

// ─── Add User Sheet ───────────────────────────────────────────────────────────

function ToggleRow({
  icon, label, description, color, active, onToggle,
}: {
  icon: string; label: string; description: string; color: string; active: boolean; onToggle: () => void;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={onToggle}
      className="flex items-center gap-3 p-3.5 rounded-2xl text-left transition-all"
      style={{
        background: active ? `${color}12` : "#1A1A1A",
        border: active ? `1px solid ${color}40` : "1px solid #252525",
      }}
    >
      <span className="text-lg flex-shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm" style={{ color: active ? color : "#E0E0E0", fontWeight: 600, fontFamily: "Inter, sans-serif" }}>
          {label}
        </p>
        <p className="text-[11px] mt-0.5" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>
          {description}
        </p>
      </div>
      <div
        className="w-11 h-6 rounded-full flex-shrink-0 relative transition-all duration-200"
        style={{ background: active ? color : "#2A2A2A" }}
      >
        <div
          className="absolute top-0.5 w-5 h-5 rounded-full transition-all duration-200"
          style={{ background: "#fff", left: active ? "calc(100% - 22px)" : "2px", boxShadow: "0 1px 4px rgba(0,0,0,0.4)" }}
        />
      </div>
    </motion.button>
  );
}

function AddUserSheet({
  onClose,
  onCreated,
  token,
  isDemoMode,
}: {
  onClose: () => void;
  onCreated: (user: AdminUser) => void;
  token: string;
  isDemoMode: boolean;
}) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [makeAdmin, setMakeAdmin] = useState(false);
  const [makeVerified, setMakeVerified] = useState(false);
  const [makePremium, setMakePremium] = useState(false);
  const [premiumMonths, setPremiumMonths] = useState<PremiumDuration>(1);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async () => {
    setError("");
    if (!email.trim()) return setError("E-Mail ist erforderlich.");
    if (!username.trim()) return setError("Username ist erforderlich.");
    if (password.length < 6) return setError("Passwort muss mindestens 6 Zeichen haben.");

    setLoading(true);
    try {
      const result = await api.signup(email.trim(), password, username.trim());
      if (result?.error) throw new Error(result.error);

      const newUserId: string = result.userId;

      if (!isDemoMode && token && newUserId) {
        if (makeAdmin) await api.adminToggleAdmin(newUserId, true, token).catch(() => {});
        if (makeVerified) await api.adminVerifyUser(newUserId, true, token).catch(() => {});
        if (makePremium) await api.adminSetPremium(newUserId, true, premiumMonths, token).catch(() => {});
      }

      const newUser: AdminUser = {
        id: newUserId || `local-${Date.now()}`,
        username: username.trim(),
        displayName: username.trim(),
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=admin-${username.trim()}`,
        bio: "🌿 Neu bei 420 Vibes!",
        isVerified: makeVerified,
        isPremium: makePremium,
        isAdmin: makeAdmin,
        postsCount: 0,
        friendsCount: 0,
        likesCount: 0,
        isOnline: false,
        createdAt: new Date().toISOString(),
      };
      onCreated(newUser);
      onClose();
    } catch (e: any) {
      setError(e.message || "Unbekannter Fehler beim Erstellen des Accounts.");
    } finally {
      setLoading(false);
    }
  };

  const fieldStyle = {
    background: "#1A1A1A",
    border: "1px solid #2A2A2A",
    fontFamily: "Inter, sans-serif",
    color: "#fff",
  } as React.CSSProperties;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-end"
      style={{ background: "rgba(0,0,0,0.78)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full rounded-t-3xl"
        style={{ background: "#111", maxHeight: "92vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="w-10 h-1 rounded-full mx-auto mt-3 mb-0" style={{ background: "#333" }} />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-4" style={{ borderBottom: "1px solid #1A1A1A" }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(50,205,50,0.12)", border: "1px solid rgba(50,205,50,0.25)" }}>
              <UserPlus size={18} color="#32CD32" />
            </div>
            <div>
              <h3 className="text-white font-bold text-base" style={{ fontFamily: "Inter, sans-serif" }}>
                Neuen User anlegen
              </h3>
              <p className="text-[11px]" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>
                Account erstellen & Berechtigungen vergeben
              </p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "#1A1A1A" }}>
            <X size={15} color="#A0A0A0" />
          </button>
        </div>

        <div className="px-5 py-5 flex flex-col gap-4">
          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2.5 px-4 py-3 rounded-2xl overflow-hidden"
                style={{ background: "rgba(255,60,60,0.1)", border: "1px solid rgba(255,60,60,0.3)" }}
              >
                <AlertTriangle size={14} color="#FF5050" />
                <p className="text-xs" style={{ color: "#FF8080", fontFamily: "Inter, sans-serif" }}>{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* E-Mail */}
          <div>
            <label className="block text-xs mb-1.5" style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif", fontWeight: 600 }}>E-Mail Adresse</label>
            <input
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl outline-none text-sm"
              style={fieldStyle}
              onFocus={(e) => (e.target.style.border = "1px solid #32CD32")}
              onBlur={(e) => (e.target.style.border = "1px solid #2A2A2A")}
            />
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs mb-1.5" style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif", fontWeight: 600 }}>Username</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: "#606060" }}>@</span>
              <input
                type="text"
                placeholder="neuer_user"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-7 pr-4 py-3 rounded-xl outline-none text-sm"
                style={fieldStyle}
                onFocus={(e) => (e.target.style.border = "1px solid #32CD32")}
                onBlur={(e) => (e.target.style.border = "1px solid #2A2A2A")}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs mb-1.5" style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif", fontWeight: 600 }}>Passwort</label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                placeholder="Mindestens 6 Zeichen"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 rounded-xl outline-none text-sm"
                style={fieldStyle}
                onFocus={(e) => (e.target.style.border = "1px solid #32CD32")}
                onBlur={(e) => (e.target.style.border = "1px solid #2A2A2A")}
              />
              <button onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "#606060" }}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px" style={{ background: "#1E1E1E" }} />
            <span className="text-[10px] font-bold" style={{ color: "#404040", letterSpacing: "0.08em" }}>BERECHTIGUNGEN</span>
            <div className="flex-1 h-px" style={{ background: "#1E1E1E" }} />
          </div>

          {/* Toggles */}
          <div className="flex flex-col gap-2">
            <ToggleRow icon="🛡️" label="Admin" description="Vollzugriff auf das Admin Panel" color="#A78BFA" active={makeAdmin} onToggle={() => setMakeAdmin((v) => !v)} />
            <ToggleRow icon="✅" label="Verifiziert" description="Zeigt den Verified-Badge im Profil" color="#32CD32" active={makeVerified} onToggle={() => setMakeVerified((v) => !v)} />
            <ToggleRow icon="💎" label="Premium" description="Sofort Premium-Status vergeben" color="#FFD700" active={makePremium} onToggle={() => setMakePremium((v) => !v)} />
          </div>

          {/* Premium duration */}
          <AnimatePresence>
            {makePremium && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <p className="text-xs mb-2" style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif", fontWeight: 600 }}>Premium-Laufzeit</p>
                <div className="grid grid-cols-4 gap-2">
                  {([1, 3, 6, 12] as PremiumDuration[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => setPremiumMonths(m)}
                      className="py-2.5 rounded-xl text-sm text-center transition-all"
                      style={{
                        background: premiumMonths === m ? "rgba(255,215,0,0.15)" : "#1A1A1A",
                        border: premiumMonths === m ? "1px solid rgba(255,215,0,0.5)" : "1px solid #2A2A2A",
                        color: premiumMonths === m ? "#FFD700" : "#606060",
                        fontWeight: premiumMonths === m ? 700 : 500,
                        fontFamily: "Inter, sans-serif",
                      }}
                    >
                      {m}M
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleCreate}
            disabled={loading}
            className="w-full py-4 rounded-2xl text-sm flex items-center justify-center gap-2 mt-1"
            style={{
              background: "linear-gradient(135deg, #32CD32, #28A428)",
              color: "#000",
              fontWeight: 700,
              fontFamily: "Inter, sans-serif",
              boxShadow: "0 0 24px rgba(50,205,50,0.4)",
              opacity: loading ? 0.8 : 1,
            }}
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
            {loading ? "Erstelle Account..." : "Account erstellen 🌱"}
          </motion.button>

          <div className="h-4" />
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Edit Email Modal ─────────────────────────────────────────────────────────

function EditEmailModal({
  user,
  onClose,
  onSaved,
}: {
  user: AdminUser;
  onClose: () => void;
  onSaved: (userId: string, newEmail: string) => void;
}) {
  const [email, setEmail] = useState(user.email || "");
  const [loading, setLoading] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(!user.email);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  // E-Mail vom Server nachladen falls noch nicht vorhanden
  useEffect(() => {
    if (user.email) { setEmail(user.email); return; }
    setLoadingEmail(true);
    api.adminGetUserEmail(user.id)
      .then((data: any) => { setEmail(data.email || ""); })
      .catch(() => setEmail(""))
      .finally(() => setLoadingEmail(false));
  }, [user.id, user.email]);

  const handleSave = async () => {
    setError("");
    if (!email.trim() || !email.includes("@")) return setError("Bitte eine gültige E-Mail-Adresse eingeben.");
    setLoading(true);
    try {
      await api.adminUpdateUserEmail(user.id, email.trim());
      onSaved(user.id, email.trim());
      onClose();
    } catch (e: any) {
      setError(e.message || "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  };

  const copyId = () => {
    navigator.clipboard.writeText(user.id).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-end"
      style={{ background: "rgba(0,0,0,0.82)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full rounded-t-3xl"
        style={{ background: "#111", maxHeight: "80vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full mx-auto mt-3 mb-0" style={{ background: "#333" }} />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-4" style={{ borderBottom: "1px solid #1A1A1A" }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(50,205,50,0.12)", border: "1px solid rgba(50,205,50,0.25)" }}>
              <Mail size={18} color="#32CD32" />
            </div>
            <div>
              <h3 className="text-white font-bold text-base" style={{ fontFamily: "Inter, sans-serif" }}>
                E-Mail bearbeiten
              </h3>
              <p className="text-[11px]" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>
                @{user.username}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "#1A1A1A" }}>
            <X size={15} color="#A0A0A0" />
          </button>
        </div>

        <div className="px-5 py-5 flex flex-col gap-4">
          {/* User-ID Anzeige */}
          <div>
            <label className="block text-xs mb-1.5" style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif", fontWeight: 600 }}>
              USER ID
            </label>
            <div
              className="flex items-center gap-2 px-4 py-3 rounded-xl"
              style={{ background: "#1A1A1A", border: "1px solid #252525" }}
            >
              <span className="flex-1 text-xs font-mono truncate" style={{ color: "#606060" }}>
                {user.id}
              </span>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={copyId}
                className="flex-shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg text-xs"
                style={{
                  background: copied ? "rgba(50,205,50,0.15)" : "#252525",
                  color: copied ? "#32CD32" : "#A0A0A0",
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  border: copied ? "1px solid rgba(50,205,50,0.3)" : "1px solid #333",
                }}
              >
                <Copy size={11} />
                {copied ? "Kopiert!" : "Kopieren"}
              </motion.button>
            </div>
          </div>

          {/* E-Mail Feld */}
          <div>
            <label className="block text-xs mb-1.5" style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif", fontWeight: 600 }}>
              E-MAIL ADRESSE
            </label>
            {loadingEmail ? (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl" style={{ background: "#1A1A1A", border: "1px solid #252525" }}>
                <Loader2 size={14} color="#32CD32" className="animate-spin" />
                <span className="text-sm" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>Wird geladen...</span>
              </div>
            ) : (
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full px-4 py-3 rounded-xl outline-none text-sm"
                style={{
                  background: "#1A1A1A",
                  border: "1px solid #2A2A2A",
                  color: "#fff",
                  fontFamily: "Inter, sans-serif",
                }}
                onFocus={(e) => (e.target.style.border = "1px solid #32CD32")}
                onBlur={(e) => (e.target.style.border = "1px solid #2A2A2A")}
              />
            )}
          </div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2.5 px-4 py-3 rounded-2xl overflow-hidden"
                style={{ background: "rgba(255,60,60,0.1)", border: "1px solid rgba(255,60,60,0.3)" }}
              >
                <AlertTriangle size={14} color="#FF5050" />
                <p className="text-xs" style={{ color: "#FF8080", fontFamily: "Inter, sans-serif" }}>{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl text-sm"
              style={{ background: "#1A1A1A", border: "1px solid #2A2A2A", color: "#A0A0A0", fontFamily: "Inter, sans-serif", fontWeight: 600 }}
            >
              Abbrechen
            </button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleSave}
              disabled={loading || loadingEmail}
              className="flex-1 py-3 rounded-2xl text-sm flex items-center justify-center gap-2"
              style={{
                background: "linear-gradient(135deg, #32CD32, #28A428)",
                color: "#000",
                fontFamily: "Inter, sans-serif",
                fontWeight: 700,
                boxShadow: "0 0 20px rgba(50,205,50,0.35)",
                opacity: loading ? 0.8 : 1,
              }}
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
              {loading ? "Speichere..." : "Speichern"}
            </motion.button>
          </div>
          <div className="h-2" />
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main AdminScreen ─────────────────────────────────────────────────────────

export function AdminScreen() {
  const navigate = useNavigate();
  const { session, isDemoMode, user: authUser } = useAuth();
  const token = session?.access_token || "";

  const [tab, setTab] = useState<Tab>("dashboard");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupDone, setSetupDone] = useState(false);
  const [search, setSearch] = useState("");
  const [postSearch, setPostSearch] = useState("");
  const [premiumDurations, setPremiumDurations] = useState<
    Record<string, PremiumDuration>
  >({});
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialog | null>(
    null,
  );
  const [toasts, setToasts] = useState<{ id: string; msg: string; color: string }[]>([]);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [editEmailUser, setEditEmailUser] = useState<AdminUser | null>(null);
  const [purgeLoading, setPurgeLoading] = useState(false);

  // Server health check
  useEffect(() => {
    api.checkHealth().then(setServerOnline);
  }, []);

  const showToast = useCallback(
    (msg: string, color = "#32CD32") => {
      const id = Date.now().toString();
      setToasts((prev) => [...prev, { id, msg, color }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    },
    [],
  );

  const confirm = (dialog: ConfirmDialog) => setConfirmDialog(dialog);

  // Load users – immer echte Daten vom Server holen, mockUsers nur als Fallback
  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setUsersError("");
    try {
      // Immer Server anfragen (auch im Demo-Modus), um echte registrierte User zu sehen
      const data = await api.adminGetUsers();
      if (Array.isArray(data) && data.length > 0) {
        // Echte KV-User mit mockUsers zusammenführen (mock als Fallback für Demo-Accounts)
        const kvIds = new Set(data.map((u: any) => u.id));
        const mockFallbacks = mockUsers.filter((mu) => !kvIds.has(mu.id));
        const merged = [...data, ...mockFallbacks] as AdminUser[];
        setUsers(merged);

        // E-Mails für echte KV-User im Hintergrund nachladen
        data.forEach(async (u: AdminUser) => {
          if (!u.email) {
            try {
              const result = await api.adminGetUserEmail(u.id);
              if (result?.email) {
                setUsers((prev) =>
                  prev.map((p) => (p.id === u.id ? { ...p, email: result.email } : p))
                );
              }
            } catch { /* ignorieren – E-Mail bleibt leer */ }
          }
        });
      } else {
        // Server liefert leer → Mock-Daten als Demo-Fallback
        setUsers(mockUsers as AdminUser[]);
      }
    } catch (e: any) {
      console.error("loadUsers failed:", e);
      const msg: string = e.message || "Unbekannter Fehler";
      if (msg.includes("SERVER_UNREACHABLE") || msg.includes("Failed to fetch")) {
        // Server nicht erreichbar → Mock-Daten zeigen
        setUsers(mockUsers as AdminUser[]);
        setUsersError("⚠️ Server nicht erreichbar – Demo-Daten werden angezeigt.");
      } else {
        setUsersError(`Fehler beim Laden: ${msg}`);
        setUsers(mockUsers as AdminUser[]);
      }
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  // Load posts – immer Server anfragen
  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const data = await api.adminGetPosts();
      if (Array.isArray(data) && data.length > 0) {
        setPosts(data);
      } else {
        // Fallback auf Mock-Posts
        const enriched = mockPosts.map((p) => {
          const u = mockUsers.find((u) => u.id === p.userId);
          return { ...p, username: u?.username || "Unbekannt", userAvatar: u?.avatar || "" };
        });
        setPosts(enriched);
      }
    } catch {
      const enriched = mockPosts.map((p) => {
        const u = mockUsers.find((u) => u.id === p.userId);
        return { ...p, username: u?.username, userAvatar: u?.avatar };
      });
      setPosts(enriched);
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    loadUsers();
    loadPosts();
  }, []);

  // Admin Setup
  const handleSetup = async () => {
    setSetupLoading(true);
    try {
      const res = await api.adminSetup();
      setSetupDone(true);
      showToast(
        res.message?.includes("bereits")
          ? "✅ Admin @420VibesAdmin bereits im System"
          : "🎉 Admin @420VibesAdmin erfolgreich erstellt!",
        "#32CD32",
      );
      await loadUsers();
    } catch (e: any) {
      showToast(`❌ Setup fehlgeschlagen: ${e.message}`, "#FF5050");
    } finally {
      setSetupLoading(false);
    }
  };

  // Purge all users + data, then create new admin
  const handlePurgeAll = () => {
    confirm({
      title: "⚠️ System komplett zurücksetzen",
      message:
        "ALLE User und Daten werden unwiderruflich gelöscht! Danach wird automatisch der neue Admin @420VibesAdmin angelegt. Fortfahren?",
      confirmLabel: "Ja, alles löschen",
      confirmColor: "#FF3030",
      onConfirm: async () => {
        setPurgeLoading(true);
        try {
          const res = await api.adminPurgeAll();
          showToast(res.message || "✅ System zurückgesetzt", "#32CD32");
          // localStorage aufräumen
          Object.keys(localStorage)
            .filter((k) => k.startsWith("420v"))
            .forEach((k) => localStorage.removeItem(k));
          setTimeout(() => window.location.reload(), 2500);
        } catch (e: any) {
          showToast(`❌ Purge fehlgeschlagen: ${e.message}`, "#FF5050");
        } finally {
          setPurgeLoading(false);
        }
      },
    });
  };

  // Delete user
  const handleDeleteUser = (user: AdminUser) => {
    confirm({
      title: "User löschen",
      message: `Möchtest du @${user.username} wirklich permanent löschen? Diese Aktion kann nicht rückgängig gemacht werden.`,
      confirmLabel: "Löschen",
      confirmColor: "#FF3030",
      onConfirm: async () => {
        setActionLoading(`del-${user.id}`);
        try {
          if (!isDemoMode && token) {
            await api.adminDeleteUser(user.id, token);
          }
          setUsers((prev) => prev.filter((u) => u.id !== user.id));
          setPosts((prev) => prev.filter((p) => p.userId !== user.id));
          showToast(`🗑️ @${user.username} wurde gelöscht`, "#FF5050");
        } catch (e: any) {
          showToast(`Fehler: ${e.message}`, "#FF5050");
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  // Toggle admin
  const handleToggleAdmin = async (user: AdminUser) => {
    const newVal = !user.isAdmin;
    setActionLoading(`admin-${user.id}`);
    try {
      if (!isDemoMode && token) {
        await api.adminToggleAdmin(user.id, newVal, token);
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isAdmin: newVal } : u)),
      );
      showToast(
        newVal
          ? `🛡️ @${user.username} ist jetzt Admin`
          : `🔓 Admin von @${user.username} entfernt`,
        newVal ? "#32CD32" : "#A0A0A0",
      );
    } catch (e: any) {
      showToast(`Fehler: ${e.message}`, "#FF5050");
    } finally {
      setActionLoading(null);
    }
  };

  // Grant premium
  const handleGrantPremium = async (user: AdminUser) => {
    const months = premiumDurations[user.id] || 1;
    setActionLoading(`premium-${user.id}`);
    try {
      if (!isDemoMode && token) {
        await api.adminSetPremium(user.id, true, months, token);
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isPremium: true } : u)),
      );
      showToast(
        `💎 ${months} Monat${months > 1 ? "e" : ""} Premium für @${user.username}`,
        "#FFD700",
      );
    } catch (e: any) {
      showToast(`Fehler: ${e.message}`, "#FF5050");
    } finally {
      setActionLoading(null);
    }
  };

  // Revoke premium
  const handleRevokePremium = async (user: AdminUser) => {
    setActionLoading(`premium-${user.id}`);
    try {
      if (!isDemoMode && token) {
        await api.adminSetPremium(user.id, false, 0, token);
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isPremium: false } : u)),
      );
      showToast(`❌ Premium von @${user.username} entfernt`, "#FF8040");
    } catch (e: any) {
      showToast(`Fehler: ${e.message}`, "#FF5050");
    } finally {
      setActionLoading(null);
    }
  };

  // Delete post
  const handleDeletePost = (post: AdminPost) => {
    confirm({
      title: "Post löschen",
      message: `Diesen Beitrag von @${post.username || "Unbekannt"} wirklich löschen?`,
      confirmLabel: "Löschen",
      confirmColor: "#FF3030",
      onConfirm: async () => {
        setActionLoading(`post-${post.id}`);
        try {
          if (!isDemoMode && token) {
            await api.adminDeletePost(post.id, token);
          }
          setPosts((prev) => prev.filter((p) => p.id !== post.id));
          setUsers((prev) =>
            prev.map((u) =>
              u.id === post.userId
                ? { ...u, postsCount: Math.max(0, u.postsCount - 1) }
                : u,
            ),
          );
          showToast("🗑️ Beitrag gelöscht", "#FF5050");
        } catch (e: any) {
          showToast(`Fehler: ${e.message}`, "#FF5050");
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  // Toggle verify
  const handleToggleVerify = async (user: AdminUser) => {
    const newVal = !user.isVerified;
    setActionLoading(`verify-${user.id}`);
    try {
      if (!isDemoMode && token) {
        await api.adminVerifyUser(user.id, newVal, token);
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isVerified: newVal } : u)),
      );
      showToast(
        newVal
          ? `✅ @${user.username} ist jetzt verifiziert`
          : `❌ Verifizierung von @${user.username} entfernt`,
        newVal ? "#32CD32" : "#A0A0A0",
      );
    } catch (e: any) {
      showToast(`Fehler: ${e.message}`, "#FF5050");
    } finally {
      setActionLoading(null);
    }
  };

  const filteredUsers = users.filter((u) =>
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.displayName?.toLowerCase().includes(search.toLowerCase()),
  );

  const filteredPosts = posts.filter(
    (p) =>
      p.username?.toLowerCase().includes(postSearch.toLowerCase()) ||
      p.caption?.toLowerCase().includes(postSearch.toLowerCase()),
  );

  const totalPremium = users.filter((u) => u.isPremium).length;
  const totalAdmins = users.filter((u) => u.isAdmin).length;
  const totalOnline = users.filter((u) => u.isOnline).length;

  // ── DASHBOARD TAB ──────────────────────────────────────────────────────────
  const renderDashboard = () => (
    <div className="flex flex-col gap-5">
      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Gesamt User", value: users.length, icon: "👥", color: "#32CD32" },
          { label: "Premium", value: totalPremium, icon: "💎", color: "#FFD700" },
          { label: "Admins", value: totalAdmins, icon: "🛡️", color: "#A78BFA" },
          { label: "Online", value: totalOnline, icon: "🟢", color: "#32CD32" },
          { label: "Posts", value: posts.length, icon: "📸", color: "#60A5FA" },
          { label: "Demo-Modus", value: isDemoMode ? "AN" : "AUS", icon: "🎮", color: isDemoMode ? "#FFD700" : "#606060" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col p-4 rounded-2xl"
            style={{ background: "#1A1A1A", border: "1px solid #222" }}
          >
            <span className="text-xl mb-1">{stat.icon}</span>
            <span
              className="text-2xl"
              style={{ fontWeight: 800, color: stat.color, fontFamily: "Inter, sans-serif" }}
            >
              {stat.value}
            </span>
            <span
              className="text-[11px] mt-0.5"
              style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}
            >
              {stat.label}
            </span>
          </div>
        ))}
      </div>

      {/* Server Status */}
      <div
        className="flex items-center gap-3 p-4 rounded-2xl"
        style={{
          background: "#1A1A1A",
          border: `1px solid ${serverOnline ? "rgba(50,205,50,0.3)" : "rgba(255,80,80,0.3)"}`,
        }}
      >
        {serverOnline === null ? (
          <Loader2 size={18} color="#A0A0A0" className="animate-spin" />
        ) : serverOnline ? (
          <Wifi size={18} color="#32CD32" />
        ) : (
          <WifiOff size={18} color="#FF5050" />
        )}
        <div>
          <p
            className="text-sm"
            style={{
              color: serverOnline ? "#32CD32" : serverOnline === null ? "#A0A0A0" : "#FF7070",
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
            }}
          >
            Server {serverOnline === null ? "wird geprüft..." : serverOnline ? "Online ✓" : "Offline ✗"}
          </p>
          <p className="text-xs mt-0.5" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>
            {isDemoMode ? "Demo-Modus aktiv" : "Echtzeit-Backend verbunden"}
          </p>
        </div>
        <button
          onClick={() => api.checkHealth().then(setServerOnline)}
          className="ml-auto p-2 rounded-xl"
          style={{ background: "#252525" }}
        >
          <RefreshCw size={14} color="#A0A0A0" />
        </button>
      </div>

      {/* Admin Setup Card */}
      <div
        className="p-4 rounded-2xl"
        style={{
          background: "linear-gradient(135deg, rgba(50,205,50,0.06), rgba(167,139,250,0.06))",
          border: "1px solid rgba(50,205,50,0.2)",
        }}
      >
        <div className="flex items-start gap-3 mb-4">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(50,205,50,0.12)" }}
          >
            <Settings2 size={18} color="#32CD32" />
          </div>
          <div>
            <p
              className="text-sm text-white"
              style={{ fontFamily: "Inter, sans-serif", fontWeight: 700 }}
            >
              Admin-Account Setup
            </p>
            <p className="text-xs mt-0.5" style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif" }}>
              Erstellt @Mr.LXVibes💚💯 als Haupt-Admin (idempotent)
            </p>
          </div>
        </div>

        {/* Admin credentials preview */}
        <div
          className="rounded-xl p-3 mb-3 font-mono text-xs space-y-1"
          style={{ background: "#111", border: "1px solid #222" }}
        >
          <div className="flex gap-2">
            <span style={{ color: "#606060" }}>E-Mail:</span>
            <span style={{ color: "#32CD32" }}>adminvibes420@gmail.com</span>
          </div>
          <div className="flex gap-2">
            <span style={{ color: "#606060" }}>Username:</span>
            <span style={{ color: "#FFD700" }}>@420VibesAdmin</span>
          </div>
          <div className="flex gap-2">
            <span style={{ color: "#606060" }}>Rolle:</span>
            <span style={{ color: "#A78BFA" }}>Admin · Premium · Verified</span>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleSetup}
          disabled={setupLoading}
          className="w-full py-3 rounded-xl text-sm flex items-center justify-center gap-2"
          style={{
            background: setupDone
              ? "rgba(50,205,50,0.1)"
              : "linear-gradient(135deg, #32CD32, #28A428)",
            border: setupDone ? "1px solid rgba(50,205,50,0.3)" : "none",
            color: setupDone ? "#32CD32" : "#000",
            fontFamily: "Inter, sans-serif",
            fontWeight: 700,
            boxShadow: setupDone ? "none" : "0 0 20px rgba(50,205,50,0.35)",
          }}
        >
          {setupLoading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : setupDone ? (
            <CheckCircle2 size={16} />
          ) : (
            <Settings2 size={16} />
          )}
          {setupLoading
            ? "Erstelle Admin..."
            : setupDone
            ? "Setup abgeschlossen ✓"
            : "Admin-Account erstellen"}
        </motion.button>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setTab("users")}
          className="p-4 rounded-2xl flex flex-col items-start gap-2"
          style={{ background: "#1A1A1A", border: "1px solid #222" }}
        >
          <Users size={20} color="#32CD32" />
          <span className="text-sm text-white" style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}>
            User verwalten
          </span>
          <span className="text-xs" style={{ color: "#606060" }}>{users.length} Accounts</span>
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setTab("posts")}
          className="p-4 rounded-2xl flex flex-col items-start gap-2"
          style={{ background: "#1A1A1A", border: "1px solid #222" }}
        >
          <Image size={20} color="#60A5FA" />
          <span className="text-sm text-white" style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}>
            Posts moderieren
          </span>
          <span className="text-xs" style={{ color: "#606060" }}>{posts.length} Beiträge</span>
        </motion.button>
      </div>

      {/* Danger Zone */}
      <div
        className="p-4 rounded-2xl flex flex-col gap-3"
        style={{ background: "rgba(255,30,30,0.05)", border: "1px solid rgba(255,50,50,0.2)" }}
      >
        <div className="flex items-center gap-2">
          <AlertTriangle size={15} color="#FF5050" />
          <span className="text-xs font-bold" style={{ color: "#FF5050", fontFamily: "Inter, sans-serif", letterSpacing: "0.06em" }}>
            DANGER ZONE
          </span>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "#808080", fontFamily: "Inter, sans-serif" }}>
          Löscht <strong style={{ color: "#FF8080" }}>alle User, Posts und Daten</strong> aus Supabase Auth + KV-Store und legt anschließend automatisch den Admin @420VibesAdmin neu an.
        </p>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handlePurgeAll}
          disabled={purgeLoading}
          className="w-full py-3 rounded-xl text-sm flex items-center justify-center gap-2"
          style={{
            background: "rgba(255,30,30,0.12)",
            border: "1px solid rgba(255,50,50,0.35)",
            color: "#FF5050",
            fontFamily: "Inter, sans-serif",
            fontWeight: 700,
            opacity: purgeLoading ? 0.7 : 1,
          }}
        >
          {purgeLoading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Trash2 size={15} />
          )}
          {purgeLoading ? "Wird zurückgesetzt..." : "System komplett zurücksetzen"}
        </motion.button>
      </div>
    </div>
  );

  // ── USERS TAB ──────────────────────────────────────────────────────────────
  const renderUsers = () => (
    <div className="flex flex-col gap-3">
      {/* Search + Add Button */}
      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-2 px-3 py-3 rounded-2xl flex-1"
          style={{ background: "#1A1A1A", border: "1px solid #252525" }}
        >
          <Search size={16} color="#606060" />
          <input
            placeholder="Username suchen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent outline-none text-sm text-white placeholder-gray-600"
            style={{ fontFamily: "Inter, sans-serif" }}
          />
          {loadingUsers && <Loader2 size={14} color="#32CD32" className="animate-spin" />}
        </div>
        <motion.button
          whileTap={{ scale: 0.93 }}
          onClick={() => setShowAddUser(true)}
          className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
          style={{
            background: "linear-gradient(135deg, #32CD32, #28A428)",
            boxShadow: "0 0 18px rgba(50,205,50,0.45)",
          }}
        >
          <UserPlus size={18} color="#000" />
        </motion.button>
      </div>

      {/* Hint card */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={() => setShowAddUser(true)}
        className="flex items-center gap-3 p-3.5 rounded-2xl text-left"
        style={{ background: "rgba(50,205,50,0.05)", border: "1px solid rgba(50,205,50,0.2)" }}
      >
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(50,205,50,0.12)" }}>
          <UserPlus size={16} color="#32CD32" />
        </div>
        <div className="flex-1">
          <p className="text-sm text-white font-semibold" style={{ fontFamily: "Inter, sans-serif" }}>Neuen User hinzufügen</p>
          <p className="text-xs mt-0.5" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>Account erstellen · Premium · Admin · Verified setzen</p>
        </div>
        <span style={{ color: "#32CD32", fontSize: "20px", fontWeight: 700 }}>+</span>
      </motion.button>

      {/* Filter chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {[
          { label: `Alle (${users.length})`, filter: "all" },
          { label: `💎 Premium (${totalPremium})`, filter: "premium" },
          { label: `🛡️ Admins (${totalAdmins})`, filter: "admin" },
          { label: `🟢 Online (${totalOnline})`, filter: "online" },
        ].map((chip) => (
          <button
            key={chip.filter}
            className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs whitespace-nowrap"
            style={{
              background: "#1A1A1A",
              border: "1px solid #252525",
              color: "#A0A0A0",
              fontFamily: "Inter, sans-serif",
            }}
            onClick={() => {
              if (chip.filter === "all") setSearch("");
              else if (chip.filter === "premium") setSearch("");
              else if (chip.filter === "admin") setSearch("");
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* User cards */}
      <AnimatePresence mode="popLayout">
        {filteredUsers.map((user) => (
          <motion.div
            key={user.id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, height: 0 }}
            className="rounded-2xl overflow-hidden"
            style={{ background: "#1A1A1A", border: "1px solid #222" }}
          >
            {/* User info */}
            <div className="flex items-center gap-3 p-3">
              <div className="relative flex-shrink-0">
                <img
                  src={user.avatar}
                  alt={user.username}
                  className="w-12 h-12 rounded-full object-cover"
                  style={{ border: "2px solid #2A2A2A" }}
                />
                {user.isOnline && (
                  <div
                    className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full"
                    style={{ background: "#32CD32", border: "2px solid #1A1A1A" }}
                  />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className="text-sm text-white"
                    style={{ fontFamily: "Inter, sans-serif", fontWeight: 700 }}
                  >
                    @{user.username}
                  </span>
                  {user.isAdmin && (
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded-full"
                      style={{
                        background: "rgba(167,139,250,0.15)",
                        color: "#A78BFA",
                        fontWeight: 700,
                      }}
                    >
                      ADMIN
                    </span>
                  )}
                  {user.isPremium && (
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded-full"
                      style={{
                        background: "rgba(255,215,0,0.12)",
                        color: "#FFD700",
                        fontWeight: 700,
                      }}
                    >
                      💎 PREMIUM
                    </span>
                  )}
                  {user.isVerified && (
                    <BadgeCheck size={13} color="#32CD32" />
                  )}
                </div>

                {/* User-ID */}
                <p className="text-[10px] mt-0.5 font-mono truncate" style={{ color: "#404040" }}>
                  ID: {user.id}
                </p>

                {/* E-Mail + Edit-Button */}
                <div className="flex items-center gap-1 mt-0.5">
                  <Mail size={10} color="#505050" />
                  <p className="text-[10px] truncate flex-1" style={{ color: "#505050", fontFamily: "Inter, sans-serif" }}>
                    {user.email || "E-Mail nicht geladen"}
                  </p>
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={(e) => { e.stopPropagation(); setEditEmailUser(user); }}
                    className="flex-shrink-0 flex items-center gap-0.5 px-1.5 py-0.5 rounded-md"
                    style={{ background: "rgba(50,205,50,0.1)", border: "1px solid rgba(50,205,50,0.2)" }}
                    title="E-Mail bearbeiten"
                  >
                    <Pencil size={9} color="#32CD32" />
                  </motion.button>
                </div>

                <p
                  className="text-[10px] mt-0.5"
                  style={{ color: "#505050", fontFamily: "Inter, sans-serif" }}
                >
                  {user.postsCount} Posts ·{" "}
                  {user.isOnline ? (
                    <span style={{ color: "#32CD32" }}>Online</span>
                  ) : (
                    "Offline"
                  )}
                </p>
              </div>

              {/* Delete button */}
              <motion.button
                whileTap={{ scale: 0.93 }}
                onClick={() => handleDeleteUser(user)}
                disabled={actionLoading === `del-${user.id}`}
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: "rgba(255,50,50,0.08)",
                  border: "1px solid rgba(255,50,50,0.2)",
                }}
              >
                {actionLoading === `del-${user.id}` ? (
                  <Loader2 size={14} color="#FF5050" className="animate-spin" />
                ) : (
                  <Trash2 size={14} color="#FF5050" />
                )}
              </motion.button>
            </div>

            {/* Action row */}
            <div
              className="grid grid-cols-2 gap-2 px-3 pb-3"
              style={{ borderTop: "1px solid #222", paddingTop: "10px" }}
            >
              {/* Admin toggle */}
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => handleToggleAdmin(user)}
                disabled={actionLoading === `admin-${user.id}`}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs"
                style={{
                  background: user.isAdmin
                    ? "rgba(167,139,250,0.12)"
                    : "rgba(255,255,255,0.04)",
                  border: user.isAdmin
                    ? "1px solid rgba(167,139,250,0.3)"
                    : "1px solid #2A2A2A",
                  color: user.isAdmin ? "#A78BFA" : "#A0A0A0",
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                }}
              >
                {actionLoading === `admin-${user.id}` ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : user.isAdmin ? (
                  <UserX size={13} />
                ) : (
                  <Shield size={13} />
                )}
                {user.isAdmin ? "Admin entfernen" : "Admin vergeben"}
              </motion.button>

              {/* Verify toggle */}
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => handleToggleVerify(user)}
                disabled={actionLoading === `verify-${user.id}`}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs"
                style={{
                  background: user.isVerified
                    ? "rgba(50,205,50,0.12)"
                    : "rgba(255,255,255,0.04)",
                  border: user.isVerified
                    ? "1px solid rgba(50,205,50,0.35)"
                    : "1px solid #2A2A2A",
                  color: user.isVerified ? "#32CD32" : "#A0A0A0",
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                }}
              >
                {actionLoading === `verify-${user.id}` ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : user.isVerified ? (
                  <BadgeCheck size={13} />
                ) : (
                  <BadgeX size={13} />
                )}
                {user.isVerified ? "Verifiziert ✓" : "Verifizieren"}
              </motion.button>
            </div>

            {/* Premium row */}
            <div className="px-3 pb-3">
              {user.isPremium ? (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleRevokePremium(user)}
                  disabled={actionLoading === `premium-${user.id}`}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs"
                  style={{
                    background: "rgba(255,100,0,0.08)",
                    border: "1px solid rgba(255,100,0,0.2)",
                    color: "#FF8040",
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 600,
                  }}
                >
                  {actionLoading === `premium-${user.id}` ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <UserX size={13} />
                  )}
                  💎 Premium entziehen
                </motion.button>
              ) : (
                <div className="flex gap-1.5">
                  {/* Duration selector */}
                  <div className="relative">
                    <button
                      onClick={() =>
                        setOpenDropdown(
                          openDropdown === user.id ? null : user.id,
                        )
                      }
                      className="flex items-center gap-1 px-2.5 py-2.5 rounded-xl text-xs"
                      style={{
                        background: "#252525",
                        border: "1px solid #333",
                        color: "#FFD700",
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 700,
                        minWidth: "52px",
                        height: "38px",
                      }}
                    >
                      {premiumDurations[user.id] || 1}M
                      <ChevronDown size={10} />
                    </button>
                    <AnimatePresence>
                      {openDropdown === user.id && (
                        <motion.div
                          initial={{ opacity: 0, y: 4, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.95 }}
                          className="absolute bottom-full mb-1 left-0 rounded-xl overflow-hidden z-20"
                          style={{
                            background: "#252525",
                            border: "1px solid #333",
                            minWidth: "90px",
                          }}
                        >
                          {([1, 3, 6, 12] as PremiumDuration[]).map((d) => (
                            <button
                              key={d}
                              onClick={() => {
                                setPremiumDurations((prev) => ({
                                  ...prev,
                                  [user.id]: d,
                                }));
                                setOpenDropdown(null);
                              }}
                              className="w-full px-3 py-2 text-xs text-left"
                              style={{
                                color:
                                  (premiumDurations[user.id] || 1) === d
                                    ? "#FFD700"
                                    : "#A0A0A0",
                                background:
                                  (premiumDurations[user.id] || 1) === d
                                    ? "rgba(255,215,0,0.08)"
                                    : "transparent",
                                fontFamily: "Inter, sans-serif",
                                fontWeight:
                                  (premiumDurations[user.id] || 1) === d
                                    ? 700
                                    : 400,
                              }}
                            >
                              {d} Monat{d > 1 ? "e" : ""}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleGrantPremium(user)}
                    disabled={actionLoading === `premium-${user.id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs"
                    style={{
                      background: "rgba(255,215,0,0.1)",
                      border: "1px solid rgba(255,215,0,0.3)",
                      color: "#FFD700",
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 700,
                    }}
                  >
                    {actionLoading === `premium-${user.id}` ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Crown size={13} />
                    )}
                    💎 Premium verschenken
                  </motion.button>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Fehlermeldung wenn loadUsers scheitert */}
      {usersError && !loadingUsers && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-3 p-4 rounded-2xl"
          style={{ background: "rgba(255,60,60,0.08)", border: "1px solid rgba(255,60,60,0.25)" }}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} color="#FF5050" className="flex-shrink-0 mt-0.5" />
            <p className="text-sm leading-relaxed" style={{ color: "#FF8080", fontFamily: "Inter, sans-serif" }}>
              {usersError}
            </p>
          </div>
          <div className="flex gap-2">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={loadUsers}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs"
              style={{ background: "#1A1A1A", border: "1px solid #2A2A2A", color: "#A0A0A0", fontFamily: "Inter, sans-serif", fontWeight: 600 }}
            >
              <RefreshCw size={12} /> Nochmal versuchen
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setTab("dashboard")}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs"
              style={{ background: "rgba(50,205,50,0.1)", border: "1px solid rgba(50,205,50,0.3)", color: "#32CD32", fontFamily: "Inter, sans-serif", fontWeight: 600 }}
            >
              <Settings2 size={12} /> Zum Setup
            </motion.button>
          </div>
        </motion.div>
      )}

      {filteredUsers.length === 0 && !loadingUsers && !usersError && (
        <div className="text-center py-10">
          <p className="text-2xl mb-2">🔍</p>
          <p className="text-sm" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>
            Kein User gefunden
          </p>
        </div>
      )}
    </div>
  );

  // ── POSTS TAB ──────────────────────────────────────────────────────────────
  const renderPosts = () => (
    <div className="flex flex-col gap-3">
      {/* Search */}
      <div
        className="flex items-center gap-2 px-3 py-3 rounded-2xl"
        style={{ background: "#1A1A1A", border: "1px solid #252525" }}
      >
        <Search size={16} color="#606060" />
        <input
          placeholder="Username oder Caption suchen..."
          value={postSearch}
          onChange={(e) => setPostSearch(e.target.value)}
          className="flex-1 bg-transparent outline-none text-sm text-white placeholder-gray-600"
          style={{ fontFamily: "Inter, sans-serif" }}
        />
        {loadingPosts && (
          <Loader2 size={14} color="#60A5FA" className="animate-spin" />
        )}
      </div>

      <p
        className="text-xs"
        style={{
          color: "#606060",
          fontFamily: "Inter, sans-serif",
          fontWeight: 600,
          letterSpacing: "0.05em",
        }}
      >
        {filteredPosts.length} BEITRÄGE
      </p>

      <AnimatePresence mode="popLayout">
        {filteredPosts.map((post) => (
          <motion.div
            key={post.id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, height: 0 }}
            className="rounded-2xl overflow-hidden"
            style={{ background: "#1A1A1A", border: "1px solid #222" }}
          >
            {/* Post header */}
            <div className="flex items-center gap-2.5 p-3 pb-0">
              <img
                src={
                  post.userAvatar ||
                  mockUsers.find((u) => u.id === post.userId)?.avatar ||
                  "https://api.dicebear.com/7.x/avataaars/svg?seed=unknown"
                }
                alt={post.username}
                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                style={{ border: "1.5px solid #2A2A2A" }}
              />
              <div className="flex-1 min-w-0">
                <p
                  className="text-xs text-white"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 700 }}
                >
                  @{post.username || "Unbekannt"}
                </p>
                <p
                  className="text-[10px]"
                  style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}
                >
                  {post.timestamp} · {post.category || "General"}
                </p>
              </div>
              <motion.button
                whileTap={{ scale: 0.93 }}
                onClick={() => handleDeletePost(post)}
                disabled={actionLoading === `post-${post.id}`}
                className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: "rgba(255,50,50,0.08)",
                  border: "1px solid rgba(255,50,50,0.2)",
                }}
              >
                {actionLoading === `post-${post.id}` ? (
                  <Loader2 size={13} color="#FF5050" className="animate-spin" />
                ) : (
                  <Trash2 size={13} color="#FF5050" />
                )}
              </motion.button>
            </div>

            {/* Post image */}
            <div className="mx-3 my-2.5 rounded-xl overflow-hidden" style={{ aspectRatio: "16/9" }}>
              <img
                src={post.image}
                alt={post.caption}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Caption & stats */}
            <div className="px-3 pb-3">
              <p
                className="text-xs leading-relaxed line-clamp-2"
                style={{ color: "#A0A0A0", fontFamily: "Inter, sans-serif" }}
              >
                {post.caption}
              </p>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs" style={{ color: "#606060" }}>
                  ❤️ {post.likes}
                </span>
                <span className="text-xs" style={{ color: "#606060" }}>
                  💬 {post.comments}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {filteredPosts.length === 0 && !loadingPosts && (
        <div className="text-center py-10">
          <p className="text-2xl mb-2">📭</p>
          <p className="text-sm" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>
            Keine Beiträge gefunden
          </p>
        </div>
      )}
    </div>
  );

  // ── TABS ───────────────────────────────────────────────────────────────────
  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={15} /> },
    { id: "users", label: "User", icon: <Users size={15} /> },
    { id: "posts", label: "Posts", icon: <Image size={15} /> },
  ];

  return (
    <div
      className="w-full min-h-full"
      style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}
      onClick={() => openDropdown && setOpenDropdown(null)}
    >
      {/* Toast notifications */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <ToastItem key={t.id} msg={t.msg} color={t.color} />
          ))}
        </AnimatePresence>
      </div>

      {/* Confirm Modal */}
      <AnimatePresence>
        {confirmDialog && (
          <ConfirmModal
            dialog={confirmDialog}
            onClose={() => setConfirmDialog(null)}
          />
        )}
      </AnimatePresence>

      {/* Add User Sheet */}
      <AnimatePresence>
        {showAddUser && (
          <AddUserSheet
            onClose={() => setShowAddUser(false)}
            onCreated={(newUser) => {
              setUsers((prev) => [newUser, ...prev]);
              showToast(`✅ @${newUser.username} wurde erfolgreich erstellt!`, "#32CD32");
            }}
            token={token}
            isDemoMode={isDemoMode}
          />
        )}
      </AnimatePresence>

      {/* Edit Email Modal */}
      <AnimatePresence>
        {editEmailUser && (
          <EditEmailModal
            user={editEmailUser}
            onClose={() => setEditEmailUser(null)}
            onSaved={(userId, newEmail) => {
              setUsers((prev) =>
                prev.map((u) => (u.id === userId ? { ...u, email: newEmail } : u))
              );
              showToast(`📧 E-Mail für @${editEmailUser.username} aktualisiert`, "#32CD32");
              setEditEmailUser(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 pt-6 pb-4"
        style={{ borderBottom: "1px solid #1A1A1A" }}
      >
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full flex items-center justify-center"
          style={{ background: "#1A1A1A", border: "1px solid #252525" }}
        >
          <ArrowLeft size={16} color="#fff" />
        </button>
        <div className="flex-1">
          <h1
            className="text-base text-white"
            style={{ fontWeight: 800, letterSpacing: "-0.02em" }}
          >
            🛡️ Admin Panel
          </h1>
          <p className="text-[11px]" style={{ color: "#606060" }}>
            {isDemoMode ? "Demo-Modus" : "Live-Backend"} ·{" "}
            {authUser?.username || "Admin"}
          </p>
        </div>
        <button
          onClick={() => {
            loadUsers();
            loadPosts();
          }}
          className="w-9 h-9 rounded-full flex items-center justify-center"
          style={{ background: "#1A1A1A", border: "1px solid #252525" }}
        >
          <RefreshCw
            size={15}
            color="#32CD32"
            className={loadingUsers || loadingPosts ? "animate-spin" : ""}
          />
        </button>
      </div>

      {/* Tab bar */}
      <div
        className="flex gap-1 mx-4 my-3 p-1 rounded-2xl"
        style={{ background: "#141414", border: "1px solid #1E1E1E" }}
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs transition-all duration-200"
            style={{
              background: tab === t.id ? "#1A1A1A" : "transparent",
              color: tab === t.id ? "#32CD32" : "#606060",
              fontWeight: tab === t.id ? 700 : 500,
              boxShadow: tab === t.id
                ? "0 0 12px rgba(50,205,50,0.15), inset 0 0 0 1px rgba(50,205,50,0.2)"
                : "none",
            }}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="px-4 pb-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {tab === "dashboard" && renderDashboard()}
            {tab === "users" && renderUsers()}
            {tab === "posts" && renderPosts()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}