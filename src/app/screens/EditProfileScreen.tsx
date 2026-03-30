import { useState, useEffect, useRef } from "react";
import React from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft, Camera, User, FileText, Lock, Circle,
  ChevronRight, Check, AlertCircle, LogOut, Loader2,
  ImagePlus, X,
} from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import * as api from "../lib/api";
import { toast } from "sonner";

// ── Image compression via Canvas ──────────────────────────────────────────────

function compressImage(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.78,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;

        // Scale down keeping aspect ratio
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ── Image Pick Modal (URL or File) ───────────────────────────────────────────

function ImagePickModal({
  title,
  onFile,
  onClose,
}: {
  title: string;
  onFile: (file: File) => void;
  onClose: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.82)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full rounded-t-3xl pb-10"
        style={{ background: "#111", maxWidth: 480 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="w-10 h-1 rounded-full mx-auto mt-3 mb-1" style={{ background: "#333" }} />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-4" style={{ borderBottom: "1px solid #1E1E1E" }}>
          <h3 className="text-white font-bold text-base" style={{ fontFamily: "Inter, sans-serif" }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: "#1A1A1A" }}
          >
            <X size={15} color="#A0A0A0" />
          </button>
        </div>

        <div className="px-5 pt-5 flex flex-col gap-3">
          {/* File from device */}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) { onFile(f); onClose(); }
            }}
          />
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center gap-4 px-5 py-4 rounded-2xl"
            style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: "rgba(50,205,50,0.12)", border: "1px solid rgba(50,205,50,0.25)" }}>
              <ImagePlus size={18} color="#32CD32" />
            </div>
            <div className="text-left">
              <p className="text-sm text-white font-semibold" style={{ fontFamily: "Inter, sans-serif" }}>
                Foto vom Gerät wählen
              </p>
              <p className="text-xs mt-0.5" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>
                JPG, PNG, WEBP – wird automatisch optimiert
              </p>
            </div>
          </motion.button>

          <p className="text-center text-xs py-1" style={{ color: "#404040", fontFamily: "Inter, sans-serif" }}>
            Maximale Dateigröße: 10 MB
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export function EditProfileScreen() {
  const navigate = useNavigate();
  const { userId, user, session, signOut, refreshUser, isDemoMode } = useAuth();

  const [username, setUsername]       = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio]                 = useState("");
  const [onlineStatus, setOnlineStatus] = useState<"online" | "offline" | "away">("online");
  const [zodiac, setZodiac]           = useState("");
  const [bundesland, setBundesland]   = useState("");

  // Image state
  const [avatarSrc, setAvatarSrc]     = useState("");
  const [coverSrc, setCoverSrc]       = useState("");
  const [avatarFile, setAvatarFile]   = useState<string | null>(null); // base64 after compress
  const [coverFile, setCoverFile]     = useState<string | null>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [coverLoading, setCoverLoading]   = useState(false);

  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [profileLoading, setProfileLoading] = useState(!user);

  // Modal state
  const [showAvatarPick, setShowAvatarPick] = useState(false);
  const [showCoverPick, setShowCoverPick]   = useState(false);

  // Init form from user
  useEffect(() => {
    if (user) {
      setUsername((user as any).username || "");
      setDisplayName((user as any).displayName || (user as any).username || "");
      setBio((user as any).bio || "");
      setZodiac((user as any).zodiac || "");
      setBundesland((user as any).bundesland || "");
      setAvatarSrc(
        (user as any).avatar ||
        `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`,
      );
      setCoverSrc(
        (user as any).coverImage ||
        "https://images.unsplash.com/photo-1540575861501-7cf05a4b125a?w=800&q=80",
      );
      setProfileLoading(false);
    } else if (userId) {
      setProfileLoading(true);
      api.getUser(userId)
        .then((profile: any) => {
          setUsername(profile.username || "");
          setDisplayName(profile.displayName || profile.username || "");
          setBio(profile.bio || "");
          setZodiac(profile.zodiac || "");
          setBundesland(profile.bundesland || "");
          setAvatarSrc(profile.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`);
          setCoverSrc(profile.coverImage || "https://images.unsplash.com/photo-1540575861501-7cf05a4b125a?w=800&q=80");
        })
        .catch(() => {})
        .finally(() => setProfileLoading(false));
    }
  }, [user, userId]);

  // Handle avatar file selection
  const handleAvatarFile = async (file: File) => {
    setAvatarLoading(true);
    try {
      const b64 = await compressImage(file, 300, 300, 0.82);
      setAvatarSrc(b64);
      setAvatarFile(b64);
      toast.success("Profilbild bereit – tippe Speichern ✅");
    } catch {
      toast.error("Bild konnte nicht geladen werden");
    } finally {
      setAvatarLoading(false);
    }
  };

  // Handle cover file selection
  const handleCoverFile = async (file: File) => {
    setCoverLoading(true);
    try {
      const b64 = await compressImage(file, 900, 400, 0.80);
      setCoverSrc(b64);
      setCoverFile(b64);
      toast.success("Titelbild bereit – tippe Speichern ✅");
    } catch {
      toast.error("Bild konnte nicht geladen werden");
    } finally {
      setCoverLoading(false);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaveError("");
    setSaving(true);

    try {
      const updates: Record<string, any> = {
        username: username.trim(),
        displayName: displayName.trim(),
        bio: bio.trim(),
        isOnline: onlineStatus === "online",
        zodiac,
        bundesland,
      };
      if (avatarFile) updates.avatar = avatarFile;
      if (coverFile)  updates.coverImage = coverFile;

      if (isDemoMode) {
        await new Promise((r) => setTimeout(r, 800));
      } else {
        await api.updateUser(userId, updates);
        await refreshUser();
      }

      setSaved(true);
      toast.success("Profil gespeichert ✅");
      setTimeout(() => {
        setSaved(false);
        navigate(-1);
      }, 1000);
    } catch (e: any) {
      console.error("Profile save failed:", e);
      setSaveError(e.message || "Speichern fehlgeschlagen.");
      toast.error(e.message || "Speichern fehlgeschlagen");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    toast.success("Erfolgreich ausgeloggt 👋");
    navigate("/login");
  };

  if (profileLoading) {
    return (
      <div className="w-full min-h-full flex items-center justify-center" style={{ background: "#0D0D0D" }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} color="#32CD32" className="animate-spin" />
          <p className="text-sm" style={{ color: "#606060", fontFamily: "Inter, sans-serif" }}>
            Profil wird geladen...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-full" style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}>

      {/* ── Modals ── */}
      <AnimatePresence>
        {showAvatarPick && (
          <ImagePickModal
            title="Profilbild ändern"
            onFile={handleAvatarFile}
            onClose={() => setShowAvatarPick(false)}
          />
        )}
        {showCoverPick && (
          <ImagePickModal
            title="Titelbild ändern"
            onFile={handleCoverFile}
            onClose={() => setShowCoverPick(false)}
          />
        )}
        {showLogoutConfirm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-6"
            style={{ background: "rgba(0,0,0,0.8)" }}
            onClick={() => setShowLogoutConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 300 }}
              className="w-full max-w-sm rounded-3xl p-6"
              style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{ background: "rgba(50,205,50,0.1)" }}>
                <LogOut size={22} color="#32CD32" />
              </div>
              <h3 className="text-center text-lg text-white mb-2" style={{ fontWeight: 700 }}>
                Ausloggen?
              </h3>
              <p className="text-center text-sm mb-6 leading-relaxed" style={{ color: "#A0A0A0" }}>
                Du wirst aus deinem Account ausgeloggt. Deine Daten bleiben gespeichert.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-3 rounded-2xl text-sm"
                  style={{ background: "#252525", border: "1px solid #333", color: "#A0A0A0", fontWeight: 600 }}
                >
                  Abbrechen
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 py-3 rounded-2xl text-sm"
                  style={{
                    background: "linear-gradient(135deg, #32CD32, #28A428)",
                    color: "#000", fontWeight: 700,
                    boxShadow: "0 0 16px rgba(50,205,50,0.3)",
                  }}
                >
                  Ausloggen
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Header ── */}
      <div className="flex items-center justify-between px-4 pt-6 pb-4"
        style={{ borderBottom: "1px solid #1E1E1E" }}>
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full flex items-center justify-center"
          style={{ background: "#1A1A1A" }}
        >
          <ArrowLeft size={18} color="#fff" />
        </button>
        <h1 className="text-base text-white" style={{ fontWeight: 700 }}>Profil bearbeiten</h1>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 rounded-xl text-sm flex items-center gap-1.5"
          style={{
            background: saved ? "#1A4A1A" : "linear-gradient(135deg, #32CD32, #28A428)",
            color: saved ? "#32CD32" : "#000",
            fontWeight: 700,
            boxShadow: saved ? "none" : "0 0 12px rgba(50,205,50,0.35)",
            transition: "all 0.3s",
            opacity: saving ? 0.8 : 1,
          }}
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={16} /> : "Speichern"}
        </motion.button>
      </div>

      {/* ── Cover + Avatar ── */}
      <div className="relative">
        {/* Cover */}
        <div className="relative h-36 overflow-hidden">
          <img
            src={coverSrc}
            alt=""
            className="w-full h-full object-cover"
            style={{ filter: coverLoading ? "brightness(0.4)" : undefined }}
          />
          <div className="absolute inset-0 bg-black/45" />

          {/* Cover loading spinner */}
          {coverLoading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 size={28} color="#fff" className="animate-spin" />
            </div>
          )}

          {/* Cover change button */}
          {!coverLoading && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowCoverPick(true)}
              className="absolute inset-0 flex flex-col items-center justify-center gap-1.5"
              style={{ color: "#fff" }}
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-full"
                style={{ background: "rgba(0,0,0,0.55)", border: "1.5px solid rgba(255,255,255,0.25)" }}>
                <Camera size={18} color="#fff" />
              </div>
              <span className="text-xs font-semibold"
                style={{ textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
                Titelbild ändern
              </span>
              {coverFile && (
                <span className="text-[10px] px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(50,205,50,0.35)", color: "#32CD32" }}>
                  Neu • noch nicht gespeichert
                </span>
              )}
            </motion.button>
          )}
        </div>

        {/* Avatar */}
        <div className="absolute -bottom-10 left-4">
          <div className="relative">
            <img
              src={avatarSrc}
              alt=""
              className="w-20 h-20 rounded-full object-cover"
              style={{ border: "3px solid #0D0D0D", filter: avatarLoading ? "brightness(0.4)" : undefined }}
            />
            {avatarLoading ? (
              <div className="absolute inset-0 rounded-full flex items-center justify-center"
                style={{ background: "rgba(0,0,0,0.6)" }}>
                <Loader2 size={18} color="#fff" className="animate-spin" />
              </div>
            ) : (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowAvatarPick(true)}
                className="absolute inset-0 rounded-full flex flex-col items-center justify-center gap-0.5"
                style={{ background: "rgba(0,0,0,0.52)" }}
              >
                <Camera size={17} color="#fff" />
                <span className="text-[9px] font-bold text-white leading-none">Ändern</span>
              </motion.button>
            )}

            {/* Green dot if new avatar pending */}
            {avatarFile && !avatarLoading && (
              <div
                className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center"
                style={{ background: "#32CD32", border: "2px solid #0D0D0D" }}
              >
                <Check size={9} color="#000" strokeWidth={3} />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="h-14" />

      {/* ── Pending images hint ── */}
      <AnimatePresence>
        {(avatarFile || coverFile) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-4 mb-3 flex items-center gap-2.5 px-4 py-3 rounded-2xl overflow-hidden"
            style={{ background: "rgba(50,205,50,0.08)", border: "1px solid rgba(50,205,50,0.25)" }}
          >
            <Check size={14} color="#32CD32" />
            <p className="text-xs" style={{ color: "#32CD32" }}>
              {[avatarFile && "Profilbild", coverFile && "Titelbild"].filter(Boolean).join(" & ")} ausgewählt – tippe „Speichern"
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Save Error ── */}
      <AnimatePresence>
        {saveError && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-4 mb-2 flex items-center gap-2.5 px-4 py-3 rounded-2xl overflow-hidden"
            style={{ background: "rgba(255,60,60,0.1)", border: "1px solid rgba(255,60,60,0.3)" }}
          >
            <AlertCircle size={14} color="#FF5050" />
            <p className="text-xs" style={{ color: "#FF8080" }}>{saveError}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Demo hint ── */}
      {isDemoMode && (
        <div className="mx-4 mb-3 flex items-center gap-2 px-4 py-2.5 rounded-2xl"
          style={{ background: "rgba(255,215,0,0.08)", border: "1px solid rgba(255,215,0,0.2)" }}>
          <AlertCircle size={13} color="#FFD700" />
          <p className="text-xs" style={{ color: "#FFD700" }}>
            Demo-Modus – Änderungen werden nicht gespeichert
          </p>
        </div>
      )}

      {/* ── Form ── */}
      <div className="px-4 pt-1 flex flex-col gap-5">

        <EditField
          label="Anzeigename"
          icon={<User size={16} color="#A0A0A0" />}
          value={displayName}
          onChange={setDisplayName}
          placeholder="Dein Anzeigename"
        />

        <EditField
          label="Username"
          icon={<span style={{ color: "#606060", fontSize: "14px" }}>@</span>}
          value={username}
          onChange={setUsername}
          placeholder="dein_username"
          hint={
            <div className="flex items-center gap-1 mt-1.5">
              <AlertCircle size={12} color="#A0A0A0" />
              <span className="text-xs" style={{ color: "#A0A0A0" }}>
                Nur Buchstaben, Zahlen und _ erlaubt
              </span>
            </div>
          }
        />

        {/* Bio */}
        <div>
          <label className="block text-sm mb-2" style={{ color: "#A0A0A0" }}>Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={150}
            rows={3}
            placeholder="Erzähl der Community etwas über dich 🌿"
            className="w-full px-4 py-3 rounded-2xl outline-none text-white text-sm resize-none"
            style={{ background: "#1A1A1A", border: "1px solid #2A2A2A", color: "#fff" }}
            onFocus={(e) => {
              e.target.style.border = "1px solid #32CD32";
              e.target.style.boxShadow = "0 0 12px rgba(50,205,50,0.15)";
            }}
            onBlur={(e) => {
              e.target.style.border = "1px solid #2A2A2A";
              e.target.style.boxShadow = "none";
            }}
          />
          <p className="text-right text-xs mt-1" style={{ color: "#505050" }}>
            {bio.length}/150
          </p>
        </div>

        {/* Passwort */}
        <div>
          <label className="block text-sm mb-2" style={{ color: "#A0A0A0" }}>Passwort</label>
          <button
            className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl"
            style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
          >
            <Lock size={16} color="#A0A0A0" />
            <span className="flex-1 text-left text-sm" style={{ color: "#fff" }}>Passwort ändern</span>
            <ChevronRight size={16} color="#505050" />
          </button>
        </div>

        {/* Online Status */}
        <div>
          <label className="block text-sm mb-2" style={{ color: "#A0A0A0" }}>Online Status</label>
          <div className="flex gap-2">
            {(["online", "away", "offline"] as const).map((status) => {
              const colors = { online: "#32CD32", away: "#FFD700", offline: "#606060" };
              const labels = { online: "Online", away: "Abwesend", offline: "Offline" };
              return (
                <button
                  key={status}
                  onClick={() => setOnlineStatus(status)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-xs transition-all duration-200"
                  style={{
                    background: onlineStatus === status
                      ? `rgba(${status === "online" ? "50,205,50" : status === "away" ? "255,215,0" : "96,96,96"},0.15)`
                      : "#1A1A1A",
                    border: onlineStatus === status
                      ? `1px solid ${colors[status]}`
                      : "1px solid #2A2A2A",
                    color: onlineStatus === status ? colors[status] : "#606060",
                    fontWeight: onlineStatus === status ? 600 : 400,
                  }}
                >
                  <Circle
                    size={10}
                    fill={onlineStatus === status ? colors[status] : "#606060"}
                    color={onlineStatus === status ? colors[status] : "#606060"}
                  />
                  {labels[status]}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Über mich: Sternzeichen + Bundesland ── */}
        <div className="p-4 rounded-2xl" style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}>
          <p className="text-xs mb-4" style={{ color: "#606060", fontWeight: 600, letterSpacing: "0.05em" }}>
            ÜBER MICH
          </p>
          <div className="flex flex-col gap-4">

            {/* Sternzeichen */}
            <div>
              <label className="block text-sm mb-2" style={{ color: "#A0A0A0" }}>Sternzeichen</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: "♈ Widder",      value: "♈ Widder" },
                  { label: "♉ Stier",       value: "♉ Stier" },
                  { label: "♊ Zwillinge",   value: "♊ Zwillinge" },
                  { label: "♋ Krebs",       value: "♋ Krebs" },
                  { label: "♌ Löwe",        value: "♌ Löwe" },
                  { label: "♍ Jungfrau",    value: "♍ Jungfrau" },
                  { label: "♎ Waage",       value: "♎ Waage" },
                  { label: "♏ Skorpion",    value: "♏ Skorpion" },
                  { label: "♐ Schütze",     value: "♐ Schütze" },
                  { label: "♑ Steinbock",   value: "♑ Steinbock" },
                  { label: "♒ Wassermann",  value: "♒ Wassermann" },
                  { label: "♓ Fische",      value: "♓ Fische" },
                ].map((z) => (
                  <motion.button
                    key={z.value}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => setZodiac(zodiac === z.value ? "" : z.value)}
                    className="flex flex-col items-center justify-center py-2.5 px-1 rounded-xl text-[10px] leading-tight gap-0.5 transition-all duration-150"
                    style={{
                      background: zodiac === z.value ? "rgba(167,139,250,0.15)" : "#252525",
                      border: zodiac === z.value ? "1px solid rgba(167,139,250,0.5)" : "1px solid #2E2E2E",
                      color: zodiac === z.value ? "#C4B5FD" : "#707070",
                      fontWeight: zodiac === z.value ? 700 : 400,
                    }}
                  >
                    <span style={{ fontSize: "16px" }}>{z.label.split(" ")[0]}</span>
                    <span>{z.label.split(" ").slice(1).join(" ")}</span>
                  </motion.button>
                ))}
              </div>
              {zodiac && (
                <p className="text-xs mt-2 text-center" style={{ color: "#C4B5FD" }}>
                  Ausgewählt: {zodiac} – tippe nochmal zum Entfernen
                </p>
              )}
            </div>

            {/* Bundesland */}
            <div>
              <label className="block text-sm mb-2" style={{ color: "#A0A0A0" }}>Bundesland</label>
              <div className="relative">
                <select
                  value={bundesland}
                  onChange={(e) => setBundesland(e.target.value)}
                  className="w-full px-4 py-3.5 rounded-2xl text-sm outline-none appearance-none cursor-pointer"
                  style={{
                    background: "#252525",
                    border: bundesland ? "1px solid rgba(50,205,50,0.4)" : "1px solid #2E2E2E",
                    color: bundesland ? "#86EFAC" : "#606060",
                    fontFamily: "Inter, sans-serif",
                  }}
                >
                  <option value="">📍 Kein Bundesland ausgewählt</option>
                  {[
                    "Baden-Württemberg", "Bayern", "Berlin", "Brandenburg",
                    "Bremen", "Hamburg", "Hessen", "Mecklenburg-Vorpommern",
                    "Niedersachsen", "Nordrhein-Westfalen", "Rheinland-Pfalz",
                    "Saarland", "Sachsen", "Sachsen-Anhalt",
                    "Schleswig-Holstein", "Thüringen",
                  ].map((bl) => (
                    <option key={bl} value={bl} style={{ background: "#1A1A1A", color: "#fff" }}>
                      {bl}
                    </option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <ChevronRight size={14} color="#505050" style={{ transform: "rotate(90deg)" }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Account Info */}
        <div className="p-4 rounded-2xl" style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}>
          <p className="text-xs mb-3" style={{ color: "#606060", fontWeight: 600, letterSpacing: "0.05em" }}>
            ACCOUNT INFO
          </p>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: "#606060" }}>User-ID</span>
              <span className="text-xs font-mono" style={{ color: "#404040" }}>
                {userId ? `${userId.substring(0, 8)}…` : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: "#606060" }}>Modus</span>
              <span className="text-xs" style={{ color: isDemoMode ? "#FFD700" : "#32CD32" }}>
                {isDemoMode ? "Demo" : "Live ✓"}
              </span>
            </div>
          </div>
        </div>

        {/* Account-Aktionen */}
        <div className="p-4 rounded-2xl mt-1" style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}>
          <p className="text-sm mb-3" style={{ color: "#A0A0A0", fontWeight: 600 }}>Account-Aktionen</p>
          <div className="flex flex-col gap-2">
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm"
              style={{
                background: "rgba(50,205,50,0.08)",
                border: "1px solid rgba(50,205,50,0.25)",
                color: "#32CD32",
                fontWeight: 700,
              }}
            >
              <LogOut size={16} />
              Ausloggen
            </motion.button>
            <button
              className="w-full py-3 rounded-xl text-sm"
              style={{
                background: "rgba(255,40,40,0.06)",
                border: "1px solid rgba(255,40,40,0.18)",
                color: "#FF4040",
                fontWeight: 600,
              }}
            >
              Account löschen
            </button>
          </div>
        </div>
      </div>

      <div className="h-10" />
    </div>
  );
}

// ── Edit Field Component ───────────────────────────────────────────────────────

function EditField({
  label, icon, value, onChange, type = "text", hint, placeholder,
}: {
  label: string;
  icon?: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  hint?: React.ReactNode;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-sm mb-2" style={{ color: "#A0A0A0" }}>{label}</label>
      <div className="relative">
        {icon && <div className="absolute left-4 top-1/2 -translate-y-1/2">{icon}</div>}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full py-4 rounded-2xl outline-none text-white text-sm"
          style={{
            background: "#1A1A1A",
            border: "1px solid #2A2A2A",
            paddingLeft: icon ? "40px" : "16px",
            paddingRight: "16px",
          }}
          onFocus={(e) => {
            e.target.style.border = "1px solid #32CD32";
            e.target.style.boxShadow = "0 0 12px rgba(50,205,50,0.15)";
          }}
          onBlur={(e) => {
            e.target.style.border = "1px solid #2A2A2A";
            e.target.style.boxShadow = "none";
          }}
        />
      </div>
      {hint}
    </div>
  );
}