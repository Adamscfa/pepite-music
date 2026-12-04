import { getAlbum, getTrack } from "@/lib/deezer";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const type = params.get("type");
  const id = Number(params.get("id"));
  if ((type !== "album" && type !== "track") || !Number.isSafeInteger(id) || id <= 0) {
    return Response.json({ error: "Invalid preview request" }, { status: 400 });
  }

  if (type === "track") {
    const track = await getTrack(id);
    if (!track?.preview) return Response.json({ error: "Preview unavailable" }, { status: 404 });
    return Response.json({
      track: {
        id: track.id,
        title: track.title,
        artist: track.artist,
        cover: track.coverSmall,
        preview: track.preview,
      },
    });
  }

  const album = await getAlbum(id);
  const track = album?.tracks.find((item) => Boolean(item.preview));
  if (!album || !track) return Response.json({ error: "Preview unavailable" }, { status: 404 });
  return Response.json({
    track: {
      id: track.id,
      title: track.title,
      artist: album.artist,
      cover: album.coverSmall,
      preview: track.preview,
    },
  });
}
