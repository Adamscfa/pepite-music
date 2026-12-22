import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseKey, supabaseUrl } from "./config";

// Un nouveau client par requête : il lit et écrit les cookies de session.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Appelé depuis un Server Component : le proxy rafraîchit déjà la session.
        }
      },
    },
  });
}

// Vrai si personne n'est connecté (visiteur ou robot) : aucun cookie de session Supabase.
export async function isVisitor(): Promise<boolean> {
  const cookieStore = await cookies();
  return !cookieStore.getAll().some(({ name }) => name.startsWith("sb-") && name.includes("auth-token"));
}
