import { getTrackReviews } from "@/lib/data";
import { getTrack } from "@/lib/deezer";
import { formatScore } from "@/lib/format";
import { ogCardSize, ratedOgImage } from "@/lib/og";

export const size = ogCardSize;
export const contentType = "image/png";
export const alt = "Un titre sur Pépite Music";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [track, reviews] = await Promise.all([getTrack(id), getTrackReviews(id)]);
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return ratedOgImage({
    cover: track?.cover,
    title: track?.title ?? "Titre",
    subtitle: track ? `${track.artist} · ${track.albumTitle}` : "",
    ratings: { average, label: formatScore(average), count: reviews.length },
  });
}
