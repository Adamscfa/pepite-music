"use client";

import { useEffect, useState } from "react";
import { removePushSubscription, savePushSubscription, testPush } from "@/app/push-actions";
import { type Locale, t } from "@/lib/i18n";
import Icon from "./Icon";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type PushState = "unsupported" | "denied" | "off" | "on" | "busy" | "ios-install";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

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
// Le panneau existe deux fois (menu et profil) : les deux attendent la même réponse.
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

// Enregistre le programme d'arrière-plan (public/sw.js) dès l'ouverture du site :
// c'est ce qui rend Pépite installable et capable de recevoir des notifications.
export function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

// « Installer l'appli » et « Activer les notifications ».
// variant="side" : version compacte de la barre latérale ; "card" : encadré du profil.
export default function AppPanel({
  variant,
  loggedIn,
  showWhenUnavailable = false,
  locale,
}: {
  variant: "side" | "card";
  loggedIn: boolean;
  showWhenUnavailable?: boolean;
  locale: Locale;
}) {
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [push, setPush] = useState<PushState>("unsupported");
  const [test, setTest] = useState("");
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    let active = true;
    // Lecture de l'état de l'appareil au chargement (ne peut pas se faire au rendu serveur).
    /* eslint-disable react-hooks/set-state-in-effect */
    setInstalled(standalone);
    setIos(isIos);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    if (!VAPID || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      // Sur iPhone, les notifications ne marchent qu'une fois l'appli installée.
      setPush(isIos && !standalone ? "ios-install" : "unsupported");
    } else if (Notification.permission === "denied") {
      setPush("denied");
    } else {
      readPush(loggedIn)
        .then((state) => active && setPush(state))
        .catch(() => active && setPush("unsupported"));
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    return () => {
      active = false;
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [loggedIn]);

  async function enablePush() {
    setPush("busy");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPush(permission === "denied" ? "denied" : "off");
        return;
      }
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
      setPush(ok ? "on" : "off");
    } catch {
      setPush("off");
    }
  }

  async function disablePush() {
    setPush("busy");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
    } finally {
      setPush("off");
    }
  }

  async function tryPush() {
    setTesting(true);
    setTest(t(locale, "testNotificationLeave"));
    let problem: string | undefined;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      problem = sub ? (await testPush(sub.endpoint)).problem : "aucun-abonnement";
    } catch {
      problem = "connexion";
    }
    setTest(problem ? t(locale, "testNotificationFailed").replace("{cause}", problem) : t(locale, "testNotificationSent"));
    setTesting(false);
  }

  const canInstall = !installed && (install || ios);
  const pushButton = loggedIn && push !== "unsupported" && (
    <button
      type="button"
      className={variant === "side" ? "side-app-btn" : "btn ghost"}
      disabled={push === "busy" || push === "denied" || push === "ios-install"}
      aria-pressed={push === "on"}
      onClick={push === "on" ? disablePush : enablePush}
      title={
        push === "denied"
          ? t(locale, "notificationsBlockedHelp")
          : push === "ios-install"
            ? t(locale, "installOnIphoneFirst")
            : undefined
      }
    >
      <Icon name="bell" size={18} />
      {push === "on"
        ? t(locale, "notificationsOn")
        : push === "denied"
          ? t(locale, "notificationsBlocked")
          : push === "ios-install"
            ? t(locale, "installForNotifications")
            : push === "busy"
              ? t(locale, "oneMoment")
              : t(locale, "enableNotifications")}
    </button>
  );

  if (!canInstall && !pushButton && !showWhenUnavailable) return null;

  const installButton = canInstall && (
    <button
      type="button"
      className={variant === "side" ? "side-app-btn" : "btn"}
      onClick={async () => {
        if (install) {
          await install.prompt();
          await install.userChoice;
          setInstall(null);
        } else setShowIosHelp(!showIosHelp);
      }}
    >
      <Icon name="download" size={18} /> {t(locale, "installApp")}
    </button>
  );

  const iosHelp = showIosHelp && (
    <p className={variant === "side" ? "side-app-help" : "small"}>
      {t(locale, "iphoneInstallHelp")}
    </p>
  );

  if (variant === "side") {
    return (
      <div className="side-app">
        {installButton}
        {iosHelp}
        {pushButton}
      </div>
    );
  }
  return (
    <section className="box app-card">
      <h2 className="section-title">{t(locale, "appOnPhoneTitle")}</h2>
      <p className="small">{t(locale, "appOnPhoneDescription")}</p>
      {showWhenUnavailable && !canInstall && (
        <p className="small">
          {installed
            ? t(locale, "alreadyInstalled")
            : `${t(locale, "installHelpAndroid")} ${t(locale, "openSafariOnIphone")}`}
        </p>
      )}
      <div className="row" style={{ justifyContent: "flex-start" }}>
        {installButton}
        {pushButton}
        {loggedIn && push === "on" && (
          <button type="button" className="btn ghost" disabled={testing} onClick={tryPush}>
            {t(locale, "testNotification")}
          </button>
        )}
      </div>
      {test && (
        <p className="small" role="status">
          {test}
        </p>
      )}
      {iosHelp}
    </section>
  );
}
