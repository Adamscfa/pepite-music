import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";
import { deezerAt } from "./images";
import { logoMarkDataUri, logoMarkWhiteDataUri } from "./logo-mark-data";
import { siteLabel } from "./site";

// Éléments communs aux images de partage : aperçus de liens et « story » d'un avis.
// Mêmes couleurs et mêmes polices que le site (voir :root dans app/globals.css).
export const ogSize = { width: 1200, height: 630 };
// Aperçus avec une pochette : même format, mais plus petits. Une photo en PNG à 1200 × 630
// dépasse 1 Mo, et WhatsApp n'affiche pas les aperçus trop lourds.
export const ogCardSize = { width: 800, height: 420 };

export const OG = {
  green: "#0F4A33",
  accent: "#17694A",
  nugget: "#F7C52E",
  ink: "#14241C",
  soft: "#B5CFC1",
  heart: "#FF5C8A",
};

// Logo vert, utilisé aussi par le Studio.
export async function logoDataUri() {
  return logoMarkDataUri;
}

export const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

// Taille d'un titre : réduite s'il est long, et pour que son mot le plus long tienne
// sur une ligne de `width` pixels.
export function titleSize(title: string, width: number, [short, medium, long]: [number, number, number]) {
  const base = title.length <= 18 ? short : title.length <= 40 ? medium : long;
  const word = Math.max(1, ...title.split(/\s+/).map((w) => w.length));
  return Math.min(base, Math.floor(width / (word * 0.54)));
}

// Une police Google, réduite aux lettres utilisées. Null si elle n'arrive pas à temps :
// l'image sort alors avec la police par défaut.
async function loadFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`,
      { signal: AbortSignal.timeout(4000), cache: "force-cache" },
    );
    const url = (await css.text()).match(/src: url\((.+?)\) format/)?.[1];
    if (!url) return null;
    const file = await fetch(url, { signal: AbortSignal.timeout(4000), cache: "force-cache" });
    return file.ok ? await file.arrayBuffer() : null;
  } catch {
    return null;
  }
}

// Fabrique l'image avec les polices du site. `display` : le texte des titres,
// `body` : tout le reste.
export async function ogImage(
  element: ReactElement,
  size: { width: number; height: number },
  { display, body }: { display: string; body: string },
) {
  const [title, text] = await Promise.all([
    loadFont("Sofia Sans Condensed", 800, `${display}Pépite`),
    body ? loadFont("Sofia Sans", 500, body) : null,
  ]);
  const fonts = [
    ...(text ? [{ name: "Body", data: text, weight: 500 as const, style: "normal" as const }] : []),
    ...(title ? [{ name: "Display", data: title, weight: 800 as const, style: "normal" as const }] : []),
  ];
  return new ImageResponse(element, { ...size, ...(fonts.length ? { fonts } : {}) });
}

export function OgStars({ value, size = 44 }: { value: number; size?: number }) {
  return (
    <div style={{ display: "flex", gap: Math.round(size / 8) }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24">
          <path
            d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z"
            fill={n <= value ? OG.nugget : "rgba(255,255,255,.22)"}
          />
        </svg>
      ))}
    </div>
  );
}

export function OgHeart({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path
        d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.6 4.5c2.1 0 3.5 1.2 4.4 2.6.9-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.8 4.2 7.2C19.5 16.4 12 21 12 21z"
        fill={OG.heart}
      />
    </svg>
  );
}

export function OgBrand({ size = 44 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: Math.round(size / 3), fontFamily: "Display", fontWeight: 800, fontSize: size, lineHeight: 1, color: "#FFFFFF" }}>
      <img src={logoMarkWhiteDataUri} width={Math.round(size * 1.45)} height={size} alt="" />
      Pépite
    </div>
  );
}

// Pochette carrée, ou le logo sur un aplat vert quand il n'y en a pas.
export function OgCover({ src, size }: { src?: string | null; size: number }) {
  return src ? (
    <img src={src} width={size} height={size} style={{ objectFit: "cover" }} alt="" />
  ) : (
    <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: OG.accent }}>
      <img src={logoMarkWhiteDataUri} width={Math.round(size * 0.46)} height={Math.round(size * 0.317)} alt="" />
    </div>
  );
}

// Aperçu de lien : pochette bord à bord à gauche, texte sur aplat vert à droite.
export function OgCard({
  cover,
  kicker,
  title,
  subtitle,
  compact = false,
  children,
}: {
  cover?: string | null;
  // Petite ligne au-dessus du titre (« … a noté »).
  kicker?: string;
  title: string;
  subtitle: string;
  // Titre plus petit, pour laisser la place au texte d'un avis.
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: OG.green, color: "#FFFFFF", fontFamily: "Body", fontWeight: 500 }}>
      <OgCover src={cover ? deezerAt(cover, 500) : null} size={ogCardSize.height} />
      <div style={{ width: 380, height: 420, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "29px 31px" }}>
        <OgBrand size={30} />
        <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
          {kicker ? <div style={{ fontSize: 17, color: OG.soft }}>{kicker}</div> : null}
          <div style={{ fontFamily: "Display", fontWeight: 800, fontSize: titleSize(title, 318, compact ? [48, 38, 30] : [64, 50, 39]), lineHeight: 1 }}>
            {title}
          </div>
          {subtitle ? <div style={{ fontSize: 19, lineHeight: 1.25, color: OG.soft }}>{subtitle}</div> : null}
          {children}
        </div>
      </div>
    </div>
  );
}

// Aperçu d'un album ou d'un titre, avec sa note moyenne.
export async function ratedOgImage({
  cover,
  title: fullTitle,
  subtitle: fullSubtitle,
  ratings,
}: {
  cover?: string | null;
  title: string;
  subtitle: string;
  ratings: { average: number; label: string; count: number };
}) {
  const title = cut(fullTitle, 70);
  const subtitle = cut(fullSubtitle, 70);
  const { average, label, count } = ratings;
  const note = count ? `${count} avis sur Pépite` : "Sois le premier à le noter sur Pépite";
  return ogImage(
    <OgCard cover={cover} title={title} subtitle={subtitle}>
      {count > 0 ? (
        <div style={{ display: "flex", alignItems: "center", gap: 13, marginTop: 5 }}>
          <div style={{ fontFamily: "Display", fontWeight: 800, fontSize: 50, lineHeight: 1 }}>{label}</div>
          <OgStars value={Math.round(average)} size={31} />
        </div>
      ) : null}
      <div style={{ fontSize: 18, color: OG.soft }}>{note}</div>
    </OgCard>,
    ogCardSize,
    { display: `${title}${label}`, body: `${subtitle}${note}` },
  );
}

export { siteLabel };
