"use client";

import Link from "next/link";
import { useState } from "react";
import { usePlayer } from "@/components/Player";
import { formatDuration } from "@/lib/format";
import type { Track } from "@/lib/deezer";
import PlayIcon from "@/components/PlayIcon";

// Sur téléphone, on montre d'abord 5 titres (et toujours celui de la page).
const SHORT = 5;

// Liste des titres avec les extraits de 30 secondes fournis par Deezer.
export default function TrackList({
  tracks,
  artist,
  cover,
  current,
}: {
  tracks: Track[];
  artist: string;
  cover: string;
  current?: number;
}) {
  const player = usePlayer();
  const [open, setOpen] = useState(false);
  // Pas de bouton pour cacher un seul titre.
  const long = tracks.length > SHORT + 1;

  return (
    <aside className={long && !open ? "box tracks short" : "box tracks"}>
      <h2>Titres</h2>
      <ol>
        {tracks.map((track, i) => {
          const playing = player.playing && player.current?.id === track.id;
          return (
            <li
              key={track.id}
              data-n={i + 1}
              className={track.id === current ? "highlight" : i >= SHORT ? "extra" : undefined}
            >
              <span>
                <Link href={`/titre/${track.id}`} className="link-under">
                  {track.title}
                </Link>{" "}
                <span className="small">{formatDuration(track.duration)}</span>
              </span>
              {track.preview ? (
                <button
                  type="button"
                  className="play"
                  aria-pressed={playing}
                  title="Extrait de 30 s"
                  aria-label={`${playing ? "Mettre en pause" : "Écouter"} un extrait de ${track.title}`}
                  onClick={() => player.toggle({ ...track, artist, cover })}
                >
                  <PlayIcon playing={playing} size={28} />
                </button>
              ) : (
                <span />
              )}
            </li>
          );
        })}
      </ol>
      {long && (
        <button type="button" className="btn ghost tracks-more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Voir moins de titres" : `Voir les ${tracks.length} titres`}
        </button>
      )}
      <p className="small" style={{ margin: "10px 0 0" }}>
        Clique sur un titre pour le noter. Extraits de 30 s fournis par Deezer.
      </p>
    </aside>
  );
}
