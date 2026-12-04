"use client";

import { useState } from "react";
import { t, type Locale } from "@/lib/i18n";
import PlayIcon from "./PlayIcon";
import { usePlayer } from "./Player";

type PreviewTrack = { id: number; title: string; artist: string; cover: string; preview: string };

export default function ReviewPreviewButton({
  type,
  id,
  locale,
  title,
}: {
  type: "track" | "album";
  id: number;
  locale: Locale;
  title: string;
}) {
  const player = usePlayer();
  const [track, setTrack] = useState<PreviewTrack | null>(null);
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const playing = Boolean(track && player.playing && player.current?.id === track.id);

  async function togglePreview() {
    if (track) {
      player.toggle(track);
      return;
    }

    setLoading(true);
    setUnavailable(false);
    try {
      const response = await fetch(`/api/preview?type=${type}&id=${id}`);
      if (!response.ok) throw new Error(`Preview request failed: ${response.status}`);
      const result = (await response.json()) as { track: PreviewTrack };
      setTrack(result.track);
      player.toggle(result.track);
    } catch (error) {
      console.error("Chargement de l’extrait impossible :", error);
      setUnavailable(true);
    } finally {
      setLoading(false);
    }
  }

  const label = unavailable
    ? t(locale, "previewUnavailable")
    : loading
      ? t(locale, "loadingPreview")
      : `${t(locale, playing ? "pausePreview" : "listenPreview")} ${t(locale, "previewOf")} ${title}`;

  return (
    <button
      type="button"
      className="review-preview"
      aria-label={label}
      aria-busy={loading}
      aria-pressed={playing}
      disabled={loading}
      onClick={togglePreview}
      title={label}
    >
      <PlayIcon playing={playing} size={20} />
      <span>{label}</span>
    </button>
  );
}
