import "server-only";

// Mémoire commune à tous les visiteurs, pour ne pas redemander sans cesse la même chose à
// Supabase (le forfait limite le trafic). Elle vit dans le cache de Cloudflare et, à
// l'intérieur d'un même serveur, dans une petite Map.
// À n'utiliser QUE pour des données publiques, lues sans la session d'un membre.

type Entry = { until: number; json: string };

const MAX_ENTRIES = 200;
const memory = new Map<string, Entry>();

function remember(key: string, entry: Entry) {
  memory.delete(key);
  memory.set(key, entry);
  if (memory.size > MAX_ENTRIES) memory.delete(memory.keys().next().value!);
}

// Le cache de Cloudflare n'existe pas sur l'ordinateur de développement : on s'en passe.
const edge = () => (globalThis as { caches?: { default?: Cache } }).caches?.default;
// Adresse interne servant seulement d'étiquette. Changer « v1 » si la forme des données change.
const address = (key: string) => `https://pepite-music.com/__memoire/v1/${encodeURIComponent(key)}`;

// Rend la valeur gardée, ou la charge. « null » veut dire « échec » : rien n'est gardé.
export async function shared<T>(key: string, seconds: number, load: () => Promise<T | null>): Promise<T | null> {
  const local = memory.get(key);
  if (local && local.until > Date.now()) return JSON.parse(local.json) as T;

  const store = edge();
  try {
    const hit = await store?.match(address(key));
    if (hit) {
      const entry = (await hit.json()) as Entry;
      if (entry.until > Date.now()) {
        remember(key, entry);
        return JSON.parse(entry.json) as T;
      }
    }
  } catch (error) {
    console.error("Lecture de la mémoire commune impossible :", error);
  }

  const value = await load();
  if (value === null) return null;
  const entry = { until: Date.now() + seconds * 1000, json: JSON.stringify(value) };
  remember(key, entry);
  try {
    await store?.put(
      address(key),
      new Response(JSON.stringify(entry), {
        headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${seconds}` },
      }),
    );
  } catch (error) {
    console.error("Écriture de la mémoire commune impossible :", error);
  }
  return value;
}

const reserveKey = (key: string) => `reserve:${key}`;

// Garde une bonne réponse en réserve pendant 3 jours, réécrite au plus une fois par heure.
export async function keepInReserve(key: string, value: unknown) {
  const name = reserveKey(key);
  const days = 3 * 24 * 3600;
  const local = memory.get(name);
  if (local && local.until - Date.now() > (days - 3600) * 1000) return;
  const entry = { until: Date.now() + days * 1000, json: JSON.stringify(value) };
  remember(name, entry);
  try {
    await edge()?.put(
      address(name),
      new Response(JSON.stringify(entry), {
        headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${days}` },
      }),
    );
  } catch (error) {
    console.error("Écriture de la réserve impossible :", error);
  }
}

// La dernière bonne réponse gardée, ou null.
export const fromReserve = <T>(key: string) => shared<T>(reserveKey(key), 0, async () => null);
