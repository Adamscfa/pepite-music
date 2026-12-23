import "server-only";
import { hasAppPush, isAppEndpoint, wakeUpApp } from "./push-app";
import { siteUrl } from "./site";
import type { createClient } from "./supabase/server";

// Notifications sur le téléphone (Web Push), sans bibliothèque en plus.
// On envoie un simple « réveil » sans contenu : l'appli demande ensuite elle-même
// au site ce qu'il y a de neuf (/api/push/latest). Rien de privé ne transite donc
// par les serveurs de Google, Apple ou Mozilla.
//
// Clés à mettre dans Cloudflare (voir le README) :
// NEXT_PUBLIC_VAPID_PUBLIC_KEY et VAPID_PRIVATE_KEY.
const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY ?? "";
const SUBJECT = process.env.VAPID_SUBJECT ?? siteUrl;

const hasWebPush = Boolean(PUBLIC_KEY && PRIVATE_KEY);
export const hasPush = hasWebPush || hasAppPush();

// Cet appareil peut-il être prévenu ? L'application Android et les navigateurs n'ont pas la même clé.
export const canWake = (endpoint: string) => (isAppEndpoint(endpoint) ? hasAppPush() : hasWebPush);

type Supabase = Awaited<ReturnType<typeof createClient>>;

// « crypto.subtle » et non « node:crypto » : le sign() de Cloudflare refuse une clé déjà préparée.
let key: CryptoKey | null = null;
async function privateKey(): Promise<CryptoKey> {
  if (key) return key;
  const pub = Buffer.from(PUBLIC_KEY, "base64url"); // 65 octets : 0x04, puis x et y
  key = await crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      d: PRIVATE_KEY,
      x: pub.subarray(1, 33).toString("base64url"),
      y: pub.subarray(33, 65).toString("base64url"),
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  return key;
}

// Signature « VAPID » : prouve au service de notifications que c'est bien Pépite qui envoie.
async function authorization(endpoint: string): Promise<string> {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const head = part({ typ: "JWT", alg: "ES256" });
  const body = part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: SUBJECT,
  });
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    await privateKey(),
    new TextEncoder().encode(`${head}.${body}`),
  );
  return `vapid t=${head}.${body}.${Buffer.from(signature).toString("base64url")}, k=${PUBLIC_KEY}`;
}

// Vrai si la clé secrète et la clé publique viennent bien de la même création.
export async function keysMatch(): Promise<boolean> {
  try {
    const curve = { name: "ECDSA", namedCurve: "P-256" };
    const how = { name: "ECDSA", hash: "SHA-256" };
    const sample = new TextEncoder().encode("pepite");
    const publicKey = await crypto.subtle.importKey("raw", Buffer.from(PUBLIC_KEY, "base64url"), curve, false, ["verify"]);
    return await crypto.subtle.verify(how, publicKey, await crypto.subtle.sign(how, await privateKey(), sample), sample);
  } catch {
    return false;
  }
}

// Envoie un « réveil » à ces appareils. Ceux qui n'existent plus sont signalés à forget().
export async function wakeUp(endpoints: string[], forget: (endpoint: string) => PromiseLike<unknown>) {
  let refused: number | null = null;
  let sent = 0;
  let gone = 0;
  // Par petits groupes, pour ne pas tout lancer d'un coup.
  const reachable = endpoints.filter(canWake);
  for (let i = 0; i < reachable.length; i += 20) {
    await Promise.all(
      reachable.slice(i, i + 20).map(async (endpoint) => {
        try {
          const res = isAppEndpoint(endpoint)
            ? await wakeUpApp(endpoint)
            : await fetch(endpoint, {
                method: "POST",
                headers: { TTL: "86400", Urgency: "high", Authorization: await authorization(endpoint), "Content-Length": "0" },
              });
          // 404 / 410 : l'appareil s'est désabonné, on l'oublie.
          if (res.status === 404 || res.status === 410) {
            gone += 1;
            await forget(endpoint);
          } else if (res.ok) sent += 1;
          else {
            refused = res.status;
            console.error(`Notification refusée (${res.status}) : ${await res.text()}`);
          }
        } catch (error) {
          console.error("Notification impossible à envoyer", error);
        }
      }),
    );
  }
  return { sent, gone, refused };
}

// Réveille les appareils de ces membres. La base ne donne leurs adresses que si
// le membre connecté vient de leur envoyer un message ou une notification.
export async function pushTo(supabase: Supabase, userIds: (string | null | undefined)[]) {
  if (!hasPush) return;
  const targets = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
  for (const target of targets) {
    const { data } = await supabase.rpc("push_targets", { target });
    const endpoints = ((data ?? []) as { endpoint: string }[]).map((d) => d.endpoint);
    await wakeUp(endpoints, (endpoint) => supabase.rpc("forget_push", { old_endpoint: endpoint }));
  }
}
