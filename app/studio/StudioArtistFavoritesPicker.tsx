"use client";

import { useEffect, useState } from "react";

type ArtistSearchItem = { id: number; name: string; picture: string };

export default function StudioArtistFavoritesPicker({
  initialArtist,
}: {
  initialArtist: ArtistSearchItem | null;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(initialArtist);
  const [results, setResults] = useState<ArtistSearchItem[]>([]);
  const [completedQuery, setCompletedQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setError("");
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Recherche impossible (${response.status})`);
        const data = (await response.json()) as { artists: ArtistSearchItem[] };
        if (controller.signal.aborted) return;
        setResults(data.artists);
        setCompletedQuery(q);
      } catch {
        if (!controller.signal.aborted) {
          setResults([]);
          setCompletedQuery(q);
          setError("La recherche n’a pas abouti. Vérifie ta connexion et réessaie.");
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  return (
    <div className="studio-rating-picker">
      {selected ? (
        <div className="studio-video-choice">
          <img src={selected.picture} alt="" />
          <span className="studio-video-choice-text">
            <strong>{selected.name}</strong>
            <small>Artiste sélectionné</small>
          </span>
          <button type="button" className="btn ghost" onClick={() => setSelected(null)}>
            Changer
          </button>
          <input type="hidden" name="artiste" value={selected.id} />
        </div>
      ) : (
        <>
          <label className="studio-video-search">
            Rechercher un artiste
            <input
              type="search"
              value={query}
              placeholder="Nom de l’artiste"
              autoComplete="off"
              maxLength={100}
              onChange={(event) => {
                setQuery(event.target.value);
                setResults([]);
                setCompletedQuery("");
                setError("");
              }}
            />
          </label>
          {searching && <p className="small" role="status">Recherche en cours…</p>}
          {error && <p className="error" role="alert">{error}</p>}
          {completedQuery === q && !searching && !error && (
            <p className="small" role="status">
              {results.length ? "Choisis un artiste ci-dessous." : "Aucun artiste trouvé."}
            </p>
          )}
          {results.length > 0 && (
            <ul className="studio-video-picker-list" aria-label="Résultats de recherche d’artistes">
              {results.map((artist) => (
                <li key={artist.id}>
                  <button
                    type="button"
                    className="studio-rating-result"
                    onClick={() => {
                      setSelected(artist);
                      setQuery("");
                      setResults([]);
                      setCompletedQuery("");
                    }}
                  >
                    <img src={artist.picture} alt="" />
                    <span className="studio-video-choice-text">
                      <strong>{artist.name}</strong>
                      <small>Artiste</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
