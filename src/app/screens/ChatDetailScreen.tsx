import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router";
import { motion } from "motion/react";
import {
  ArrowLeft, Phone, Video, Send, Smile, Paperclip, Image,
  Wifi, WifiOff,
} from "lucide-react";
import { users } from "../data/mockData";
import { useAuth } from "../lib/AuthContext";
import { supabase } from "../lib/supabase";
import * as api from "../lib/api";
import { toast } from "sonner";

interface Message {
  id: string;
  senderId: string;
  senderName?: string;
  senderAvatar?: string;
  text: string;
  timestamp: string;
  createdAt: number;
}

interface PartnerInfo {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  isOnline?: boolean;
  isVerified?: boolean;
  isPremium?: boolean;
}

export function ChatDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userId, user } = useAuth();

  // Partner-Info: zuerst aus Mock-Daten, sonst vom Backend laden
  const mockPartner = users.find((u) => u.id === id);
  const [partnerInfo, setPartnerInfo] = useState<PartnerInfo | null>(
    mockPartner
      ? {
          id: mockPartner.id,
          username: mockPartner.username,
          displayName: mockPartner.displayName,
          avatar: mockPartner.avatar,
          isOnline: mockPartner.isOnline,
          isVerified: mockPartner.isVerified,
          isPremium: mockPartner.isPremium,
        }
      : null,
  );
  const [partnerLoading, setPartnerLoading] = useState(!mockPartner);

  // Partner vom Backend laden falls nicht in Mock-Daten
  useEffect(() => {
    if (mockPartner || !id) return;
    setPartnerLoading(true);

    // Versuche zuerst aus der Chat-Liste des aktuellen Users
    api.getChats(userId).then((chats: any[]) => {
      const chatEntry = chats?.find((c: any) => c.partnerId === id);
      if (chatEntry) {
        setPartnerInfo({
          id,
          username: chatEntry.partnerName,
          displayName: chatEntry.partnerName,
          avatar: chatEntry.partnerAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`,
          isOnline: false,
        });
        setPartnerLoading(false);
        return;
      }
      // Fallback: User-Profil vom Backend abrufen
      return api.getUser(id);
    }).then((profile: any) => {
      if (profile && profile.id) {
        setPartnerInfo({
          id: profile.id,
          username: profile.username || "Unbekannt",
          displayName: profile.displayName || profile.username || "Unbekannt",
          avatar: profile.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`,
          isOnline: profile.isOnline ?? false,
          isVerified: profile.isVerified ?? false,
          isPremium: profile.isPremium ?? false,
        });
      }
    }).catch((e) => {
      console.error("Partner info load failed:", e);
    }).finally(() => {
      setPartnerLoading(false);
    });
  }, [id, userId, mockPartner]);

  const chatId = api.getChatId(userId, id || "");

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const loadMessages = useCallback(async () => {
    try {
      const msgs = await api.getMessages(chatId);
      if (msgs && msgs.length > 0) {
        setMessages(msgs);
      }
    } catch (e) {
      console.error("Load messages failed:", e);
    }
  }, [chatId]);

  useEffect(() => {
    if (!id) return;
    loadMessages();

    const channelName = `420v-chat-${chatId}`;
    const channel = supabase.channel(channelName, {
      config: { broadcast: { self: false } },
    });

    channel
      .on("broadcast", { event: "new_message" }, ({ payload }) => {
        const msg = payload as Message;
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      })
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED");
      });

    channelRef.current = channel;
    return () => {
      channel.unsubscribe();
      channelRef.current = null;
    };
  }, [chatId, loadMessages, id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || isSending || !partnerInfo) return;
    const text = inputText.trim();
    setInputText("");
    setIsSending(true);

    try {
      const optimisticMsg: Message = {
        id: `opt-${Date.now()}`,
        senderId: userId,
        senderName: user?.displayName || user?.username || "Ich",
        senderAvatar: user?.avatar || "",
        text,
        timestamp: new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }),
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, optimisticMsg]);

      const saved = await api.sendMessage(
        chatId,
        userId,
        text,
        user?.displayName || user?.username || "Ich",
        user?.avatar || "",
      );

      setMessages((prev) => prev.map((m) => (m.id === optimisticMsg.id ? saved : m)));

      if (channelRef.current) {
        await channelRef.current.send({
          type: "broadcast",
          event: "new_message",
          payload: saved,
        });
      }

      // Chat-Liste für beide Seiten aktualisieren
      await api.updateChatList(
        userId,
        partnerInfo.id,
        text,
        partnerInfo.displayName,
        partnerInfo.avatar,
      );
      await api.updateChatList(
        partnerInfo.id,
        userId,
        text,
        user?.displayName || "Unbekannt",
        user?.avatar || "",
      );

      // Notification an den Empfänger senden (damit er die Nachricht sieht)
      await api.pushNotification(partnerInfo.id, {
        type: "message",
        message: `hat dir eine Nachricht gesendet 💬`,
        fromUserId: userId,
        fromUsername: user?.displayName || user?.username || "Unbekannt",
        fromAvatar: user?.avatar || "",
      }).catch(() => {}); // Kein Fehler wenn Notification fehlschlägt
    } catch (e: any) {
      console.error("Send message failed:", e);
      toast.error("Nachricht konnte nicht gesendet werden");
      setMessages((prev) => prev.filter((m) => !m.id.startsWith("opt-")));
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Partner-Info Skeleton falls noch lädt
  const renderHeader = () => {
    if (partnerLoading) {
      return (
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full animate-pulse flex-shrink-0" style={{ background: "#2A2A2A" }} />
          <div className="flex flex-col gap-1.5">
            <div className="w-28 h-3 rounded animate-pulse" style={{ background: "#2A2A2A" }} />
            <div className="w-16 h-2.5 rounded animate-pulse" style={{ background: "#2A2A2A" }} />
          </div>
        </div>
      );
    }

    if (!partnerInfo) {
      return (
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: "#1A1A1A", border: "2px solid #2A2A2A" }}
          >
            <span className="text-lg">👤</span>
          </div>
          <div>
            <span className="text-sm text-white font-semibold">Unbekannter User</span>
            <p className="text-[11px]" style={{ color: "#505050" }}>○ Offline</p>
          </div>
        </div>
      );
    }

    return (
      <div
        className="flex items-center gap-3 flex-1 cursor-pointer min-w-0"
        onClick={() => navigate(`/profile/${partnerInfo.id}`)}
      >
        <div className="relative flex-shrink-0">
          <img
            src={partnerInfo.avatar}
            alt={partnerInfo.username}
            className="w-10 h-10 rounded-full object-cover"
            style={{ border: "2px solid #32CD32" }}
          />
          {partnerInfo.isOnline && (
            <div
              className="absolute bottom-0 right-0 w-3 h-3 rounded-full"
              style={{ background: "#32CD32", border: "2px solid #0F0F0F" }}
            />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <span className="text-sm text-white truncate" style={{ fontWeight: 600 }}>
              {partnerInfo.displayName}
            </span>
            {partnerInfo.isVerified && (
              <span className="text-[10px] px-1 rounded flex-shrink-0" style={{ color: "#32CD32" }}>✓</span>
            )}
            {partnerInfo.isPremium && <span className="text-xs flex-shrink-0">💎</span>}
          </div>
          <div className="flex items-center gap-1.5">
            <p className="text-[11px]" style={{ color: partnerInfo.isOnline ? "#32CD32" : "#606060" }}>
              {partnerInfo.isOnline ? "● Online" : "○ Offline"}
            </p>
            <div className="flex items-center gap-0.5">
              {isConnected
                ? <Wifi size={10} color="#32CD32" />
                : <WifiOff size={10} color="#505050" />}
              <span className="text-[9px]" style={{ color: isConnected ? "#32CD32" : "#505050" }}>
                {isConnected ? "live" : "offline"}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="w-full flex flex-col"
      style={{
        background: "#0D0D0D",
        fontFamily: "Inter, sans-serif",
        height: "100%",
        minHeight: "640px",
      }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 pt-5 pb-4 flex-shrink-0"
        style={{ borderBottom: "1px solid #1E1E1E", background: "#0F0F0F" }}
      >
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ background: "#1A1A1A" }}
        >
          <ArrowLeft size={18} color="#fff" />
        </button>

        {renderHeader()}

        <div className="flex items-center gap-2 flex-shrink-0">
          <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "#1A1A1A" }}>
            <Phone size={16} color="#A0A0A0" />
          </button>
          <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "#1A1A1A" }}>
            <Video size={16} color="#A0A0A0" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3"
        style={{ background: "#0D0D0D" }}
      >
        {/* Date separator */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px" style={{ background: "#1E1E1E" }} />
          <span className="text-[10px]" style={{ color: "#505050" }}>Heute</span>
          <div className="flex-1 h-px" style={{ background: "#1E1E1E" }} />
        </div>

        {messages.length === 0 && !partnerLoading && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-12">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: "rgba(50,205,50,0.08)", border: "1px solid rgba(50,205,50,0.2)" }}
            >
              <span className="text-2xl">💬</span>
            </div>
            <p className="text-sm text-center" style={{ color: "#505050" }}>
              Starte das Gespräch
              {partnerInfo ? ` mit @${partnerInfo.username}` : ""}
            </p>
          </div>
        )}

        {messages.map((message, i) => {
          const isOwn = message.senderId === userId;
          const showAvatar = !isOwn && (i === 0 || messages[i - 1].senderId !== message.senderId);
          const partnerAvatar = partnerInfo?.avatar
            || `https://api.dicebear.com/7.x/avataaars/svg?seed=${message.senderId}`;

          return (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex items-end gap-2 ${isOwn ? "justify-end" : "justify-start"}`}
            >
              {!isOwn && (
                <div className="w-7 flex-shrink-0">
                  {showAvatar && (
                    <img
                      src={message.senderAvatar || partnerAvatar}
                      alt=""
                      className="w-7 h-7 rounded-full object-cover"
                    />
                  )}
                </div>
              )}
              <div className={`flex flex-col ${isOwn ? "items-end" : "items-start"} max-w-[75%]`}>
                <div
                  className="px-4 py-2.5 rounded-2xl text-sm leading-relaxed"
                  style={{
                    background: isOwn ? "linear-gradient(135deg, #32CD32, #28A428)" : "#1E1E1E",
                    color: isOwn ? "#000" : "#fff",
                    fontWeight: isOwn ? 500 : 400,
                    borderBottomRightRadius: isOwn ? "6px" : "16px",
                    borderBottomLeftRadius: isOwn ? "16px" : "6px",
                    boxShadow: isOwn ? "0 0 12px rgba(50,205,50,0.25)" : "none",
                    opacity: message.id.startsWith("opt-") ? 0.7 : 1,
                  }}
                >
                  {message.text}
                </div>
                <span className="text-[10px] mt-1 px-1" style={{ color: "#404040" }}>
                  {message.timestamp}
                  {isOwn && (
                    <span style={{ color: "#32CD32" }}>
                      {message.id.startsWith("opt-") ? " ✓" : " ✓✓"}
                    </span>
                  )}
                </span>
              </div>
            </motion.div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div
        className="flex-shrink-0 px-4 py-3 flex items-center gap-2"
        style={{
          borderTop: "1px solid #1E1E1E",
          background: "#0F0F0F",
          paddingBottom: "max(12px, env(safe-area-inset-bottom))",
        }}
      >
        <button style={{ color: "#505050" }}><Paperclip size={20} /></button>
        <button style={{ color: "#505050" }}><Image size={20} /></button>

        <div className="flex-1 relative">
          <input
            type="text"
            placeholder={partnerInfo ? `@${partnerInfo.username} schreiben...` : "Nachricht..."}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={partnerLoading || !partnerInfo}
            className="w-full px-4 py-3 rounded-2xl outline-none text-white text-sm disabled:opacity-40"
            style={{
              background: "#1A1A1A",
              border: "1px solid #2A2A2A",
              paddingRight: "40px",
            }}
            onFocus={(e) => (e.target.style.border = "1px solid #32CD32")}
            onBlur={(e) => (e.target.style.border = "1px solid #2A2A2A")}
          />
          <button className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "#505050" }}>
            <Smile size={18} />
          </button>
        </div>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleSend}
          disabled={!inputText.trim() || isSending || !partnerInfo}
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200"
          style={{
            background: inputText.trim() && partnerInfo
              ? "linear-gradient(135deg, #32CD32, #28A428)"
              : "#1A1A1A",
            boxShadow: inputText.trim() && partnerInfo
              ? "0 0 16px rgba(50,205,50,0.4)"
              : "none",
          }}
        >
          <Send
            size={16}
            color={inputText.trim() && partnerInfo ? "#000" : "#505050"}
            style={{ transform: "translateX(1px)" }}
          />
        </motion.button>
      </div>
    </div>
  );
}