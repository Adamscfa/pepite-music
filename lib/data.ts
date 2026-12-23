import "server-only";
import { createClient as createAnonClient } from "@supabase/supabase-js";
import { cache } from "react";
import { getAlbum, getTrack } from "./deezer";
import { shared } from "./shared-cache";
import { createClient, isVisitor } from "./supabase/server";
import { hasSupabaseConfig, supabaseKey, supabaseUrl } from "./supabase/config";

export type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  // Membre de démonstration (fichier 06-comptes-demo.sql), affiché avec l'étiquette « Démo ».
  is_demo?: boolean;
  // Genres Deezer choisis au premier pas, et premier pas terminé (fichier 08).
  favorite_genres?: number[];
  onboarded?: boolean;
  is_admin?: boolean;
};

export type Author = Pick<Profile, "username" | "display_name" | "avatar_url" | "is_demo">;

export type Review = {
  id: number;
  user_id: string;
  album_id: number;
  album_title: string;
  artist_name: string;
  cover_url: string | null;
  release_year: number | null;
  // Rempli quand l'avis porte sur une chanson plutôt que sur l'album entier.
  track_id: number | null;
  track_title: string | null;
  rating: number;
  body: string;
  // Coup de cœur : le membre adore vraiment.
  heart: boolean;
  created_at?: string;
  updated_at: string;
  profile: Author;
  likes: number;
  liked: boolean;
  saved: boolean;
  // Le membre connecté suit l'auteur.
  following: boolean;
  // Commentaires fermés par le propriétaire (fichier 20).
  comments_off?: boolean;
  comments: number;
  reactions: Reaction[];
  // Les deux derniers commentaires, affichés sous l'avis dans le fil.
  preview: Comment[];
};

export const EMOJIS = ["🔥", "😂", "😢", "💎"] as const;
export type Reaction = { emoji: string; count: number; mine: boolean };

export type Comment = {
  id: number;
  body: string;
  created_at: string;
  user_id: string;
  // Commentaire auquel celui-ci répond (null pour un commentaire de premier niveau).
  parent_id: number | null;
  profile: Author;
  likes: number;
  liked: boolean;
};

export type AlbumRef = {
  album_id: number;
  album_title: string;
  artist_name: string;
  cover_url: string | null;
};

export type Favorite = AlbumRef & { position: number };

export type List = {
  id: number;
  user_id: string;
  title: string;
  description: string;
  created_at: string;
  items: (AlbumRef & { added_at: string })[];
};

// "*" plutôt qu'une liste de colonnes : la page marche même si une colonne manque encore.
const REVIEW_FIELDS = "*, profile:profiles!reviews_user_id_fkey!inner(*)";

type RawReview = Omit<Review, "likes" | "liked" | "saved" | "following" | "comments" | "reactions" | "profile" | "preview"> & {
  profile: Profile;
  hidden?: boolean;
};

// Pages publiques vues sans compte (surtout par les robots) : la réponse est gardée deux
// minutes pour tous les visiteurs. Un membre connecté lit toujours la base en direct.
const VISITOR_KEEP = 120;

async function forVisitors<T>(key: string, load: () => Promise<T | null>, empty: T): Promise<T> {
  return ((await isVisitor()) ? await shared(key, VISITOR_KEEP, load) : await load()) ?? empty;
}

// Une liste vide peut venir d'une panne : on ne la garde pas.
const filled = <T,>(list: T[]): T[] | null => (list.length ? list : null);

// Les couples album / titre qui ont reçu un avis, gardés cinq minutes. Presque toutes les
// pages d'albums et de titres n'en ont aucun : inutile d'interroger la base pour elles.
// null : liste impossible à lire en entier, il faut alors interroger la base normalement.
export const getReviewedMusic = cache(
  (): Promise<[number, number | null][] | null> =>
    shared("musiques-notees", 300, async () => {
      // Sans session : la liste sert à tout le monde.
      const supabase = createAnonClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
      const rows: [number, number | null][] = [];
      // Supabase rend au plus 1000 lignes à la fois.
      for (let page = 0; page < 20; page++) {
        const { data, error } = await supabase
          .from("reviews")
          .select("album_id, track_id")
          .order("id")
          .range(page * 1000, page * 1000 + 999);
        if (error || !data) return null;
        for (const r of data) rows.push([Number(r.album_id), r.track_id === null ? null : Number(r.track_id)]);
        if (data.length < 1000) return rows;
      }
      return null;
    }),
);

// Vrai si un visiteur demande une musique que personne n'a notée.
async function surelyUnrated(albumId: number | null, trackId?: number): Promise<boolean> {
  if (!(await isVisitor())) return false;
  const rated = await getReviewedMusic();
  return Boolean(rated && !rated.some(([album, track]) => (trackId && track === trackId) || (track === null && album === albumId)));
}

// Corrige à l'affichage les anciens avis enregistrés comme album avant la détection
// des singles. On ne modifie pas les données ni les commentaires déjà associés.
async function normalizeSingleReviews(reviews: RawReview[]): Promise<RawReview[]> {
  const albumIds = [...new Set(reviews.filter((review) => !review.track_id).map((review) => review.album_id))];
  if (!albumIds.length) return reviews;
  const singles = new Map<number, { trackId: number; trackTitle: string }>();
  await Promise.all(
    albumIds.map(async (albumId) => {
      const album = await getAlbum(albumId);
      if (album?.releaseType === "single" && album.tracks.length === 1) {
        singles.set(albumId, { trackId: album.tracks[0].id, trackTitle: album.tracks[0].title });
      }
    }),
  );
  return reviews.map((review) => {
    const single = review.track_id ? null : singles.get(review.album_id);
    return single ? { ...review, track_id: single.trackId, track_title: single.trackTitle } : review;
  });
}

export const author = (p: Profile): Author => ({
  username: p.username,
  display_name: p.display_name,
  avatar_url: p.avatar_url ?? null,
  is_demo: Boolean(p.is_demo),
});

// Le membre connecté et son profil, ou null. Mis en cache le temps d'une requête.
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  if (!hasSupabaseConfig) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  return profile ? { ...profile, avatar_url: profile.avatar_url ?? null } : null;
});

// Les membres que le membre connecté a bloqués (fichier 10) : on cache leurs contenus.
export const getBlockedIds = cache(async (): Promise<Set<string>> => {
  const me = await getCurrentProfile();
  if (!me) return new Set();
  const supabase = await createClient();
  const { data } = await supabase.from("blocks").select("blocked_id").eq("blocker_id", me.id);
  return new Set((data ?? []).map((b) => b.blocked_id as string));
});

// Publications masquées individuellement par le membre connecté.
export const getHiddenReviewIds = cache(async (): Promise<Set<number>> => {
  const me = await getCurrentProfile();
  if (!me) return new Set();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("hidden_reviews")
    .select("review_id")
    .eq("user_id", me.id);
  if (error) {
    if (error.code !== "42P01" && error.code !== "PGRST205") {
      console.error("Chargement des publications masquées impossible :", error);
    }
    return new Set();
  }
  return new Set((data ?? []).map((row) => Number(row.review_id)));
});

// Ajoute à chaque avis ses « j'aime », commentaires et réactions, et retire les avis masqués.
// Requêtes séparées : si ces tables n'existent pas encore, les avis s'affichent quand même.
async function withSocial(raw: RawReview[] | null): Promise<Review[]> {
  const [blocked, hiddenReviewIds] = await Promise.all([getBlockedIds(), getHiddenReviewIds()]);
  const reviews = (raw ?? []).filter(
    (r) => !r.hidden && !blocked.has(r.user_id) && !hiddenReviewIds.has(r.id),
  );
  if (!reviews.length) return [];
  const supabase = await createClient();
  const ids = reviews.map((r) => r.id);
  const mePromise = getCurrentProfile();
  const savedPromise = mePromise.then(async (me) => {
    if (!me) return [];
    const { data } = await supabase.from("saved_reviews").select("review_id").eq("user_id", me.id).in("review_id", ids);
    return data ?? [];
  });
  const followingPromise = mePromise.then(async (me) => {
    if (!me) return [];
    const authors = [...new Set(reviews.map((r) => r.user_id))];
    const { data } = await supabase.from("follows").select("following_id").eq("follower_id", me.id).in("following_id", authors);
    return data ?? [];
  });
  const [normalized, me, likes, comments, reactions, saved, following] = await Promise.all([
    normalizeSingleReviews(reviews),
    mePromise,
    supabase.from("review_likes").select("review_id, user_id").in("review_id", ids),
    supabase
      .from("review_comments")
      .select("*, profile:profiles!review_comments_user_id_fkey!inner(*)")
      .in("review_id", ids)
      .order("created_at", { ascending: false })
      .returns<RawComment[]>(),
    supabase.from("review_reactions").select("review_id, user_id, emoji").in("review_id", ids),
    savedPromise,
    followingPromise,
  ]);
  const followingIds = new Set(following.map((f) => f.following_id as string));
  const savedIds = new Set(saved.map((item) => item.review_id as number));
  const likesByReview = new Map<number, { review_id: number; user_id: string }[]>();
  for (const like of likes.data ?? []) {
    const bucket = likesByReview.get(like.review_id) ?? [];
    bucket.push(like);
    likesByReview.set(like.review_id, bucket);
  }
  const commentsByReview = new Map<number, RawComment[]>();
  for (const comment of comments.data ?? []) {
    const bucket = commentsByReview.get(comment.review_id) ?? [];
    bucket.push(comment);
    commentsByReview.set(comment.review_id, bucket);
  }
  const reactionsByReview = new Map<number, Map<string, { count: number; mine: boolean }>>();
  for (const reaction of reactions.data ?? []) {
    let byEmoji = reactionsByReview.get(reaction.review_id);
    if (!byEmoji) {
      byEmoji = new Map();
      reactionsByReview.set(reaction.review_id, byEmoji);
    }
    const count = byEmoji.get(reaction.emoji) ?? { count: 0, mine: false };
    count.count += 1;
    count.mine ||= Boolean(me && reaction.user_id === me.id);
    byEmoji.set(reaction.emoji, count);
  }

  return normalized.map((r) => {
    const reviewLikes = likesByReview.get(r.id) ?? [];
    const reviewComments = commentsByReview.get(r.id) ?? [];
    const reviewReactions = reactionsByReview.get(r.id);
    const preview: RawComment[] = [];
    for (const comment of reviewComments) {
      if (!comment.parent_id && !blocked.has(comment.user_id)) {
        preview.push(comment);
        if (preview.length === 2) break;
      }
    }

    return {
      ...r,
      track_id: r.track_id ?? null,
      track_title: r.track_title ?? null,
      heart: Boolean(r.heart),
      profile: author(r.profile),
      likes: reviewLikes.length,
      liked: Boolean(me && reviewLikes.some((l) => l.user_id === me.id)),
      saved: savedIds.has(r.id),
      following: followingIds.has(r.user_id),
      comments: reviewComments.length,
      preview: preview.reverse().map((c) => toComment(c, [], me?.id)),
      reactions: EMOJIS.map((emoji) => {
        const reaction = reviewReactions?.get(emoji);
        return { emoji, count: reaction?.count ?? 0, mine: reaction?.mine ?? false };
      }),
    };
  });
}

// Le fil, du plus récent au plus ancien. « limit » grandit quand on fait défiler (accueil).
export async function getRecentReviews({ followedBy, limit = 15 }: { followedBy?: string; limit?: number } = {}): Promise<Review[]> {
  if (!hasSupabaseConfig) return [];
  if (followedBy) return loadRecentReviews(limit, followedBy);
  return forVisitors(`fil-${limit}`, async () => filled(await loadRecentReviews(limit)), []);
}

async function loadRecentReviews(limit: number, followedBy?: string): Promise<Review[]> {
  const supabase = await createClient();
  let query = supabase.from("reviews").select(REVIEW_FIELDS).order("updated_at", { ascending: false }).limit(limit);
  if (followedBy) {
    const { data: follows } = await supabase.from("follows").select("following_id").eq("follower_id", followedBy);
    const ids = (follows ?? []).map((f) => f.following_id);
    if (!ids.length) return [];
    query = query.in("user_id", ids);
  }
  const { data } = await query.returns<RawReview[]>();
  return withSocial(data);
}

// Avis sur l'album entier (sans ceux qui portent sur une de ses chansons).
export const getAlbumReviews = cache(async (albumId: number): Promise<Review[]> => {
  if (!hasSupabaseConfig || (await surelyUnrated(albumId))) return [];
  return forVisitors(
    `album-${albumId}`,
    async () => {
      const supabase = await createClient();
      const { data } = await supabase
        .from("reviews")
        .select(REVIEW_FIELDS)
        .eq("album_id", albumId)
        .is("track_id", null)
        .order("updated_at", { ascending: false })
        .returns<RawReview[]>();
      return filled(await withSocial(data));
    },
    [],
  );
});

export const getTrackReviews = cache(async (trackId: number): Promise<Review[]> => {
  if (!hasSupabaseConfig) return [];
  const track = await getTrack(trackId);
  if (await surelyUnrated(track?.albumId ?? null, trackId)) return [];
  return forVisitors(
    `titre-${trackId}`,
    async () => {
      const supabase = await createClient();
      let query = supabase
        .from("reviews")
        .select(REVIEW_FIELDS)
        .order("updated_at", { ascending: false });
      query = track
        ? query.or(`track_id.eq.${trackId},and(album_id.eq.${track.albumId},track_id.is.null)`)
        : query.eq("track_id", trackId);
      const { data } = await query.returns<RawReview[]>();
      return filled((await withSocial(data)).filter((review) => review.track_id === trackId));
    },
    [],
  );
});

export async function getUserReviews(userId: string): Promise<Review[]> {
  return forVisitors(
    `membre-${userId}`,
    async () => {
      const supabase = await createClient();
      const { data } = await supabase
        .from("reviews")
        .select(REVIEW_FIELDS)
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .returns<RawReview[]>();
      return filled(await withSocial(data));
    },
    [],
  );
}

export async function getSavedReviews(userId: string): Promise<{ available: boolean; reviews: Review[] }> {
  if (!hasSupabaseConfig) return { available: false, reviews: [] };
  const supabase = await createClient();
  const { data: saved, error: savedError } = await supabase
    .from("saved_reviews")
    .select("review_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (savedError) {
    console.error("Lecture des avis enregistrés impossible :", savedError);
    return { available: false, reviews: [] };
  }
  const ids = (saved ?? []).map((item) => item.review_id as number);
  if (!ids.length) return { available: true, reviews: [] };
  const { data, error } = await supabase
    .from("reviews")
    .select(REVIEW_FIELDS)
    .in("id", ids)
    .returns<RawReview[]>();
  if (error) {
    console.error("Lecture des avis enregistrés impossible :", error);
    return { available: false, reviews: [] };
  }
  const byId = new Map((data ?? []).map((review) => [review.id, review]));
  const ordered = ids.flatMap((id) => {
    const review = byId.get(id);
    return review ? [review] : [];
  });
  return { available: true, reviews: await withSocial(ordered) };
}

export const getReview = cache(async (id: number): Promise<Review | null> => {
  if (!hasSupabaseConfig) return null;
  return forVisitors<Review | null>(
    `avis-${id}`,
    async () => {
      const supabase = await createClient();
      const { data } = await supabase.from("reviews").select(REVIEW_FIELDS).eq("id", id).returns<RawReview[]>();
      const [review] = await withSocial(data);
      return review ?? null;
    },
    null,
  );
});

type RawComment = Omit<Comment, "profile" | "likes" | "liked" | "parent_id"> & {
  review_id: number;
  parent_id?: number | null;
  profile: Profile;
};

function toComment(c: RawComment, likes: { comment_id: number; user_id: string }[], meId?: string): Comment {
  const mine = likes.filter((l) => l.comment_id === c.id);
  return {
    id: c.id,
    body: c.body,
    created_at: c.created_at,
    user_id: c.user_id,
    parent_id: c.parent_id ?? null,
    profile: author(c.profile),
    likes: mine.length,
    liked: Boolean(meId && mine.some((l) => l.user_id === meId)),
  };
}

// Tous les commentaires d'un avis, réponses comprises (rangées ensuite par la page).
export async function getComments(reviewId: number): Promise<Comment[]> {
  return forVisitors(`commentaires-${reviewId}`, () => loadComments(reviewId), []);
}

async function loadComments(reviewId: number): Promise<Comment[] | null> {
  const supabase = await createClient();
  const [me, { data }, blocked] = await Promise.all([
    getCurrentProfile(),
    supabase
      .from("review_comments")
      .select("*, profile:profiles!review_comments_user_id_fkey!inner(*)")
      .eq("review_id", reviewId)
      .order("created_at", { ascending: true })
      .returns<RawComment[]>(),
    getBlockedIds(),
  ]);
  if (!data) return null;
  const raw = data;
  // Si le fichier 05 n'a pas encore été exécuté, la table n'existe pas : 0 j'aime partout.
  const { data: likes } = raw.length
    ? await supabase
        .from("comment_likes")
        .select("comment_id, user_id")
        .in(
          "comment_id",
          raw.map((c) => c.id),
        )
    : { data: [] };
  return raw.filter((c) => !blocked.has(c.user_id)).map((c) => toComment(c, likes ?? [], me?.id));
}

export const getProfileByUsername = cache(async (username: string): Promise<Profile | null> => {
  if (!hasSupabaseConfig) return null;
  const supabase = await createClient();
  const normalized = username.toLowerCase();
  const { data } = await supabase.from("profiles").select("*").eq("username", normalized).maybeSingle();
  if (data) return { ...data, avatar_url: data.avatar_url ?? null };
  const { data: alias } = await supabase
    .from("profile_username_aliases")
    .select("profile:profiles!profile_username_aliases_profile_id_fkey(*)")
    .eq("username", normalized)
    .maybeSingle();
  const profile = alias?.profile as Profile | null | undefined;
  return profile ? { ...profile, avatar_url: profile.avatar_url ?? null } : null;
});

export async function getFavorites(userId: string): Promise<Favorite[]> {
  if (!hasSupabaseConfig) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("favorites").select("*").eq("user_id", userId).order("position");
  return data ?? [];
}

export async function getFollowStats(userId: string, meId?: string) {
  const supabase = await createClient();
  const [followers, following, mine, theirs] = await Promise.all([
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", userId),
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", userId),
    meId
      ? supabase.from("follows").select("follower_id").eq("follower_id", meId).eq("following_id", userId).maybeSingle()
      : Promise.resolve({ data: null }),
    meId
      ? supabase.from("follows").select("follower_id").eq("follower_id", userId).eq("following_id", meId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  return {
    followers: followers.count ?? 0,
    following: following.count ?? 0,
    iFollow: Boolean(mine.data),
    followsMe: Boolean(theirs.data),
  };
}

export async function getFollowProfiles(
  userId: string,
  direction: "followers" | "following",
): Promise<(Author & { id: string })[]> {
  const supabase = await createClient();
  const column = direction === "followers" ? "following_id" : "follower_id";
  const profileColumn = direction === "followers" ? "follower_id" : "following_id";
  const { data: follows } = await supabase
    .from("follows")
    .select("follower_id, following_id, created_at")
    .eq(column, userId)
    .order("created_at", { ascending: false });
  const ids = (follows ?? []).map((follow) => follow[profileColumn]);
  if (!ids.length) return [];
  const { data: profiles } = await supabase.from("profiles").select("*").in("id", ids);
  const byId = new Map((profiles ?? []).map((profile: Profile) => [profile.id, profile]));
  return ids.flatMap((id) => {
    const profile = byId.get(id);
    return profile ? [{ id, ...author(profile) }] : [];
  });
}

const LIST_FIELDS = "*, items:list_items(album_id, album_title, artist_name, cover_url, added_at)";

const sortItems = (list: List): List => ({
  ...list,
  items: [...list.items].sort((a, b) => a.added_at.localeCompare(b.added_at)),
});

export async function getUserLists(userId: string): Promise<List[]> {
  if (!hasSupabaseConfig) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("lists")
    .select(LIST_FIELDS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .returns<List[]>();
  return (data ?? []).map(sortItems);
}

export const getList = cache(async (id: number): Promise<(List & { owner: Author }) | null> => {
  if (!hasSupabaseConfig) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("lists")
    .select(`${LIST_FIELDS}, owner:profiles!inner(*)`)
    .eq("id", id)
    .returns<(List & { owner: Profile })[]>();
  const list = data?.[0];
  return list ? { ...sortItems(list), owner: author(list.owner) } : null;
});

// ---- Classement Pépite : les albums les mieux notés par les membres ----

export type RankedAlbum = AlbumRef & { average: number; count: number };

export async function getTopRatedAlbums(limit = 12): Promise<RankedAlbum[]> {
  if (!hasSupabaseConfig) return [];
  return forVisitors(`mieux-notes-${limit}`, async () => filled(await loadTopRatedAlbums(limit)), []);
}

async function loadTopRatedAlbums(limit: number): Promise<RankedAlbum[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("*")
    .is("track_id", null)
    .order("updated_at", { ascending: false })
    .limit(2000);
  const byAlbum = new Map<number, RankedAlbum>();
  for (const r of (data ?? []) as RawReview[]) {
    if (r.hidden) continue;
    const a = byAlbum.get(r.album_id) ?? {
      album_id: r.album_id,
      album_title: r.album_title,
      artist_name: r.artist_name,
      cover_url: r.cover_url,
      average: 0,
      count: 0,
    };
    a.average = (a.average * a.count + r.rating) / (a.count + 1);
    a.count += 1;
    byAlbum.set(r.album_id, a);
  }
  // Une moyenne pondérée : un seul 5 étoiles ne passe pas devant dix 4,5.
  const score = (a: RankedAlbum) => (a.average * a.count + 3 * 2) / (a.count + 2);
  return [...byAlbum.values()].sort((a, b) => score(b) - score(a)).slice(0, limit);
}

// ---- Notifications ----

export type Notification = {
  id: number;
  kind: "like" | "comment" | "reply" | "mention" | "follow" | "reaction" | "message" | "recommend" | "invite";
  review_id: number | null;
  emoji: string | null;
  read_at: string | null;
  created_at: string;
  actor: Author;
  review: { album_title: string; track_title: string | null } | null;
};

// Les messages ont déjà leur pastille et leur page : on ne les répète pas dans les notifications.
const MESSAGE_KINDS = "(message,recommend)";

export async function getNotifications(userId: string): Promise<Notification[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("*, actor:profiles!notifications_actor_id_fkey!inner(*), review:reviews(album_title, track_title)")
    .eq("user_id", userId)
    .not("kind", "in", MESSAGE_KINDS)
    .order("created_at", { ascending: false })
    .limit(60)
    .returns<(Omit<Notification, "actor"> & { actor: Profile })[]>();
  const blocked = await getBlockedIds();
  return (data ?? [])
    .filter((n) => !blocked.has((n as unknown as { actor_id: string }).actor_id))
    .map((n) => ({ ...n, actor: author(n.actor) }));
}

// Nombre de notifications et de messages pas encore lus, pour les pastilles du menu.
export const getUnreadCounts = cache(async (userId: string) => {
  const supabase = await createClient();
  const [notifs, messages] = await Promise.all([
    supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .not("kind", "in", MESSAGE_KINDS)
      .is("read_at", null),
    supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .is("read_at", null),
  ]);
  return { notifications: notifs.count ?? 0, messages: messages.count ?? 0 };
});

// ---- Amis et messages privés ----

// Les conversations et recommandations ne sont possibles qu'entre abonnés mutuels.
export async function getFriends(userId: string): Promise<(Author & { id: string })[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("follows")
    .select("follower_id, following_id")
    .or(`follower_id.eq.${userId},following_id.eq.${userId}`);
  const following = new Set((data ?? []).filter((f) => f.follower_id === userId).map((f) => f.following_id));
  const followedBy = new Set((data ?? []).filter((f) => f.following_id === userId).map((f) => f.follower_id));
  const ids = [...following].filter((id) => followedBy.has(id));
  if (!ids.length) return [];
  const { data: profiles } = await supabase.from("profiles").select("*").in("id", ids).order("display_name");
  return (profiles ?? []).map((p: Profile) => ({ id: p.id, ...author(p) }));
}

export async function areFriends(a: string, b: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("follows")
    .select("follower_id")
    .or(`and(follower_id.eq.${a},following_id.eq.${b}),and(follower_id.eq.${b},following_id.eq.${a})`);
  const follows = new Set((data ?? []).map((follow) => follow.follower_id));
  return follows.has(a) && follows.has(b);
}

export type Message = {
  id: number;
  sender_id: string;
  recipient_id: string;
  body: string;
  album_id: number | null;
  album_title: string | null;
  artist_name: string | null;
  cover_url: string | null;
  read_at: string | null;
  created_at: string;
};

export type Conversation = { friend: Author & { id: string }; last: Message; unread: number; muted: boolean };

// Les membres dont on a coupé les notifications de messages (aucun tant que le fichier 21 n'est pas exécuté).
export async function getMutedIds(userId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data } = await supabase.from("conversation_settings").select("friend_id").eq("user_id", userId).eq("muted", true);
  return new Set((data ?? []).map((row) => row.friend_id as string));
}

export async function getConversations(userId: string): Promise<Conversation[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("messages")
    .select("*")
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(500)
    .returns<Message[]>();
  const byFriend = new Map<string, { last: Message; unread: number }>();
  for (const m of data ?? []) {
    const other = m.sender_id === userId ? m.recipient_id : m.sender_id;
    const c = byFriend.get(other) ?? { last: m, unread: 0 };
    if (m.recipient_id === userId && !m.read_at) c.unread += 1;
    byFriend.set(other, c);
  }
  for (const id of await getBlockedIds()) byFriend.delete(id);
  if (!byFriend.size) return [];
  const [{ data: profiles }, muted] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .in("id", [...byFriend.keys()]),
    getMutedIds(userId),
  ]);
  return (profiles ?? [])
    .map((p: Profile) => ({ friend: { id: p.id, ...author(p) }, ...byFriend.get(p.id)!, muted: muted.has(p.id) }))
    .sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
}

export async function getThread(userId: string, otherId: string): Promise<Message[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("messages")
    .select("*")
    .or(`and(sender_id.eq.${userId},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${userId})`)
    // Les 300 plus récents, remis ensuite dans l'ordre : sinon une longue conversation s'arrêterait aux premiers.
    .order("created_at", { ascending: false })
    .limit(300)
    .returns<Message[]>();
  return (data ?? []).reverse();
}

// ---- Goûts en commun ----

export type SharedRating = {
  album_id: number;
  track_id: number | null;
  title: string;
  artist_name: string;
  cover_url: string | null;
  mine: number;
  theirs: number;
};

// Ce que deux membres ont noté tous les deux, et un pourcentage de goûts en commun :
// 100 % si toutes les notes sont identiques, 0 % si elles sont toujours opposées (1 contre 5).
export async function getSharedRatings(meId: string, otherId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select("*").in("user_id", [meId, otherId]).returns<RawReview[]>();
  const key = (r: RawReview) => `${r.album_id}-${r.track_id ?? ""}`;
  const mine = new Map((data ?? []).filter((r) => r.user_id === meId).map((r) => [key(r), r]));
  const shared: SharedRating[] = [];
  for (const r of data ?? []) {
    const m = r.user_id === otherId ? mine.get(key(r)) : undefined;
    if (!m) continue;
    shared.push({
      album_id: r.album_id,
      track_id: r.track_id ?? null,
      title: r.track_title ?? r.album_title,
      artist_name: r.artist_name,
      cover_url: r.cover_url,
      mine: m.rating,
      theirs: r.rating,
    });
  }
  const match = shared.length
    ? Math.round((shared.reduce((s, x) => s + (1 - Math.abs(x.mine - x.theirs) / 4), 0) / shared.length) * 100)
    : null;
  return { shared, match };
}

// ---- Pépite de la semaine ----

export type WeeklyAlbum = AlbumRef & { votes: number };

// Lundi de la semaine (en UTC, comme la base), au format AAAA-MM-JJ.
export function weekStart(offsetWeeks = 0): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) - 7 * offsetWeeks);
  return d.toISOString().slice(0, 10);
}

export function tally(rows: (AlbumRef & { created_at: string })[]): WeeklyAlbum[] {
  const byAlbum = new Map<number, WeeklyAlbum & { first: string }>();
  for (const r of rows) {
    const a = byAlbum.get(r.album_id) ?? { ...r, votes: 0, first: r.created_at };
    a.votes += 1;
    if (r.created_at < a.first) a.first = r.created_at;
    byAlbum.set(r.album_id, a);
  }
  // À égalité, l'album qui a reçu son premier vote le plus tôt passe devant.
  return [...byAlbum.values()]
    .sort((a, b) => b.votes - a.votes || a.first.localeCompare(b.first))
    .map((a) => ({
      album_id: a.album_id,
      album_title: a.album_title,
      artist_name: a.artist_name,
      cover_url: a.cover_url,
      votes: a.votes,
    }));
}

export async function getWeeklyPepite(meId?: string) {
  if (!hasSupabaseConfig) return { current: [], lastWinner: null, myVote: null };
  const supabase = await createClient();
  const [thisWeek, lastWeek] = await Promise.all([
    supabase.from("weekly_votes").select("*").eq("week", weekStart()),
    supabase.from("weekly_votes").select("*").eq("week", weekStart(1)),
  ]);
  const current = tally(thisWeek.data ?? []);
  const myVote: number | null = (thisWeek.data ?? []).find((v) => v.user_id === meId)?.album_id ?? null;
  return { current, lastWinner: tally(lastWeek.data ?? [])[0] ?? null, myVote };
}

// ---- Accueil et Explorer ----

export type Contributor = Author & { count: number };

// Les membres qui ont publié le plus d'avis.
export async function getTopContributors(limit = 3): Promise<Contributor[]> {
  if (!hasSupabaseConfig) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("user_id, hidden, profile:profiles!reviews_user_id_fkey!inner(username, display_name, avatar_url, is_demo)")
    .order("updated_at", { ascending: false })
    .limit(3000)
    .returns<{
      user_id: string;
      hidden?: boolean;
      profile: Pick<Profile, "username" | "display_name" | "avatar_url" | "is_demo">;
    }[]>();
  const byUser = new Map<string, Contributor>();
  for (const r of data ?? []) {
    if (r.hidden) continue;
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
  return [...byUser.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

export type Discussed = {
  album_id: number;
  album_title: string;
  artist_name: string;
  cover_url: string | null;
  track_id: number | null;
  track_title: string | null;
  comments: number;
  reviews: number;
};

// Les titres (ou albums) dont on parle le plus : avis + commentaires reçus.
export async function getMostDiscussed({ tracks, limit = 8 }: { tracks: boolean; limit?: number }): Promise<Discussed[]> {
  if (!hasSupabaseConfig) return [];
  return forVisitors(
    `discutes-${tracks ? "titres" : "albums"}-${limit}`,
    async () => filled(await loadMostDiscussed(tracks, limit)),
    [],
  );
}

async function loadMostDiscussed(tracks: boolean, limit: number): Promise<Discussed[]> {
  const supabase = await createClient();
  let query = supabase.from("reviews").select("*").order("updated_at", { ascending: false }).limit(2000);
  query = tracks ? query.not("track_id", "is", null) : query.is("track_id", null);
  const { data } = await query.returns<RawReview[]>();
  const reviews = (data ?? []).filter((r) => !r.hidden);
  if (!reviews.length) return [];
  const { data: comments } = await supabase
    .from("review_comments")
    .select("review_id")
    .in(
      "review_id",
      reviews.map((r) => r.id),
    );
  const countByReview = new Map<number, number>();
  for (const c of comments ?? []) countByReview.set(c.review_id, (countByReview.get(c.review_id) ?? 0) + 1);
  const byItem = new Map<number, Discussed>();
  for (const r of reviews) {
    const key = tracks ? r.track_id! : r.album_id;
    const item = byItem.get(key) ?? {
      album_id: r.album_id,
      album_title: r.album_title,
      artist_name: r.artist_name,
      cover_url: r.cover_url,
      track_id: r.track_id ?? null,
      track_title: r.track_title ?? null,
      comments: 0,
      reviews: 0,
    };
    item.reviews += 1;
    item.comments += countByReview.get(r.id) ?? 0;
    byItem.set(key, item);
  }
  return [...byItem.values()]
    .sort((a, b) => b.comments - a.comments || b.reviews - a.reviews)
    .slice(0, limit);
}

// Compte les avis dans la liste des musiques notées : colonne 0 = album, 1 = titre.
export function countReviews(rated: [number, number | null][], column: 0 | 1, ids: number[]): Map<number, number> {
  const wanted = new Set(ids);
  const counts = new Map<number, number>();
  for (const row of rated) {
    const id = row[column];
    if (id !== null && wanted.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

// Nombre d'avis Pépite par album, pour une liste d'albums.
export async function getReviewCounts(albumIds: number[]): Promise<Map<number, number>> {
  const counts = new Map<number, number>();
  if (!hasSupabaseConfig || !albumIds.length) return counts;
  if (await isVisitor()) {
    const rated = await getReviewedMusic();
    if (rated) return countReviews(rated, 0, albumIds);
  }
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select("album_id").in("album_id", albumIds);
  for (const r of data ?? []) counts.set(r.album_id, (counts.get(r.album_id) ?? 0) + 1);
  return counts;
}

// Membres à suivre pour un nouveau venu : les plus actifs, en priorité ceux qui aiment les mêmes genres.
export async function getSuggestedMembers(me: Profile, limit = 8) {
  if (!hasSupabaseConfig) return [];
  const supabase = await createClient();
  const [top, { data: follows }] = await Promise.all([
    getTopContributors(40),
    supabase.from("follows").select("following_id").eq("follower_id", me.id),
  ]);
  const followed = new Set((follows ?? []).map((f) => f.following_id as string));
  const blocked = await getBlockedIds();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .in(
      "username",
      top.map((c) => c.username),
    );
  const byName = new Map(((profiles ?? []) as Profile[]).map((p) => [p.username, p]));
  const mine = new Set(me.favorite_genres ?? []);
  const members = [];
  for (const c of top) {
    const profile = byName.get(c.username);
    if (!profile || profile.id === me.id || followed.has(profile.id) || blocked.has(profile.id)) continue;
    members.push({
      id: profile.id,
      username: c.username,
      display_name: c.display_name,
      avatar_url: c.avatar_url,
      is_demo: c.is_demo,
      bio: profile.bio,
      count: c.count,
      shared: (profile.favorite_genres ?? []).filter((g) => mine.has(g)).length,
    });
  }
  return members.sort((a, b) => b.shared - a.shared || b.count - a.count).slice(0, limit);
}

// Membres bloqués, pour la page Réglages > Membres bloqués.
export async function getBlockedMembers(): Promise<(Author & { id: string })[]> {
  const ids = [...(await getBlockedIds())];
  if (!ids.length) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").in("id", ids);
  return ((data ?? []) as Profile[]).map((p) => ({ id: p.id, ...author(p) }));
}

// Nombre d'avis Pépite par titre, pour une liste de titres.
export async function getTrackReviewCounts(trackIds: number[]): Promise<Map<number, number>> {
  const counts = new Map<number, number>();
  if (!hasSupabaseConfig || !trackIds.length) return counts;
  if (await isVisitor()) {
    const rated = await getReviewedMusic();
    if (rated) return countReviews(rated, 1, trackIds);
  }
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select("track_id").in("track_id", trackIds);
  for (const r of data ?? []) counts.set(r.track_id, (counts.get(r.track_id) ?? 0) + 1);
  return counts;
}

// Les personnes qu'un membre a fait venir avec son lien d'invitation (fichier SQL 11).
export async function getMyReferrals(meId: string): Promise<Author[]> {
  if (!hasSupabaseConfig) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("referrals")
    .select("invited_id, created_at, invited:profiles!referrals_invited_id_fkey(*)")
    .eq("inviter_id", meId)
    .order("created_at", { ascending: false })
    .returns<{ invited: Profile }[]>();
  return (data ?? []).filter((r) => r.invited).map((r) => author(r.invited));
}

// Note moyenne et nombre de notes d'un album (avis sur l'album entier) ou d'un titre,
// sans les avis masqués par la modération. Pour les descriptions Google et les étoiles
// dans les résultats de recherche.
// Les mêmes avis que la page, déjà lus : aucune requête de plus.
export async function getRatingSummary(
  target: { albumId: number } | { trackId: number },
): Promise<{ average: number; count: number }> {
  const reviews = await ("trackId" in target ? getTrackReviews(target.trackId) : getAlbumReviews(target.albumId));
  const count = reviews.length;
  return { count, average: count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0 };
}
