"use client";

import { useLayoutEffect, useRef } from "react";
import { markThreadRead } from "@/app/social-actions";
import { scrollChatToBottom } from "./scroll";

// Dans une conversation ouverte : quand un nouveau message arrive, on descend jusqu'à lui
// et on le marque comme lu (puisqu'on est en train de le lire).
export default function ThreadLive({
  friendId,
  lastId,
  lastFromFriend,
}: {
  friendId: string;
  // Dernier message, et non leur nombre : celui-ci ne bouge plus une fois la limite de getThread atteinte.
  lastId: number;
  lastFromFriend: boolean;
}) {
  const seen = useRef(lastId);

  // À l'ouverture, on arrive directement sur les derniers messages.
  useLayoutEffect(() => {
    scrollChatToBottom();
  }, []);

  useLayoutEffect(() => {
    if (lastId === seen.current) return;
    // Un numéro plus petit : le dernier message vient d'être supprimé, rien de nouveau à montrer.
    const isNew = lastId > seen.current;
    seen.current = lastId;
    if (!isNew) return;
    // Sans animation : le clavier qui bouge au même moment l'arrêterait en chemin.
    scrollChatToBottom();
    if (lastFromFriend) markThreadRead(friendId);
  }, [lastId, lastFromFriend, friendId]);

  return null;
}
