import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Cover from "@/components/Cover";
import CoverHero from "@/components/CoverHero";
import ListenLinks from "@/components/ListenLinks";
import { MemberReviews, RatePanel, ScoreSummary } from "@/components/Ratings";
import {
  getAlbumReviews,
  getCurrentProfile,
  getFavorites,
  getFriends,
  getRatingSummary,
  getUserLists,
  getWeeklyPepite,
} from "@/lib/data";
import { findOrFail, getAlbum } from "@/lib/deezer";
import { aggregateRating, JsonLd, ratingText, siteUrl } from "@/lib/seo";
import AlbumActions from "../AlbumActions";
import TrackList from "../TrackList";
import WeeklyVote, { weeklyVoteHint } from "../WeeklyVote";

async function loadAlbum(params: PageProps<"/album/[id]">["params"]) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const album = await findOrFail("album", id, getAlbum);
  if (!album) notFound();
  return album;
}

export async function generateMetadata({ params }: PageProps<"/album/[id]">): Promise<Metadata> {
  const album = await loadAlbum(params);
  const { average, count } = await getRatingSummary({ albumId: album.id });
  // Description lue par Google sous le titre du résultat.
  const description = count
    ? `${album.title} de ${album.artist}${album.year ? ` (${album.year})` : ""} : noté ${ratingText(average, count)} sur Pépite Music. Lis les avis et donne ta note.`
    : `${album.title} de ${album.artist}${album.year ? ` (${album.year})` : ""} : écoute les extraits, donne ta note et ton avis sur Pépite Music.`;
  return {
    title: `${album.title} – ${album.artist}`,
    description,
    alternates: { canonical: `/album/${album.id}` },
  };
}

export default async function AlbumPage({ params }: PageProps<"/album/[id]">) {
  const albumId = Number((await params).id);
  if (!Number.isInteger(albumId) || albumId <= 0) notFound();
  const [album, me] = await Promise.all([getAlbum(albumId), getCurrentProfile()]);
  if (!album) notFound();
  if (album.releaseType === "single" && album.tracks.length === 1) {
    redirect(`/titre/${album.tracks[0].id}`);
  }
  const reviews = album.releaseType === "single" ? [] : await getAlbumReviews(albumId);
  // Les avis masqués par la modération sont déjà retirés (withSocial) : même note que la page.
  const visible = reviews;
  const average = visible.length ? visible.reduce((s, r) => s + r.rating, 0) / visible.length : 0;
  const [myLists, friends, weekly, favorites] = me
    ? await Promise.all([getUserLists(me.id), getFriends(me.id), getWeeklyPepite(me.id), getFavorites(me.id)])
    : [[], [], null, []];
  const listen = (
    <ListenLinks deezerUrl={`https://www.deezer.com/album/${album.id}`} query={`${album.title} ${album.artist}`} />
  );

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "MusicAlbum",
          name: album.title,
          url: `${siteUrl}/album/${album.id}`,
          image: album.cover,
          byArtist: { "@type": "MusicGroup", name: album.artist, url: `${siteUrl}/artiste/${album.artistId}` },
          ...(album.year ? { datePublished: String(album.year) } : {}),
          ...(album.genre ? { genre: album.genre } : {}),
          numTracks: album.trackCount,
          aggregateRating: aggregateRating(average, visible.length),
        }}
      />
      <CoverHero cover={album.coverSmall}>
        <div className={album.releaseType === "single" ? "album-top" : "album-top has-rate"}>
          <Cover src={album.cover} size="l" alt={`Pochette de ${album.title}`} />
          <div className="album-info">
            <div className="eyebrow">Album{album.genre ? ` · ${album.genre}` : ""}</div>
            <h1>{album.title}</h1>
            <Link href={`/artiste/${album.artistId}`} className="artist link-under">
              {album.artist}
            </Link>
            <div className="facts">
              {album.year ? `${album.year} · ` : ""}
              {album.releaseType === "single" ? "Single · " : album.releaseType === "ep" ? "EP · " : ""}
              {album.trackCount} titre{album.trackCount > 1 ? "s" : ""}
            </div>
            {album.releaseType === "single" ? listen : <ScoreSummary reviews={reviews} />}
          </div>
          {album.releaseType !== "single" && (
            <>
              <RatePanel me={me} reviews={reviews} albumId={album.id} what={album.releaseType === "ep" ? "cet EP" : "cet album"} />
              {listen}
            </>
          )}
        </div>
      </CoverHero>

      <div className="cols album-cols">
        <div className="cols-main">
          {album.releaseType === "single" && (
            <p className="small">Ce single se note titre par titre. Choisis un morceau dans la liste pour le noter.</p>
          )}
          {me && (
            <AlbumActions
              albumId={album.id}
              lists={myLists.map((l) => ({ id: l.id, title: l.title }))}
              friends={friends}
              isFavorite={favorites.some((favorite) => favorite.album_id === album.id)}
              vote={weekly && <WeeklyVote albumId={album.id} myVote={weekly.myVote} />}
              voteHint={weekly ? weeklyVoteHint(album.id, weekly.myVote) : null}
            />
          )}
        </div>
        <TrackList tracks={album.tracks} artist={album.artist} cover={album.coverSmall} />
        <MemberReviews reviews={reviews} canLike={Boolean(me)} />
      </div>
    </>
  );
}
