"use client";

import { useState, useTransition } from "react";
import { quickRate } from "@/app/album/actions";
import { sharpImage } from "@/lib/images";
import { type Locale, t } from "@/lib/i18n";

// Pochette + 5 étoiles : un toucher suffit pour noter.
export default function QuickRate({
  id,
  title,
  artist,
  cover,
  locale,
  onRated,
  onUnknown,
}: {
  id: number;
  title: string;
  artist: string;
  cover: string;
  locale: Locale;
  onRated: (id: number) => void;
  onUnknown: (id: number) => void;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);

  return (
    <div className={rating ? "quick-rate rated" : "quick-rate"}>
      <img {...sharpImage(cover, "(max-width: 760px) 50vw, 200px")} alt={t(locale, "albumCoverFor").replace("{title}", title)} className="cover l" loading="lazy" />
      <span className="album-name">{title}</span>
      <small>{artist}</small>
      <div className="picker small-picker" onMouseLeave={() => setHover(0)} aria-label={t(locale, "rateAlbumFor").replace("{title}", title)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={n <= (hover || rating) ? "on" : undefined}
            aria-label={`${n} ${t(locale, n === 1 ? "starSingular" : "starPlural")}`}
            aria-pressed={rating === n}
            disabled={pending}
            onMouseEnter={() => setHover(n)}
            onClick={() =>
              start(async () => {
                const first = rating === 0;
                setRating(n);
                const { ok } = await quickRate(id, n);
                setFailed(!ok);
                if (ok && first) onRated(id);
              })
            }
          >
            ★
          </button>
        ))}
      </div>
      {rating === 0 && (
        <button type="button" className="text-btn quick-unknown" onClick={() => onUnknown(id)}>
          {t(locale, "unknownAlbum")}
        </button>
      )}
      {failed && <small className="error">{t(locale, "ratingSaveFailed")}</small>}
    </div>
  );
}
