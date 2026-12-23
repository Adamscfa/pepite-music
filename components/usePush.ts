"use client";

import { useEffect, useState } from "react";
import { removePushSubscription, savePushSubscription, testPush } from "@/app/push-actions";

export type PushState = "unsupported" | "denied" | "off" | "on" | "busy" | "ios-install";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const CHANGED = "pepite-notifs-change";
const REFUSED = "pepite-notifs-coupees";

// Le membre a coupé lui-même les notifications : on ne le relance pas.
export function turnedOffByMember() {
  try {
    return localStorage.getItem(REFUSED) === "1";
  } catch {
    return false;
  }
}

// La clé publique arrive en base64url, le navigateur la veut en octets.
function keyBytes(base64: string) {
  const raw = atob(base64.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

// Un abonnement fait avec une ancienne clé ne reçoit plus rien.
function sameKey(sub: PushSubscription) {
  const used = sub.options.applicationServerKey;
  if (!used) return true;
  const bytes = new Uint8Array(used);
  const wanted = keyBytes(VAPID);
  return bytes.length === wanted.length && bytes.every((byte, i) => byte === wanted[i]);
}

// Le téléphone garde son abonnement même quand on change de compte, ou si l'enregistrement a échoué.
// Une fois par visite, on le rattache donc au compte connecté.
const SYNCED = "pepite-notifs-compte";
// Le réglage existe à plusieurs endroits (menu, profil, Paramètres) : tous attendent la même réponse.
let syncing: Promise<boolean> | null = null;
async function readPush(loggedIn: boolean): Promise<PushState> {
  if (!loggedIn) sessionStorage.removeItem(SYNCED);
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (!sub || !sameKey(sub)) return "off";
  if (!loggedIn || sessionStorage.getItem(SYNCED) === sub.endpoint) return "on";
  syncing ??= savePushSubscription(sub.toJSON())
    .then(({ ok }) => {
      if (ok) sessionStorage.setItem(SYNCED, sub.endpoint);
      return ok;
    })
    .catch(() => false)
    .finally(() => {
      syncing = null;
    });
  return (await syncing) ? "on" : "off";
}

// État des notifications de cet appareil, le même partout sur la page.
export function usePush(loggedIn: boolean) {
  const [push, setPush] = useState<PushState>("unsupported");

  useEffect(() => {
    let active = true;
    const read = () => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (!VAPID || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        // Sur iPhone, les notifications ne marchent qu'une fois l'appli installée.
        setPush(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone ? "ios-install" : "unsupported");
      } else if (Notification.permission === "denied") {
        setPush("denied");
      } else {
        readPush(loggedIn)
          .then((state) => active && setPush(state))
          .catch(() => active && setPush("unsupported"));
      }
    };
    read();
    window.addEventListener(CHANGED, read);
    return () => {
      active = false;
      window.removeEventListener(CHANGED, read);
    };
  }, [loggedIn]);

  async function enablePush(): Promise<PushState> {
    const finish = (state: PushState) => {
      setPush(state);
      window.dispatchEvent(new Event(CHANGED));
      return state;
    };
    setPush("busy");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return finish(permission === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.ready;
      let current = await reg.pushManager.getSubscription();
      if (current && !sameKey(current)) {
        await current.unsubscribe();
        current = null;
      }
      const sub =
        current ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) }));
      const { ok } = await savePushSubscription(sub.toJSON());
      if (ok) {
        sessionStorage.setItem(SYNCED, sub.endpoint);
        localStorage.removeItem(REFUSED);
      }
      return finish(ok ? "on" : "off");
    } catch {
      return finish("off");
    }
  }

  async function disablePush() {
    setPush("busy");
    try {
      localStorage.setItem(REFUSED, "1");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      sessionStorage.removeItem(SYNCED);
    } finally {
      setPush("off");
      window.dispatchEvent(new Event(CHANGED));
    }
  }

  // Envoie une vraie notification à cet appareil ; renvoie la cause si elle n'est pas partie.
  async function tryPush(): Promise<string | undefined> {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      return sub ? (await testPush(sub.endpoint)).problem : "aucun-abonnement";
    } catch {
      return "connexion";
    }
  }

  return { push, enablePush, disablePush, tryPush };
}
