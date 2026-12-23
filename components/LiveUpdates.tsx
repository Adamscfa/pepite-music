"use client";

import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { playSound, soundsOn, soundsReady, unlockSounds } from "@/lib/sounds";
import { getBrowserClient } from "@/lib/supabase/browser";

type News = "message" | "notification";

// Page cachée et notifications du téléphone activées : l'appareil sonne déjà de son côté.
async function phoneRings() {
  if (document.visibilityState === "visible" || !("serviceWorker" in navigator)) return false;
  const registration = await navigator.serviceWorker.getRegistration();
  return Boolean(await registration?.pushManager?.getSubscription());
}

// Un son pour une nouveauté, sauf si elle vient d'une conversation coupée ou d'un membre bloqué.
async function ring(supabase: SupabaseClient, news: News, from: string) {
  if (!soundsOn() || !soundsReady() || (await phoneRings())) return;
  const play = async () => {
    const { data } =
      news === "message"
        ? await supabase.from("conversation_settings").select("friend_id").eq("friend_id", from).eq("muted", true)
        : await supabase.from("blocks").select("blocked_id").eq("blocked_id", from);
    if (data?.length) return false;
    playSound();
    return true;
  };
  if (!navigator.locks) {
    await play();
    return;
  }
  // Un seul son à la fois, même avec plusieurs onglets ou plusieurs nouveautés d'un coup.
  await navigator.locks.request("pepite-son", { ifAvailable: true }, async (lock) => {
    if (lock && (await play())) await new Promise((done) => setTimeout(done, 1200));
  });
}

// Écoute en direct les messages et notifications reçus par le membre connecté,
// et remet la page à jour quand il en arrive un (pastilles du menu, conversation ouverte).
// Il faut avoir exécuté supabase/07-temps-reel.sql. Sinon, la page se met quand même
// à jour quand on revient dessus (changement d'onglet ou d'appli).
export default function LiveUpdates({ userId }: { userId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const path = useRef(pathname);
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

    const sound = (news: News, from: string) => {
      if (supabase) ring(supabase, news, from).catch(() => {});
    };
    // Le son doit être autorisé par un geste, et parfois de nouveau après une pause de l'appli.
    const onGesture = () => {
      if (soundsOn() && !soundsReady()) unlockSounds();
    };
    const gestures = ["click", "touchend", "keydown"] as const;
    gestures.forEach((name) => document.addEventListener(name, onGesture, { passive: true }));

    // Sur ordinateur, la notification du système reste muette si cette page joue le son de Pépite
    // à sa place (voir public/sw.js). Sons coupés dans Paramètres : silence aussi.
    const onWorker = (event: MessageEvent) => {
      if (event.data !== "pepite-son" || !event.ports[0]) return;
      const quiet = !soundsOn();
      const ready = soundsReady();
      if (!quiet && ready) playSound();
      event.ports[0].postMessage(quiet || ready);
    };
    navigator.serviceWorker?.addEventListener("message", onWorker);
    navigator.serviceWorker?.startMessages();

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
              sound("message", change.new.sender_id);
            },
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
            (change) => {
              refresh();
              // Un message crée aussi une notification : il a déjà son propre son.
              if (!["message", "recommend"].includes(change.new.kind)) sound("notification", change.new.actor_id);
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
      navigator.serviceWorker?.removeEventListener("message", onWorker);
      gestures.forEach((name) => document.removeEventListener(name, onGesture));
      if (supabase && channel) supabase.removeChannel(channel);
    };
  }, [router, userId]);

  return null;
}
