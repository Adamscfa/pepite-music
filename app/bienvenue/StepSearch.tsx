"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { type Locale, t } from "@/lib/i18n";

// Recherche d'un artiste ou d'un album pendant l'inscription : toucher un résultat l'ajoute.
export default function StepSearch<T extends { id: number }>({
  type,
  label,
  locale,
  onPick,
  children,
}: {
  type: "artists" | "albums";
  label: string;
  locale: Locale;
  onPick: (item: T) => void;
  children: (item: T) => React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  // Les résultats sont rangés avec la recherche qui les a produits.
  const [results, setResults] = useState<{ q: string; items: T[] } | null>(null);
  const q = query.trim();
  const items = q.length >= 2 && results?.q === q ? results.items : null;

  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?type=${type}&q=${encodeURIComponent(q)}`, { signal: controller.signal });
        setResults({ q, items: res.ok ? (await res.json())[type] : [] });
      } catch {
        // Requête annulée (nouvelle lettre tapée) ou connexion coupée.
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, type]);

  return (
    <div className="onboard-search">
      <Icon name="search" size={20} />
      <input
        type="search"
        value={query}
        placeholder={label}
        aria-label={label}
        autoComplete="off"
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          // « Entrée » ne doit pas valider l'étape.
          if (e.key === "Enter") e.preventDefault();
          if (e.key === "Escape") setQuery("");
        }}
      />
      {items && (
        <div className="onboard-results">
          {items.length === 0 && <p>{t(locale, "noResults")}</p>}
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onPick(item);
                setQuery("");
              }}
            >
              {children(item)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
