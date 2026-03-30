import { useEffect, useState, useCallback, useRef } from "react";
import { socialStore } from "./socialStore";
import * as api from "./api";
import { useAuth } from "./AuthContext";

/**
 * useSocial – Follow-Status + Follower-Zähler für ein Profil.
 *
 * Prinzip:
 *  - Der Server ist die einzige Source of Truth für den Follower-Zähler.
 *  - Beim Klick auf "Folgen" wird die Zahl LOKAL sofort um ±1 angepasst
 *    (optimistisches UI), dann vom Server bestätigt/korrigiert.
 *  - KEIN localStorage-Delta, der auf den Serverwert aufaddiert wird
 *    (das war der Doppelzähl-Bug).
 *  - Follow-Status kommt aus socialStore (localStorage-Cache + Server-Sync).
 */
export function useSocial(targetUserId: string, baseFollowers: number) {
  const { userId: currentUserId, user } = useAuth();

  // Follow-Status aus lokalem Cache (sofort sichtbar, wird vom Server korrigiert)
  const [isFollowing, setIsFollowing] = useState(() =>
    socialStore.isFollowing(targetUserId),
  );

  // Follower-Zahl: startet mit baseFollowers, wird durch Server ersetzt
  const [followerCount, setFollowerCount] = useState(baseFollowers);

  // Ref: verhindert Race-Condition wenn Server langsam antwortet
  const latestServerCount = useRef<number | null>(null);

  // Store abonnieren → Follow-Status reaktiv halten
  useEffect(() => {
    setIsFollowing(socialStore.isFollowing(targetUserId));
    const unsub = socialStore.subscribe(() => {
      setIsFollowing(socialStore.isFollowing(targetUserId));
    });
    return unsub;
  }, [targetUserId]);

  // Beim Mount: echte Follower-Zahl + Follow-Status direkt vom Server laden
  useEffect(() => {
    if (!targetUserId) return;

    // Echte Zahl laden – KEIN Delta addieren, Server ist Source of Truth
    api
      .getFollowerCount(targetUserId)
      .then(({ count }) => {
        latestServerCount.current = count;
        setFollowerCount(count);
      })
      .catch(() => {
        // Fallback: baseFollowers bleibt
      });

    // Follow-Status mit Server abgleichen
    if (currentUserId && currentUserId !== targetUserId) {
      socialStore.syncFromServer(targetUserId, currentUserId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetUserId, currentUserId]);

  const toggleFollow = useCallback(async () => {
    if (!currentUserId || !user) return;

    const willFollow = !isFollowing;

    // 1. Sofort lokal anzeigen (optimistisch)
    setIsFollowing(willFollow);
    setFollowerCount((prev) => (willFollow ? prev + 1 : Math.max(0, prev - 1)));

    // 2. Server-Call (speichert Follow + sendet Notification)
    await socialStore.toggleFollow(
      targetUserId,
      currentUserId,
      user.displayName || user.username || "Unbekannt",
      user.avatar || "",
    );

    // 3. Server-Zahl nachladen → überschreibt optimistischen Wert mit echtem Stand
    api
      .getFollowerCount(targetUserId)
      .then(({ count }) => {
        latestServerCount.current = count;
        setFollowerCount(count);
      })
      .catch(() => {
        // optimistischer Wert bleibt als Fallback
      });
  }, [targetUserId, currentUserId, user, isFollowing]);

  return { isFollowing, followerCount, toggleFollow };
}
