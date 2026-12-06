"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import Icon from "./Icon";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type Platform = "android" | "ios" | "other";

const DISMISSED_KEY = "pepite-install-prompt-dismissed-until";
const DISMISS_DAYS = 30;

export default function BrowserInstallPrompt({ locale }: { locale: Locale }) {
  const [platform, setPlatform] = useState<Platform>("other");
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;

    const userAgent = navigator.userAgent;
    const ios =
      /iphone|ipad|ipod/i.test(userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    /* eslint-disable react-hooks/set-state-in-effect */
    setPlatform(ios ? "ios" : /android/i.test(userAgent) ? "android" : "other");
    /* eslint-enable react-hooks/set-state-in-effect */

    try {
      if (Number(localStorage.getItem(DISMISSED_KEY)) > Date.now()) return;
    } catch {
      // The prompt still works when browser storage is disabled.
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallEvent);
    };
    const onInstalled = () => setVisible(false);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const timer = window.setTimeout(() => setVisible(true), 12000);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000));
    } catch {
      // Dismiss for this page view even when browser storage is disabled.
    }
  }

  async function installApp() {
    if (!install) {
      setShowHelp((current) => !current);
      return;
    }
    await install.prompt();
    const choice = await install.userChoice;
    setInstall(null);
    if (choice.outcome === "accepted") dismiss();
    else setVisible(false);
  }

  if (!visible) return null;

  const helpKey =
    platform === "ios"
      ? "iphoneInstallHelp"
      : platform === "android"
        ? "installHelpAndroid"
        : "installHelpDesktop";

  return (
    <aside className="browser-install-prompt" aria-label={t(locale, "installPromptTitle")}>
      <button
        type="button"
        className="browser-install-close"
        aria-label={t(locale, "dismissInstallPrompt")}
        onClick={dismiss}
      >
        ×
      </button>
      <div className="browser-install-copy">
        <b>{t(locale, "installPromptTitle")}</b>
        <p>{t(locale, "installPromptDescription")}</p>
        {showHelp && <p className="browser-install-help">{t(locale, helpKey)}</p>}
      </div>
      <button
        type="button"
        className="btn browser-install-button"
        aria-expanded={showHelp}
        onClick={installApp}
      >
        <Icon name="download" size={18} />
        {t(locale, "installApp")}
      </button>
    </aside>
  );
}
