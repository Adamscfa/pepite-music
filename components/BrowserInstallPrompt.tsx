"use client";

import { useEffect, useState } from "react";
import { APK_URL, canDownloadApk } from "@/lib/android-app";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import Icon from "./Icon";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type Platform = "android" | "ios" | "other";

const SHOWN_KEY = "pepite-install-prompt-shown-this-session";
const LEGACY_SHOWN_KEY = "pepite-install-prompt-shown";
const LEGACY_DISMISSED_KEY = "pepite-install-prompt-dismissed-until";
const LEGACY_COOKIE = "pepite_install_prompt_shown";

function hasSeenPrompt() {
  let seenThisSession = false;
  try {
    seenThisSession = sessionStorage.getItem(SHOWN_KEY) === "1";
  } catch {
    // The prompt still works when browser storage is disabled.
  }
  try {
    localStorage.removeItem(LEGACY_SHOWN_KEY);
    localStorage.removeItem(LEGACY_DISMISSED_KEY);
  } catch {
    // Ignore unavailable legacy storage; it no longer controls the prompt.
  }
  try {
    document.cookie = `${LEGACY_COOKIE}=; max-age=0; path=/; SameSite=Lax`;
  } catch {
    // Ignore unavailable cookies; the prompt uses session storage.
  }
  return seenThisSession;
}

function markPromptSeen() {
  try {
    sessionStorage.setItem(SHOWN_KEY, "1");
  } catch {
    // The in-memory component state still prevents repeat prompts on this page.
  }
}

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
    setPlatform(ios ? "ios" : canDownloadApk() ? "android" : "other");
    /* eslint-enable react-hooks/set-state-in-effect */

    if (hasSeenPrompt()) return;

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallEvent);
    };
    let timer: number;
    const show = () => {
      // Un seul encadré à la fois : on attend que celui des notifications soit fermé.
      if (document.querySelector(".browser-install-prompt")) {
        timer = window.setTimeout(show, 5000);
        return;
      }
      const installed =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      markPromptSeen();
      if (!installed) setVisible(true);
    };
    timer = window.setTimeout(show, 12000);
    const onInstalled = () => {
      markPromptSeen();
      window.clearTimeout(timer);
      setVisible(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    setVisible(false);
    markPromptSeen();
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

  const android = platform === "android";
  const helpKey = android ? "downloadAppHelp" : platform === "ios" ? "iphoneInstallHelp" : "installHelpDesktop";

  return (
    <aside className={android ? "browser-install-prompt download" : "browser-install-prompt"} aria-label={t(locale, "installPromptTitle")}>
      <button
        type="button"
        className="browser-install-close"
        aria-label={t(locale, "dismissInstallPrompt")}
        onClick={dismiss}
      >
        <Icon name="close" size={18} />
      </button>
      <div className="browser-install-copy">
        <b>{t(locale, "installPromptTitle")}</b>
        <p>{t(locale, "installPromptDescription")}</p>
        {showHelp && <p className="browser-install-help">{t(locale, helpKey)}</p>}
      </div>
      {android ? (
        <a className="btn browser-install-button" href={APK_URL} download onClick={() => setShowHelp(true)}>
          <Icon name="download" size={18} />
          {t(locale, "downloadApp")}
        </a>
      ) : (
      <button
        type="button"
        className="btn browser-install-button"
        aria-expanded={showHelp}
        onClick={installApp}
      >
        <Icon name="download" size={18} />
        {t(locale, "installApp")}
      </button>
      )}
    </aside>
  );
}
