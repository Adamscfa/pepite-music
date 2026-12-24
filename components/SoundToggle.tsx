"use client";

import { useSyncExternalStore } from "react";
import { type Locale, t } from "@/lib/i18n";
import { onSoundsChange, playSound, setSoundsOn, soundsOn, unlockSounds } from "@/lib/sounds";
import Icon from "./Icon";

// Active ou coupe les sons sur cet appareil. En les activant, on en entend un tout de suite.
export default function SoundToggle({ locale }: { locale: Locale }) {
  const on = useSyncExternalStore(onSoundsChange, soundsOn, () => true);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className="theme-switch"
      onClick={async () => {
        setSoundsOn(!on);
        if (on) return;
        await unlockSounds();
        playSound();
      }}
    >
      <Icon name={on ? "volume" : "volumeOff"} size={18} />
      <span>{t(locale, on ? "soundsOn" : "soundsOff")}</span>
      <i className="switch" data-on={on ? "" : undefined} />
    </button>
  );
}
