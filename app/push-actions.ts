"use server";

import { getCurrentProfile } from "@/lib/data";
import { canWake, keysMatch, wakeUp } from "@/lib/push";
import { isAppEndpoint } from "@/lib/push-app";
import { createClient } from "@/lib/supabase/server";

type Subscription = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

// Enregistre l'appareil pour recevoir les notifications.
export async function savePushSubscription(sub: Subscription): Promise<{ ok: boolean }> {
  const me = await getCurrentProfile();
  const endpoint = sub.endpoint ?? "";
  if (!me || !endpoint.startsWith("https://") || !sub.keys?.p256dh || !sub.keys.auth) return { ok: false };
  const supabase = await createClient();
  // Le même téléphone a pu servir à un autre compte : on repart de zéro pour cet appareil.
  await supabase.rpc("forget_push", { old_endpoint: endpoint });
  const { error } = await supabase
    .from("push_subscriptions")
    .insert({ endpoint, user_id: me.id, p256dh: sub.keys.p256dh, auth: sub.keys.auth });
  return { ok: !error };
}

// Envoie une vraie notification à cet appareil, après quelques secondes pour laisser le temps
// de sortir de Pépite. En cas d'échec, « problem » dit exactement ce qui bloque.
export async function testPush(endpoint: string): Promise<{ problem?: string }> {
  const me = await getCurrentProfile();
  if (!me) return { problem: "compte" };
  const app = isAppEndpoint(String(endpoint));
  if (!canWake(String(endpoint))) return { problem: app ? "cle-firebase-absente" : "cle-secrete-absente" };
  if (!app && !(await keysMatch())) return { problem: "cles-differentes" };
  const supabase = await createClient();
  const { data } = await supabase
    .from("push_subscriptions")
    .select("endpoint")
    .eq("endpoint", String(endpoint))
    .eq("user_id", me.id)
    .maybeSingle();
  if (!data) return { problem: "appareil-inconnu" };
  await new Promise((done) => setTimeout(done, 6000));
  const { sent, gone, refused } = await wakeUp([data.endpoint], (old) => supabase.rpc("forget_push", { old_endpoint: old }));
  if (sent) return {};
  return { problem: gone ? "appareil-desabonne" : `refus-${refused ?? "reseau"}` };
}

export async function removePushSubscription(endpoint: string) {
  const me = await getCurrentProfile();
  if (!me) return;
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", me.id);
}
