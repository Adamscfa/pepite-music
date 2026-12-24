"use client";

import { useEffect, useState } from "react";
import { type Locale, t } from "@/lib/i18n";
import Icon from "./Icon";
import { turnedOffByMember, usePush } from "./usePush";

const SHOWN_KEY = "pepite-push-prompt-shown-this-session";
// Pages où l'encadré gênerait : conversation ouverte, premier pas, Studio, et Paramètres qui a déjà l'option.
const QUIET = /^\/(messages\/|bienvenue|studio|reglages|connexion)/;

// Invite les membres à activer les notifications, une fois par visite, comme pour l'installation.
export default function PushPrompt({ locale }: { locale: Locale }) {
  const { push, enablePush } = usePush(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (push !== "off" || visible || turnedOffByMember()) return;
    let timer: number;
    const show = () => {
      try {
        if (sessionStorage.getItem(SHOWN_KEY)) return;
      } catch {
        return;
      }
      // Un seul encadré à la fois : on attend que celui de l'installation soit fermé.
      if (QUIET.test(location.pathname) || document.querySelector(".browser-install-prompt")) {
        timer = window.setTimeout(show, 5000);
        return;
      }
      sessionStorage.setItem(SHOWN_KEY, "1");
      setVisible(true);
    };
    timer = window.setTimeout(show, 5000);
    return () => window.clearTimeout(timer);
  }, [push, visible]);

  if (!visible || push === "on") return null;

  return (
    <aside className="browser-install-prompt" aria-label={t(locale, "pushPromptTitle")}>
      <button
        type="button"
        className="browser-install-close"
        aria-label={t(locale, "dismissInstallPrompt")}
        onClick={() => setVisible(false)}
      >
        <Icon name="close" size={18} />
      </button>
      <div className="browser-install-copy">
        <b>{t(locale, "pushPromptTitle")}</b>
        <p>{t(locale, push === "denied" ? "notificationsBlockedHelp" : "pushPromptDescription")}</p>
      </div>
      {push !== "denied" && (
        <button type="button" className="btn browser-install-button" disabled={push === "busy"} onClick={enablePush}>
          <Icon name="bell" size={18} />
          {t(locale, push === "busy" ? "oneMoment" : "enablePushShort")}
        </button>
      )}
    </aside>
  );
}
