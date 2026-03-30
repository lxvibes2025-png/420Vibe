import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft, Image, Video, Camera, X, Hash, Globe, Lock,
  Check, AlertCircle, Loader2, Film,
} from "lucide-react";
import { useAuth } from "../lib/AuthContext";
import { saveLocalPost, type LocalPost } from "../data/mockData";
import * as api from "../lib/api";
import { GuestLockOverlay } from "../components/GuestLockOverlay";

const categories = [
  "🌿 Nature", "🎵 Music", "🎨 Art", "📸 Photography",
  "🌊 Lifestyle", "🔥 Trending", "💚 Green Vibes", "🎮 Gaming",
];

// ─── Canvas-Komprimierung für Bilder ─────────────────────────────────────────
async function compressImageToBase64(file: File, maxSize = 720, quality = 0.65): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const canvas = document.createElement("canvas");
      let { width, height } = img;
      const scale = Math.min(1, maxSize / Math.max(width, height));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas not supported"));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = reject;
    img.src = objectUrl;
  });
}

// ─── Video-Thumbnail via Canvas ───────────────────────────────────────────────
async function extractVideoThumbnail(file: File, quality = 0.65): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);
    video.preload = "metadata";
    video.muted = true;
    video.onloadeddata = () => {
      video.currentTime = Math.min(1, video.duration / 4);
    };
    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        const maxSize = 800;
        const scale = Math.min(1, maxSize / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) { URL.revokeObjectURL(objectUrl); return reject(new Error("Canvas failed")); }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(objectUrl);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } catch (e) {
        URL.revokeObjectURL(objectUrl);
        reject(e);
      }
    };
    video.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("Video load error")); };
    video.src = objectUrl;
  });
}

// ─── UploadScreen ─────────────────────────────────────────────────────────────

export function UploadScreen() {
  const { isDemoMode } = useAuth();

  if (isDemoMode) {
    return (
      <GuestLockOverlay
        fullPage
        icon="📸"
        title="Posten ist nur für Mitglieder"
        subtitle="Erstelle einen kostenlosen Account und teile deine ersten Momente mit der Community."
      />
    );
  }

  return <UploadScreenContent />;
}

function UploadScreenContent() {
  const navigate = useNavigate();
  const { userId } = useAuth();

  const [caption, setCaption] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [privacy, setPrivacy] = useState<"public" | "friends" | "private">("public");

  // Media state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);       // blob URL für Vorschau
  const [mediaBase64, setMediaBase64] = useState<string | null>(null);     // komprimiertes Base64
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [videoThumbnail, setVideoThumbnail] = useState<string | null>(null);

  // UI state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [posted, setPosted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileInputVideoRef = useRef<HTMLInputElement>(null);

  // ── Datei auswählen ──────────────────────────────────────────────────────
  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage) {
      setError("Bitte ein Bild oder Video auswählen.");
      return;
    }

    // Vorschau sofort anzeigen
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setMediaType(isVideo ? "video" : "image");
    setUploading(true);
    setUploadProgress(10);

    try {
      if (isImage) {
        // Größen-Check: max 20 MB
        if (file.size > 20 * 1024 * 1024) {
          setError("Bild zu groß (max. 20 MB).");
          setPreviewUrl(null);
          setUploading(false);
          return;
        }
        setUploadProgress(30);
        const base64 = await compressImageToBase64(file, 720, 0.65);
        setUploadProgress(90);
        setMediaBase64(base64);
        setVideoThumbnail(null);
      } else {
        // Video: max 200 MB
        if (file.size > 200 * 1024 * 1024) {
          setError("Video zu groß (max. 200 MB).");
          setPreviewUrl(null);
          setUploading(false);
          return;
        }
        setUploadProgress(20);
        const thumb = await extractVideoThumbnail(file, 0.8);
        setUploadProgress(80);
        setVideoThumbnail(thumb);
        // Für Videos speichern wir das Thumbnail als Beitragsbild
        // (Blob-URLs überleben keinen Page-Reload)
        setMediaBase64(thumb);
      }
      setUploadProgress(100);
    } catch (err) {
      console.error("Medienverarbeitung fehlgeschlagen:", err);
      setError("Medienverarbeitung fehlgeschlagen. Bitte eine andere Datei wählen.");
      setPreviewUrl(null);
      setMediaBase64(null);
    } finally {
      setUploading(false);
    }
    // Input zurücksetzen (damit dieselbe Datei nochmal wählbar ist)
    e.target.value = "";
  }, []);

  const clearMedia = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setMediaBase64(null);
    setVideoThumbnail(null);
    setError(null);
    setUploadProgress(0);
  };

  // ── Post veröffentlichen ─────────────────────────────────────────────────
  const canPost = (caption.trim().length > 0 || mediaBase64) && !uploading;

  const handlePost = async () => {
    if (!canPost || !userId) return;
    setError(null);

    const imageForPost = mediaBase64 ?? "https://images.unsplash.com/photo-1650970594928-034a01eed606?w=800&q=80";

    const newPost: LocalPost = {
      id: `local_${userId}_${Date.now()}`,
      userId,
      image: imageForPost,
      caption: caption.trim(),
      likes: 0,
      comments: 0,
      isLiked: false,
      timestamp: new Date().toISOString(),
      category: selectedCategory?.replace(/^[^\w]*/, "").trim() || undefined,
      isLocal: true,
      mediaType,
      videoThumbnail: videoThumbnail ?? undefined,
    };

    try {
      // 1. Lokal speichern (sofortiges UI-Feedback)
      saveLocalPost(userId, newPost);

      // 2. Auf dem Server speichern (damit andere User den Post sehen)
      api.createPost({
        userId,
        image: imageForPost,
        caption: newPost.caption,
        category: newPost.category || null,
        mediaType,
      }).catch((e) => {
        console.error("Server-Upload fehlgeschlagen (Post bleibt lokal):", e);
      });

      setPosted(true);
      setTimeout(() => {
        navigate("/profile/" + userId);
      }, 1800);
    } catch (e) {
      console.error("Post speichern fehlgeschlagen:", e);
      setError("Post konnte nicht gespeichert werden. Bitte lösche alte Posts oder wähle ein kleineres Bild.");
    }
  };

  return (
    <div className="w-full min-h-full" style={{ background: "#0D0D0D", fontFamily: "Inter, sans-serif" }}>
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 pt-6 pb-4"
        style={{ borderBottom: "1px solid #1E1E1E" }}
      >
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full flex items-center justify-center"
          style={{ background: "#1A1A1A" }}
        >
          <ArrowLeft size={18} color="#fff" />
        </button>
        <h1 className="text-base text-white" style={{ fontWeight: 700 }}>
          Neuer Post 🌿
        </h1>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handlePost}
          disabled={!canPost}
          className="px-5 py-2.5 rounded-xl text-sm transition-all duration-200 flex items-center gap-2"
          style={{
            background: canPost ? "linear-gradient(135deg, #32CD32, #28A428)" : "#1A1A1A",
            color: canPost ? "#000" : "#505050",
            fontWeight: 700,
            boxShadow: canPost ? "0 0 16px rgba(50,205,50,0.4)" : "none",
          }}
        >
          {uploading ? <Loader2 size={14} className="animate-spin" /> : null}
          Posten
        </motion.button>
      </div>

      {/* Erfolgs-Overlay */}
      <AnimatePresence>
        {posted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center z-50"
            style={{ background: "rgba(0,0,0,0.85)" }}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", damping: 20, stiffness: 260 }}
              className="flex flex-col items-center gap-4 p-8 rounded-3xl"
              style={{ background: "#1A1A1A", border: "2px solid #32CD32", boxShadow: "0 0 40px rgba(50,205,50,0.3)" }}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: "spring", damping: 18 }}
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(50,205,50,0.15)", border: "2px solid #32CD32" }}
              >
                <Check size={32} color="#32CD32" />
              </motion.div>
              <p className="text-white text-lg" style={{ fontWeight: 700 }}>
                Post veröffentlicht! 🌿
              </p>
              <p className="text-sm" style={{ color: "#606060" }}>
                Jetzt in deinem Profil sichtbar
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-4 pt-5 pb-8 flex flex-col gap-5">

        {/* ── Fehler-Banner ── */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-3 p-4 rounded-2xl"
              style={{ background: "rgba(255,50,50,0.08)", border: "1px solid rgba(255,50,50,0.25)" }}
            >
              <AlertCircle size={16} color="#FF5050" className="flex-shrink-0" />
              <p className="text-sm" style={{ color: "#FF8080" }}>{error}</p>
              <button onClick={() => setError(null)} className="ml-auto">
                <X size={14} color="#505050" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Medien-Picker ── */}
        <div>
          {previewUrl ? (
            <div className="relative rounded-2xl overflow-hidden" style={{ minHeight: "200px" }}>
              {/* Fortschrittsbalken während Verarbeitung */}
              {uploading && (
                <div className="absolute top-0 left-0 right-0 z-10 h-1" style={{ background: "#1A1A1A" }}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: "linear-gradient(90deg, #32CD32, #28A428)", width: `${uploadProgress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              )}

              {mediaType === "video" ? (
                <div className="relative">
                  <video
                    src={previewUrl}
                    className="w-full rounded-2xl"
                    style={{ maxHeight: "300px", objectFit: "cover" }}
                    controls
                    playsInline
                    muted
                  />
                  {/* Video-Badge */}
                  <div
                    className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                    style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
                  >
                    <Film size={12} color="#FFD700" />
                    <span className="text-xs" style={{ color: "#FFD700", fontWeight: 600 }}>Video</span>
                  </div>
                  {videoThumbnail && !uploading && (
                    <div className="mt-2 flex items-center gap-2 px-1">
                      <Check size={12} color="#32CD32" />
                      <span className="text-xs" style={{ color: "#32CD32" }}>Thumbnail erstellt ✓</span>
                    </div>
                  )}
                </div>
              ) : (
                <img
                  src={previewUrl}
                  alt="Vorschau"
                  className="w-full rounded-2xl"
                  style={{ maxHeight: "320px", objectFit: "cover" }}
                />
              )}

              {/* Verarbeitungs-Spinner */}
              {uploading && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl"
                  style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
                >
                  <Loader2 size={28} color="#32CD32" className="animate-spin" />
                  <p className="text-sm" style={{ color: "#A0A0A0" }}>
                    {mediaType === "video" ? "Thumbnail wird erstellt…" : "Bild wird komprimiert…"}
                  </p>
                </div>
              )}

              {/* Entfernen-Button */}
              {!uploading && (
                <button
                  onClick={clearMedia}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
                >
                  <X size={16} color="#fff" />
                </button>
              )}
            </div>
          ) : (
            <div
              className="flex flex-col items-center justify-center h-52 rounded-2xl cursor-pointer transition-all duration-200 active:scale-98"
              style={{ background: "#1A1A1A", border: "2px dashed #2A2A2A" }}
              onClick={() => fileInputRef.current?.click()}
            >
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mb-3"
                style={{ background: "rgba(50,205,50,0.08)" }}
              >
                <Image size={28} color="#32CD32" />
              </div>
              <p className="text-white text-sm" style={{ fontWeight: 600 }}>
                Medien auswählen
              </p>
              <p className="text-xs mt-1" style={{ color: "#505050" }}>
                Foto (max. 20 MB) · Video (max. 200 MB)
              </p>
            </div>
          )}

          {/* Hidden file inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleFileSelect}
          />
          <input
            ref={fileInputVideoRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleFileSelect}
          />
        </div>

        {/* ── Schnellauswahl-Buttons ── */}
        <div className="flex gap-3">
          {[
            { icon: <Image size={18} />, label: "Foto", color: "#32CD32", action: () => fileInputRef.current?.click() },
            { icon: <Video size={18} />, label: "Video", color: "#FFD700", action: () => fileInputVideoRef.current?.click() },
            { icon: <Camera size={18} />, label: "Kamera", color: "#A0A0A0", action: () => fileInputRef.current?.click() },
          ].map((item) => (
            <button
              key={item.label}
              onClick={item.action}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm transition-all duration-200"
              style={{
                background: "#1A1A1A",
                border: "1px solid #2A2A2A",
                color: item.color,
              }}
            >
              <span style={{ color: item.color }}>{item.icon}</span>
              <span style={{ fontWeight: 500 }}>{item.label}</span>
            </button>
          ))}
        </div>

        {/* ── Caption ── */}
        <div>
          <label className="block text-sm mb-2" style={{ color: "#A0A0A0" }}>
            Caption
          </label>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Schreibe etwas... #420Vibes 🌿"
            maxLength={300}
            rows={4}
            className="w-full px-4 py-3 rounded-2xl outline-none text-white text-sm resize-none"
            style={{
              background: "#1A1A1A",
              border: "1px solid #2A2A2A",
              color: "#fff",
              fontFamily: "Inter, sans-serif",
            }}
            onFocus={(e) => {
              e.target.style.border = "1px solid #32CD32";
              e.target.style.boxShadow = "0 0 12px rgba(50,205,50,0.12)";
            }}
            onBlur={(e) => {
              e.target.style.border = "1px solid #2A2A2A";
              e.target.style.boxShadow = "none";
            }}
          />
          <div className="flex justify-between mt-1.5">
            <button className="flex items-center gap-1 text-xs" style={{ color: "#505050" }}>
              <Hash size={13} /> Hashtag
            </button>
            <span className="text-xs" style={{ color: caption.length > 270 ? "#FFD700" : "#505050" }}>
              {caption.length}/300
            </span>
          </div>
        </div>

        {/* ── Kategorie ── */}
        <div>
          <label className="block text-sm mb-2" style={{ color: "#A0A0A0" }}>
            Kategorie (optional)
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
                className="px-3 py-2 rounded-full text-xs transition-all duration-200"
                style={{
                  background: selectedCategory === cat ? "rgba(50,205,50,0.15)" : "#1A1A1A",
                  border: selectedCategory === cat ? "1px solid #32CD32" : "1px solid #2A2A2A",
                  color: selectedCategory === cat ? "#32CD32" : "#808080",
                  fontWeight: selectedCategory === cat ? 600 : 400,
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* ── Sichtbarkeit ── */}
        <div>
          <label className="block text-sm mb-2" style={{ color: "#A0A0A0" }}>
            Sichtbarkeit
          </label>
          <div className="flex gap-2">
            {(
              [
                { key: "public", icon: <Globe size={14} />, label: "Öffentlich" },
                { key: "friends", icon: <span className="text-xs">👥</span>, label: "Freunde" },
                { key: "private", icon: <Lock size={14} />, label: "Privat" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                onClick={() => setPrivacy(opt.key)}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs transition-all duration-200"
                style={{
                  background: privacy === opt.key ? "rgba(50,205,50,0.1)" : "#1A1A1A",
                  border: privacy === opt.key ? "1px solid #32CD32" : "1px solid #2A2A2A",
                  color: privacy === opt.key ? "#32CD32" : "#606060",
                  fontWeight: privacy === opt.key ? 600 : 400,
                }}
              >
                {opt.icon}
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Hinweis bei Video ── */}
        {mediaType === "video" && mediaBase64 && (
          <div
            className="flex items-start gap-3 p-3 rounded-2xl"
            style={{ background: "rgba(255,215,0,0.06)", border: "1px solid rgba(255,215,0,0.15)" }}
          >
            <Film size={15} color="#FFD700" className="flex-shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed" style={{ color: "#A08020" }}>
              Das Video-Thumbnail wird als Beitragsbild angezeigt. Das originale Video bleibt in deiner Galerie.
            </p>
          </div>
        )}

        {/* ── Posten-Button ── */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handlePost}
          disabled={!canPost}
          className="w-full py-4 rounded-2xl text-sm mt-2 transition-all duration-200 flex items-center justify-center gap-2"
          style={{
            background: canPost ? "linear-gradient(135deg, #32CD32, #28A428)" : "#1A1A1A",
            color: canPost ? "#000" : "#404040",
            fontWeight: 700,
            boxShadow: canPost ? "0 0 24px rgba(50,205,50,0.4)" : "none",
          }}
        >
          {uploading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Wird verarbeitet…
            </>
          ) : (
            "🌿 Jetzt posten"
          )}
        </motion.button>

      </div>
    </div>
  );
}