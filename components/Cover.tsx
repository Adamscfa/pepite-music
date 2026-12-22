import { sharpImage } from "@/lib/images";

// Largeur affichée de chaque taille de pochette (voir globals.css), pour choisir la bonne image.
const SIZES = {
  s: "64px",
  m: "100px",
  l: "(max-width: 760px) 100vw, 340px",
};

// Pochette d'album. Sans image, le fond neutre évite d'ajouter une couleur à la place.
export default function Cover({
  src,
  size,
  alt = "",
}: {
  src: string | null;
  size: "s" | "m" | "l";
  alt?: string;
}) {
  if (!src) return <span className={`cover ${size}`} aria-hidden="true" />;
  return <img className={`cover ${size}`} {...sharpImage(src, SIZES[size])} alt={alt} loading="lazy" decoding="async" />;
}
