"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { Author } from "@/lib/data";
import { t } from "@/lib/i18n";
import Avatar from "./Avatar";
import Icon from "./Icon";
import { useLocale } from "./LocaleProvider";

export type Banner = { id: string; from: Author; text: string; href: string };

// Bandeau en haut de l'écran quand un message ou une notification arrive, Pépite ouvert.
// On le touche pour ouvrir ; sinon il disparaît tout seul.
export default function NewsBanner({ banner, onClose }: { banner: Banner; onClose: () => void }) {
  const locale = useLocale();
  useEffect(() => {
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [banner.id, onClose]);

  return (
    <div className="news-banner" role="status" key={banner.id}>
      <Link href={banner.href} onClick={onClose}>
        <Avatar user={banner.from} />
        <span>
          <b>{banner.from.display_name}</b>
          <small>{banner.text}</small>
        </span>
      </Link>
      <button type="button" className="icon-round" aria-label={t(locale, "closeShareDialog")} onClick={onClose}>
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}
