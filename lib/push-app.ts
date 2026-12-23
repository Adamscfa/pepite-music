import "server-only";

// Notifications de l'application Android, envoyées par Firebase (Google).
// Comme pour le site, on envoie un simple « réveil » : l'appli demande ensuite elle-même
// à /api/push/latest ce qu'il y a de neuf. Rien de privé ne passe par Firebase.
//
// À mettre dans Cloudflare, type Secret : FIREBASE_SERVICE_ACCOUNT, le contenu complet du
// fichier de clé téléchargé dans Firebase (voir android/LISEZ-MOI.md).

// L'appli enregistre son appareil avec cette adresse, suivie de son jeton (voir android/…/pont.js).
const APP_ENDPOINT = "https://fcm.googleapis.com/pepite-app/";

type Account = { project_id: string; client_email: string; private_key: string };

export const isAppEndpoint = (endpoint: string) => endpoint.startsWith(APP_ENDPOINT);

function readAccount(): Account | null {
  try {
    const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT ?? "") as Partial<Account>;
    return account.project_id && account.client_email && account.private_key ? (account as Account) : null;
  } catch {
    return null;
  }
}

export const hasAppPush = () => readAccount() !== null;

// Laissez-passer d'une heure, demandé à Google avec la clé secrète puis réutilisé.
let pass: { value: string; until: number } | null = null;
async function accessToken(account: Account): Promise<string> {
  if (pass && pass.until > Date.now()) return pass.value;
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${part({ alg: "RS256", typ: "JWT" })}.${part({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const der = Buffer.from(account.private_key.replace(/-----[^-]+-----|\s/g, ""), "base64");
  const how = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("pkcs8", der, how, false, ["sign"]);
  const signature = await crypto.subtle.sign(how, key, new TextEncoder().encode(unsigned));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${Buffer.from(signature).toString("base64url")}`,
    }),
  });
  if (!res.ok) throw new Error(`Clé Firebase refusée (${res.status}) : ${await res.text()}`);
  const { access_token, expires_in } = (await res.json()) as { access_token: string; expires_in: number };
  pass = { value: access_token, until: Date.now() + (expires_in - 300) * 1000 };
  return access_token;
}

// Réveille un appareil. Même réponse qu'un service Web Push : 404 si l'appli a été désinstallée.
export async function wakeUpApp(endpoint: string): Promise<Response> {
  const account = readAccount();
  if (!account) throw new Error("FIREBASE_SERVICE_ACCOUNT absent ou incomplet");
  return fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken(account)}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        token: endpoint.slice(APP_ENDPOINT.length),
        data: { reveil: "1" },
        android: { priority: "HIGH", ttl: "86400s" },
      },
    }),
  });
}
