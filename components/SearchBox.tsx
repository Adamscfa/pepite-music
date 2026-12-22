"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { type Locale, t } from "@/lib/i18n";

type Results = {
  artists: { id: number; name: string; picture: string }[];
  albums: { id: number; title: string; artist: string; cover: string }[];
  playlists: { id: number; title: string; creator: string; cover: string; link: string }[];
  tracks: { id: number; title: string; artist: string; albumId: number; cover: string }[];
};

type SearchCategory = "tracks" | "albums" | "playlists" | "artists";

export default function SearchBox({ locale }: { locale: Locale }) {
  const [query, setQuery] = useState("");
  // Les résultats sont rangés avec la recherche qui les a produits.
  const [results, setResults] = useState<{ q: string; data: Results } | null>(null);
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<SearchCategory | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const q = query.trim();
  const found = q.length >= 2 && results?.q === q ? results.data : null;
  const categories: { id: SearchCategory; label: string }[] = [
    { id: "tracks", label: t(locale, "tracks") },
    { id: "albums", label: t(locale, "albums") },
    { id: "playlists", label: t(locale, "playlists") },
    { id: "artists", label: t(locale, "artists") },
  ];
  const isVisible = (category: SearchCategory) => activeCategory === null || activeCategory === category;
  const visibleCount = found
    ? (isVisible("tracks") ? found.tracks.length : 0) +
      (isVisible("albums") ? found.albums.length : 0) +
      (isVisible("playlists") ? found.playlists.length : 0) +
      (isVisible("artists") ? found.artists.length : 0)
    : 0;

  // On attend que l'utilisateur arrête de taper (300 ms) avant d'interroger Deezer.
  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        setResults({ q, data: res.ok ? await res.json() : { artists: [], albums: [], tracks: [] } });
      } catch {
        // Requête annulée parce qu'une nouvelle lettre a été tapée.
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  // Un clic en dehors ferme la liste.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActiveCategory(null);
  };

  return (
    <div className={open ? "search open" : "search"} ref={box}>
      {/* Téléphone : la recherche occupe tout l'écran, cette flèche la referme. */}
      <button type="button" className="search-back" aria-label={t(locale, "closeSearch")} onClick={close}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5m6-6-6 6 6 6" />
        </svg>
      </button>
      <svg
        className="search-icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        ref={input}
        type="search"
        id="recherche"
        placeholder={t(locale, "searchPlaceholder")}
        aria-label={t(locale, "searchLabel")}
        autoComplete="off"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveCategory(null);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      />
      {query.length > 0 && (
        <button
          type="button"
          className="search-clear"
          aria-label={t(locale, "clearSearch")}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setQuery("");
            setActiveCategory(null);
            setOpen(true);
            input.current?.focus();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="m8 8 8 8M16 8 8 16" />
          </svg>
        </button>
      )}
      {open && q.length > 0 && (
        <div className="search-categories" role="group" aria-label={t(locale, "searchFiltersLabel")}>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className="search-category"
              aria-pressed={activeCategory === category.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setActiveCategory((current) => current === category.id ? null : category.id)}
            >
              {category.label}
            </button>
          ))}
        </div>
      )}
      {open && found && (
        <div className="results">
          {visibleCount === 0 && (
            <div className="small" style={{ padding: 8 }}>
              {t(locale, "noResults")}
            </div>
          )}
          {isVisible("tracks") && found.tracks.length > 0 && <div className="results-label">{t(locale, "tracks")}</div>}
          {isVisible("tracks") && found.tracks.map((track) => (
            <Link key={`t-${track.id}`} href={`/titre/${track.id}`} onClick={close}>
              <img className="cover s" src={track.cover} alt="" />
              <span>
                {track.title}
                <small>{track.artist}</small>
              </span>
            </Link>
          ))}
          {isVisible("albums") && found.albums.length > 0 && <div className="results-label">{t(locale, "albums")}</div>}
          {isVisible("albums") && found.albums.map((album) => (
            <Link key={`al-${album.id}`} href={`/album/${album.id}`} onClick={close}>
              <img className="cover s" src={album.cover} alt="" />
              <span>
                {album.title}
                <small>{album.artist}</small>
              </span>
            </Link>
          ))}
          {isVisible("playlists") && found.playlists.length > 0 && <div className="results-label">{t(locale, "playlists")}</div>}
          {isVisible("playlists") && found.playlists.map((playlist) => (
            <a key={`pl-${playlist.id}`} href={playlist.link} target="_blank" rel="noopener noreferrer" onClick={close}>
              {playlist.cover ? (
                <img className="cover s" src={playlist.cover} alt="" />
              ) : (
                <span className="cover s search-playlist-cover" aria-hidden="true">♫</span>
              )}
              <span>
                {playlist.title}
                <small>{playlist.creator}</small>
              </span>
            </a>
          ))}
          {isVisible("artists") && found.artists.length > 0 && <div className="results-label">{t(locale, "artists")}</div>}
          {isVisible("artists") && found.artists.map((artist) => (
            <Link key={`ar-${artist.id}`} href={`/artiste/${artist.id}`} onClick={close}>
              <img className="cover s round" src={artist.picture} alt="" />
              <span>{artist.name}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
