import { getAlbumReviews } from "@/lib/data";
import { getAlbum } from "@/lib/deezer";
import { formatScore } from "@/lib/format";
import { ogCardSize, ratedOgImage } from "@/lib/og";

export const size = ogCardSize;
export const contentType = "image/png";
export const alt = "Un album sur Pépite Music";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [album, reviews] = await Promise.all([getAlbum(id), getAlbumReviews(id)]);
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return ratedOgImage({
    cover: album?.cover,
    title: album?.title ?? "Album",
    subtitle: album?.artist ?? "",
    ratings: { average, label: formatScore(average), count: reviews.length },
  });
}
