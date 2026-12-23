"use client";

import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Author, Notification } from "@/lib/data";
import { describe } from "@/lib/notification-text";
import { playSound, soundsOn, soundsReady, unlockSounds } from "@/lib/sounds";
import { getBrowserClient } from "@/lib/supabase/browser";
import NewsBanner, { type Banner } from "./NewsBanner";

type News = "message" | "notification";
// Ligne reçue en direct de la base.
type Row = Record<string, string | number | null>;

// Page cachée et notifications du téléphone activées : l'appareil sonne déjà de son côté.
async function phoneRings() {
  if (document.visibilityState === "visible" || !("serviceWorker" in navigator)) return false;
  const registration = await navigator.serviceWorker.getRegistration();
  return Boolean(await registration?.pushManager?.getSubscription());
}

// Un seul son à la fois, même avec plusieurs onglets ou plusieurs nouveautés d'un coup.
async function ring() {
  if (!soundsOn() || !soundsReady()) return;
  if (!navigator.locks) return playSound();
  await navigator.locks.request("pepite-son", { ifAvailable: true }, async (lock) => {
    if (!lock) return;
    playSound();
    await new Promise((done) => setTimeout(done, 1200));
  });
}

// Vrai si la nouveauté vient d'une conversation coupée ou d'un membre bloqué.
async function silenced(supabase: SupabaseClient, news: News, from: string) {
  const { data } =
    news === "message"
      ? await supabase.from("conversation_settings").select("friend_id").eq("friend_id", from).eq("muted", true)
      : await supabase.from("blocks").select("blocked_id").eq("blocked_id", from);
  return Boolean(data?.length);
}

// Ce que le bandeau affiche : qui, quoi, et la page à ouvrir.
async function readBanner(supabase: SupabaseClient, news: News, row: Row): Promise<Banner | null> {
  if (news === "message") {
    const { data } = await supabase
      .from("profiles")
      .select("username, display_name, avatar_url, is_demo")
      .eq("id", row.sender_id)
      .maybeSingle<Author>();
    if (!data) return null;
    const text = row.album_title ? `💿 t'a recommandé ${row.album_title}` : String(row.body ?? "").slice(0, 140);
    return { id: `message-${row.id}`, from: data, text, href: `/messages/${data.username}` };
  }
  const { data } = await supabase
    .from("notifications")
    .select(
      "*, actor:profiles!notifications_actor_id_fkey!inner(username, display_name, avatar_url, is_demo), review:reviews(album_title, track_title)",
    )
    .eq("id", row.id)
    .maybeSingle<Notification>();
  if (!data) return null;
  const { text, href } = describe(data);
  return { id: `notification-${data.id}`, from: data.actor, text, href };
}

// Écoute en direct les messages et notifications reçus par le membre connecté,
// et remet la page à jour quand il en arrive un (pastilles du menu, conversation ouverte).
// Il faut avoir exécuté supabase/07-temps-reel.sql. Sinon, la page se met quand même
// à jour quand on revient dessus (changement d'onglet ou d'appli).
export default function LiveUpdates({ userId }: { userId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const path = useRef(pathname);
  const [banner, setBanner] = useState<Banner | null>(null);
  const closeBanner = useCallback(() => setBanner(null), []);
  useEffect(() => {
    path.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let pending: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    let channel: RealtimeChannel | null = null;
    const supabase = getBrowserClient();

    // Plusieurs nouveautés d'un coup = une seule mise à jour.
    const refresh = () => {
      clearTimeout(pending);
      pending = setTimeout(() => router.refresh(), 250);
    };

    // Son, et bandeau si Pépite est à l'écran.
    const announce = async (news: News, row: Row) => {
      if (!supabase || (await phoneRings())) return;
      if (await silenced(supabase, news, String(news === "message" ? row.sender_id : row.actor_id))) return;
      ring().catch(() => {});
      if (document.visibilityState !== "visible") return;
      const next = await readBanner(supabase, news, row);
      // Conversation déjà ouverte : le message s'y affiche, pas besoin de bandeau.
      if (next && !cancelled && !(news === "message" && path.current === next.href)) setBanner(next);
    };
    // Le son doit être autorisé par un geste, et parfois de nouveau après une pause de l'appli.
    const onGesture = () => {
      if (soundsOn() && !soundsReady()) unlockSounds();
    };
    const gestures = ["click", "touchend", "keydown"] as const;
    gestures.forEach((name) => document.addEventListener(name, onGesture, { passive: true }));

    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    if (supabase) {
      supabase.auth.getSession().then(async ({ data }) => {
        if (cancelled || !data.session) return;
        // Le temps réel utilise la session du membre : les règles de sécurité s'appliquent.
        await supabase.realtime.setAuth(data.session.access_token);
        if (cancelled) return;
        channel = supabase
          .channel(`live-${userId}`)
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "messages", filter: `recipient_id=eq.${userId}` },
            (change) => {
              refresh();
              announce("message", change.new).catch(() => {});
            },
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
            (change) => {
              refresh();
              // Un message crée aussi une notification : il est déjà annoncé.
              if (!["message", "recommend"].includes(change.new.kind)) announce("notification", change.new).catch(() => {});
            },
          )
          // Mes messages lus par l'autre personne : les coches passent au bleu (seulement sur les messages).
          .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "messages", filter: `sender_id=eq.${userId}` },
            () => {
              if (path.current.startsWith("/messages")) refresh();
            },
          )
          // Un message effacé par son auteur disparaît aussi ici.
          .on(
            "postgres_changes",
            { event: "DELETE", schema: "public", table: "messages", filter: `recipient_id=eq.${userId}` },
            refresh,
          )
          .subscribe();
      });
    }

    return () => {
      cancelled = true;
      clearTimeout(pending);
      document.removeEventListener("visibilitychange", onVisible);
      gestures.forEach((name) => document.removeEventListener(name, onGesture));
      if (supabase && channel) supabase.removeChannel(channel);
    };
  }, [router, userId]);

  return banner && <NewsBanner banner={banner} onClose={closeBanner} />;
}
