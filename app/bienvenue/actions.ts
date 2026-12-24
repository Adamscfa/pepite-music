"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/data";
import { getArtistFavorites, getGenres } from "@/lib/deezer";
import { parseArtists } from "./artists";
import { createClient } from "@/lib/supabase/server";

// Étape 1 : les artistes que la personne écoute (10 au plus). Leurs genres remplissent
// « favorite_genres », qui sert à suggérer des membres et des albums.
export async function saveArtists(formData: FormData) {
  const me = await getCurrentProfile();
  if (!me) redirect("/connexion");
  const ids = parseArtists(formData.getAll("artiste").join(","));
  if (!ids.length) redirect("/bienvenue?etape=2");

  const [artists, known] = await Promise.all([Promise.all(ids.map((id) => getArtistFavorites(id))), getGenres()]);
  const count = new Map<number, number>();
  for (const genre of artists.flatMap((a) => a.genres)) {
    if (known.some((g) => g.id === genre)) count.set(genre, (count.get(genre) ?? 0) + 1);
  }
  const genres = [...count].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([genre]) => genre);
  if (genres.length) {
    const supabase = await createClient();
    await supabase.from("profiles").update({ favorite_genres: genres }).eq("id", me.id);
  }
  redirect(`/bienvenue?etape=2&artistes=${ids.join(",")}`);
}

// Fin du premier pas : on ne le reproposera plus.
export async function finishOnboarding() {
  const me = await getCurrentProfile();
  if (!me) redirect("/connexion");
  const supabase = await createClient();
  await supabase.from("profiles").update({ onboarded: true }).eq("id", me.id);
  revalidatePath("/", "layout");
  redirect("/");
}
