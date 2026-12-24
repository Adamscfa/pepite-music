"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import Icon from "@/components/Icon";
import { sharpImage } from "@/lib/images";
import { type Locale, t } from "@/lib/i18n";
import { saveArtists } from "./actions";
import { MAX_ARTISTS } from "./artists";
import StepSearch from "./StepSearch";

type Artist = { id: number; name: string; picture: string };

export default function ArtistPicker({ popular, locale }: { popular: Artist[]; locale: Locale }) {
  const [artists, setArtists] = useState(popular);
  const [chosen, setChosen] = useState<number[]>([]);
  const full = chosen.length >= MAX_ARTISTS;

  const add = (artist: Artist) => {
    setArtists((list) => [artist, ...list.filter((a) => a.id !== artist.id)]);
    setChosen((ids) => (ids.includes(artist.id) || ids.length >= MAX_ARTISTS ? ids : [...ids, artist.id]));
  };

  return (
    <form action={saveArtists}>
      <StepSearch<Artist> type="artists" label={t(locale, "artistsSearch")} locale={locale} onPick={add}>
        {(artist) => (
          <>
            <img {...sharpImage(artist.picture, "44px")} alt="" className="round" />
            <b>{artist.name}</b>
          </>
        )}
      </StepSearch>
      <div className="artist-pick">
        {artists.map((artist) => {
          const checked = chosen.includes(artist.id);
          return (
            <label key={artist.id} className="artist-choice">
              <input
                type="checkbox"
                name="artiste"
                value={artist.id}
                checked={checked}
                disabled={full && !checked}
                onChange={() =>
                  setChosen((ids) => (checked ? ids.filter((id) => id !== artist.id) : [...ids, artist.id]))
                }
              />
              <span className="photo">
                <img {...sharpImage(artist.picture, "120px")} alt="" loading="lazy" />
                <span className="tick">
                  <Icon name="check" size={16} />
                </span>
              </span>
              <span>{artist.name}</span>
            </label>
          );
        })}
      </div>
      <div className="onboard-actions">
        {chosen.length === 0 ? (
          <Link href="/bienvenue?etape=2" className="btn ghost">
            {t(locale, "skipStep")}
          </Link>
        ) : (
          <Continue label={`${t(locale, "continue")} (${chosen.length})`} wait={t(locale, "oneMoment")} />
        )}
      </div>
    </form>
  );
}

function Continue({ label, wait }: { label: string; wait: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn" disabled={pending}>
      {pending ? wait : label}
    </button>
  );
}
