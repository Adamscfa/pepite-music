"use client";

import { useState } from "react";
import { type Locale, t } from "@/lib/i18n";
import Icon from "./Icon";
import { usePush } from "./usePush";

// Paramètres : activer ou couper les notifications sur cet appareil, et en essayer une.
export default function PushSettings({ locale }: { locale: Locale }) {
  const { push, enablePush, disablePush, tryPush } = usePush(true);
  const [result, setResult] = useState("");
  const [testing, setTesting] = useState(false);

  if (push === "unsupported") return <p className="small">{t(locale, "notificationsUnsupported")}</p>;
  if (push === "ios-install") return <p className="small">{t(locale, "installOnIphoneFirst")}</p>;
  if (push === "denied") return <p className="small">{t(locale, "notificationsBlockedHelp")}</p>;

  const on = push === "on";
  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        className="theme-switch"
        disabled={push === "busy"}
        onClick={() => {
          setResult("");
          if (on) disablePush();
          else enablePush();
        }}
      >
        <Icon name={on ? "bell" : "bellOff"} size={18} />
        <span>{t(locale, push === "busy" ? "oneMoment" : on ? "notificationsOn" : "notificationsOff")}</span>
        <i className="switch" data-on={on ? "" : undefined} />
      </button>
      {on && (
        <div>
          <button
            type="button"
            className="btn ghost"
            disabled={testing}
            onClick={async () => {
              setTesting(true);
              setResult(t(locale, "testNotificationLeave"));
              const problem = await tryPush();
              setResult(
                problem ? t(locale, "testNotificationFailed").replace("{cause}", problem) : t(locale, "testNotificationSent"),
              );
              setTesting(false);
            }}
          >
            {t(locale, "testNotification")}
          </button>
        </div>
      )}
      {result && (
        <p className="small" role="status">
          {result}
        </p>
      )}
    </>
  );
}
