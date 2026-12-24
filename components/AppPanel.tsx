"use client";

import { useEffect, useState } from "react";
import { APK_URL, canDownloadApk } from "@/lib/android-app";
import { type Locale, t } from "@/lib/i18n";
import Icon from "./Icon";
import { usePush } from "./usePush";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Enregistre le programme d'arrière-plan (public/sw.js) dès l'ouverture du site :
// c'est ce qui rend Pépite installable et capable de recevoir des notifications.
export function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

// « Installer l'appli » (ou « Télécharger l'appli » sur Android) et « Activer les notifications ».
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
  const [android, setAndroid] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const { push, enablePush, disablePush } = usePush(loggedIn);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    // Lecture de l'état de l'appareil au chargement (ne peut pas se faire au rendu serveur).
    /* eslint-disable react-hooks/set-state-in-effect */
    setInstalled(standalone);
    setIos(isIos);
    setAndroid(canDownloadApk());

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    /* eslint-enable react-hooks/set-state-in-effect */
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const canInstall = android || (!installed && (install || ios));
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

  const installButton = android ? (
    <a
      className={variant === "side" ? "side-app-btn" : "btn"}
      href={APK_URL}
      download
      onClick={() => setShowHelp(true)}
    >
      <Icon name="download" size={18} /> {t(locale, "downloadApp")}
    </a>
  ) : canInstall && (
    <button
      type="button"
      className={variant === "side" ? "side-app-btn" : "btn"}
      onClick={async () => {
        if (install) {
          await install.prompt();
          await install.userChoice;
          setInstall(null);
        } else setShowHelp(!showHelp);
      }}
    >
      <Icon name="download" size={18} /> {t(locale, "installApp")}
    </button>
  );

  const help = showHelp && (
    <p className={`install-steps ${variant === "side" ? "side-app-help" : "small"}`}>
      {t(locale, android ? "downloadAppHelp" : "iphoneInstallHelp")}
    </p>
  );

  if (variant === "side") {
    return (
      <div className="side-app">
        {installButton}
        {help}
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
      </div>
      {help}
    </section>
  );
}
