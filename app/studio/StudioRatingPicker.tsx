"use client";

import { useEffect, useState } from "react";
import type { StudioItem } from "@/lib/studio";

type SearchItem = { id: number; title: string; artist: string; cover: string };
type ArtistSearchItem = { id: number; name: string; picture: string };
type SearchResults = {
  albums: SearchItem[];
  tracks: SearchItem[];
  artists: ArtistSearchItem[];
};

function selectionValue(item: StudioItem) {
  const kind = item.kind === "album" ? "album" : item.kind === "artiste" ? "artiste" : "titre";
  return `${kind}:${item.id}`;
}

export default function StudioRatingPicker({ initialItem }: { initialItem: StudioItem | null }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(initialItem);
  const [results, setResults] = useState<SearchResults | null>(null);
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
        const data = (await response.json()) as SearchResults;
        if (controller.signal.aborted) return;
        setResults(data);
        setCompletedQuery(q);
      } catch {
        if (!controller.signal.aborted) {
          setResults(null);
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

  function choose(item: StudioItem) {
    setSelected(item);
    setQuery("");
    setResults(null);
    setCompletedQuery("");
    setError("");
  }

  return (
    <div className="studio-rating-picker">
      {selected ? (
        <div className="studio-video-choice">
          <img src={selected.cover} alt="" />
          <span className="studio-video-choice-text">
            <strong>{selected.title}</strong>
            <small>{selected.artist}</small>
          </span>
          <button type="button" className="btn ghost" onClick={() => setSelected(null)}>
            Changer
          </button>
          <input type="hidden" name="element" value={selectionValue(selected)} />
        </div>
      ) : (
        <>
          <label className="studio-video-search">
            Rechercher un album, un titre ou un artiste
            <input
              type="search"
              value={query}
              placeholder="Nom de l’œuvre ou de l’artiste"
              autoComplete="off"
              maxLength={100}
              onChange={(event) => {
                setQuery(event.target.value);
                setResults(null);
                setCompletedQuery("");
                setError("");
              }}
            />
          </label>
          {searching && <p className="small" role="status">Recherche en cours…</p>}
          {error && <p className="error" role="alert">{error}</p>}
          {completedQuery === q && !searching && !error && (
            <p className="small" role="status">
              {results && results.albums.length + results.tracks.length + results.artists.length > 0
                ? "Choisis un résultat ci-dessous."
                : "Aucun résultat trouvé."}
            </p>
          )}
          {results && (
            <ul className="studio-video-picker-list" aria-label="Résultats de recherche">
              {results.albums.map((item) => (
                <li key={`album-${item.id}`}>
                  <button
                    type="button"
                    className="studio-rating-result"
                    onClick={() =>
                      choose({ kind: "album", id: item.id, title: item.title, artist: item.artist, cover: item.cover })
                    }
                  >
                    <img src={item.cover} alt="" />
                    <span className="studio-video-choice-text">
                      <strong>{item.title}</strong>
                      <small>Album · {item.artist}</small>
                    </span>
                  </button>
                </li>
              ))}
              {results.tracks.map((item) => (
                <li key={`track-${item.id}`}>
                  <button
                    type="button"
                    className="studio-rating-result"
                    onClick={() =>
                      choose({ kind: "titre", id: item.id, title: item.title, artist: item.artist, cover: item.cover })
                    }
                  >
                    <img src={item.cover} alt="" />
                    <span className="studio-video-choice-text">
                      <strong>{item.title}</strong>
                      <small>Titre · {item.artist}</small>
                    </span>
                  </button>
                </li>
              ))}
              {results.artists.map((item) => (
                <li key={`artist-${item.id}`}>
                  <button
                    type="button"
                    className="studio-rating-result"
                    onClick={() =>
                      choose({
                        kind: "artiste",
                        id: item.id,
                        title: item.name,
                        artist: item.name,
                        cover: item.picture,
                      })
                    }
                  >
                    <img src={item.picture} alt="" />
                    <span className="studio-video-choice-text">
                      <strong>{item.name}</strong>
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
