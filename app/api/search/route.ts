import { searchAlbums, searchArtists, searchPlaylists, searchTracks } from "@/lib/deezer";

// Le navigateur ne peut pas appeler Deezer directement (pas de CORS),
// alors la barre de recherche passe par ici.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = params.get("q")?.trim().slice(0, 100) ?? "";
  if (q.length < 2) return Response.json({ artists: [], albums: [], playlists: [], tracks: [] });
  // L'inscription ne cherche qu'une chose à la fois : un seul appel à Deezer suffit.
  const type = params.get("type");
  if (type === "artists") return Response.json({ artists: await searchArtists(q, 9) });
  if (type === "albums") return Response.json({ albums: await searchAlbums(q) });
  const [artists, albums, playlists, tracks] = await Promise.all([
    searchArtists(q),
    searchAlbums(q),
    searchPlaylists(q),
    searchTracks(q),
  ]);
  return Response.json({ artists, albums, playlists, tracks });
}
