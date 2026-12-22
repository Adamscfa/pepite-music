import "server-only";
import { createClient as createAnonClient } from "@supabase/supabase-js";
import { cache } from "react";
import { countReviews, getReviewedMusic, tally, weekStart, type Contributor, type Profile, type WeeklyAlbum } from "./data";
import { shared } from "./shared-cache";
import { hasSupabaseConfig, supabaseKey, supabaseUrl } from "./supabase/config";
import { getTrends, type Trends } from "./trends";

// Les blocs communs de l'accueil (tendances, top contributeurs, Pépite de la semaine,
// nombre d'avis) : préparés UNE fois par visite pour la colonne de droite et les bandeaux
// du téléphone, et gardés 5 minutes pour tout le monde. Ils ne dépendent pas du visiteur,
// donc on les lit sans sa session (comme un visiteur sans compte).

const KEEP = 300; // secondes

const anon = () => createAnonClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });

const REVIEW_AUTHORS =
  "user_id, hidden, profile:profiles!reviews_user_id_fkey!inner(username, display_name, avatar_url, is_demo)";

const topContributors = () =>
  shared("accueil-contributeurs", KEEP, async (): Promise<Contributor[] | null> => {
    if (!hasSupabaseConfig) return null;
    const { data } = await anon()
      .from("reviews")
      .select(REVIEW_AUTHORS)
      .order("updated_at", { ascending: false })
      .limit(3000)
      .returns<{
        user_id: string;
        hidden?: boolean;
        profile: Pick<Profile, "username" | "display_name" | "avatar_url" | "is_demo">;
      }[]>();
    if (!data) return null;
    const byUser = new Map<string, Contributor>();
    for (const r of data) {
      if (r.hidden || !r.profile) continue;
      const c = byUser.get(r.user_id) ?? {
        username: r.profile.username,
        display_name: r.profile.display_name,
        avatar_url: r.profile.avatar_url,
        is_demo: Boolean(r.profile.is_demo),
        count: 0,
      };
      c.count += 1;
      byUser.set(r.user_id, c);
    }
    return [...byUser.values()].sort((a, b) => b.count - a.count).slice(0, 10);
  });

type Weekly = { current: WeeklyAlbum[]; lastWinner: WeeklyAlbum | null };

const weekly = (week: string, lastWeek: string) =>
  shared(`accueil-pepite-${week}`, KEEP, async (): Promise<Weekly | null> => {
    if (!hasSupabaseConfig) return null;
    const db = anon();
    const [thisWeek, previous] = await Promise.all([
      db.from("weekly_votes").select("*").eq("week", week),
      db.from("weekly_votes").select("*").eq("week", lastWeek),
    ]);
    if (!thisWeek.data || !previous.data) return null;
    return { current: tally(thisWeek.data), lastWinner: tally(previous.data)[0] ?? null };
  });

// Les tendances du visiteur (selon son pays) : partagées par le bandeau du haut,
// la colonne de droite et les bandeaux du téléphone.
export const getHomeTrends = cache(() => getTrends(10));

export type HomeExtras = {
  trends: Trends;
  contributors: Contributor[];
  weekly: { current: WeeklyAlbum[]; lastWinner: WeeklyAlbum | null };
  albumCounts: Map<number, number>;
  trackCounts: Map<number, number>;
};

// cache() : si la colonne de droite et les bandeaux du téléphone le demandent tous les
// deux pendant la même visite, le travail n'est fait qu'une fois.
export const getHomeExtras = cache(async (): Promise<HomeExtras> => {
  const [trends, contributors, week, reviewed] = await Promise.all([
    getHomeTrends(),
    topContributors(),
    weekly(weekStart(), weekStart(1)),
    hasSupabaseConfig ? getReviewedMusic() : null,
  ]);
  return {
    trends,
    contributors: contributors ?? [],
    weekly: week ?? { current: [], lastWinner: null },
    albumCounts: countReviews(reviewed ?? [], 0, trends.albums.map((a) => a.id)),
    trackCounts: countReviews(reviewed ?? [], 1, trends.tracks.map((t) => t.id)),
  };
});
