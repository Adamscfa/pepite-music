"use client";

import Link from "next/link";
import { useState } from "react";
import { sharpImage } from "@/lib/images";
import { type Locale, t } from "@/lib/i18n";
import QuickRate from "./QuickRate";
import StepSearch from "./StepSearch";

type Album = { id: number; title: string; artist: string; cover: string };

const SHOWN = 12;

// Étape 2 : noter un album qu'on connaît. « Je ne connais pas » le remplace par le suivant.
export default function RateStep({ suggestions, locale }: { suggestions: Album[]; locale: Locale }) {
  const [{ shown }, setAlbums] = useState({
    shown: suggestions.slice(0, SHOWN),
    waiting: suggestions.slice(SHOWN),
  });
  const [rated, setRated] = useState<number[]>([]);

  const replace = (id: number) =>
    setAlbums(({ shown, waiting: [next, ...rest] }) => ({
      shown: shown.flatMap((a) => (a.id !== id ? [a] : next ? [next] : [])),
      waiting: rest,
    }));
  const add = (album: Album) =>
    setAlbums(({ shown, waiting }) => ({
      shown: [album, ...shown.filter((a) => a.id !== album.id)],
      waiting: waiting.filter((a) => a.id !== album.id),
    }));

  return (
    <>
      <StepSearch<Album> type="albums" label={t(locale, "albumsSearch")} locale={locale} onPick={add}>
        {(album) => (
          <>
            <img {...sharpImage(album.cover, "44px")} alt="" />
            <span>
              <b>{album.title}</b>
              <small>{album.artist}</small>
            </span>
          </>
        )}
      </StepSearch>
      <p className="small" aria-live="polite">
        {rated.length > 0 && t(locale, "ratedAlbumsDone")}
      </p>
      {shown.length === 0 && <p className="empty">{t(locale, "noMoreAlbums")}</p>}
      <div className="quick-grid">
        {shown.map((a) => (
          <QuickRate
            key={a.id}
            {...a}
            locale={locale}
            onRated={(id) => setRated((r) => (r.includes(id) ? r : [...r, id]))}
            onUnknown={replace}
          />
        ))}
      </div>
      <div className="onboard-actions">
        <Link href="/bienvenue?etape=3" className={rated.length ? "btn" : "btn ghost"}>
          {t(locale, rated.length ? "continue" : "skipStep")}
        </Link>
      </div>
    </>
  );
}
