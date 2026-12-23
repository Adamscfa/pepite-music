// Ajouté par l'appli à chaque page de Pépite, avant le site. Il apporte ce qui manque à une
// fenêtre d'appli par rapport à un navigateur : partager, enregistrer des images ou des vidéos, copier,
// et recevoir des notifications.
(() => {
  const appli = window.PepiteAndroid;
  if (!appli || window !== window.top) return;

  // Le site sait ainsi qu'il est déjà installé, et ne propose plus de l'installer.
  Object.defineProperty(navigator, "standalone", { value: true, configurable: true });

  const MORCEAU = 384 * 1024; // multiple de 3 : les morceaux base64 se suivent sans remplissage
  const attente = new Map();
  let dernier = 0;

  appli.onmessage = (event) => {
    const { id, ok, valeur } = JSON.parse(event.data);
    const promesse = attente.get(id);
    attente.delete(id);
    if (ok) promesse?.resolve(valeur);
    else promesse?.reject(new DOMException("Échec dans l'appli", "DataError"));
  };

  const base64 = (blob) =>
    new Promise((resolve, reject) => {
      const lecteur = new FileReader();
      lecteur.onload = () => resolve(String(lecteur.result).split(",")[1] ?? "");
      lecteur.onerror = () => reject(lecteur.error);
      lecteur.readAsDataURL(blob);
    });

  function demande() {
    const id = ++dernier;
    const fin = new Promise((resolve, reject) => attente.set(id, { resolve, reject }));
    return { fin, dire: (message) => appli.postMessage(JSON.stringify({ id, ...message })) };
  }

  async function envoyer(action, { files = [], title = "", text = "", url = "" }) {
    const { fin, dire } = demande();
    dire({ etape: "debut", action, title, text, url });
    for (const file of files) {
      dire({ etape: "fichier", nom: file.name, type: file.type });
      for (let i = 0; i < file.size; i += MORCEAU) {
        dire({ etape: "morceau", donnees: await base64(file.slice(i, i + MORCEAU)) });
      }
    }
    dire({ etape: "fin" });
    return fin;
  }

  const partageable = (data) =>
    Boolean(data) && (data.files ? data.files.length > 0 : Boolean(data.title || data.text || data.url));
  navigator.canShare = partageable;
  navigator.share = (data) =>
    partageable(data)
      ? envoyer("partager", {
          files: [...(data.files ?? [])],
          title: data.title,
          text: data.text,
          url: data.url && new URL(data.url, location.href).href,
        })
      : Promise.reject(new TypeError("Rien à partager"));

  // Le bouton « Copier » du site : le navigateur intégré le refuse, Android le fait.
  navigator.clipboard.writeText = (texte) => envoyer("copier", { text: String(texte) });

  async function enregistrer(lien) {
    const nom = lien.download || "pepite";
    try {
      const reponse = await fetch(lien.href);
      if (!reponse.ok) throw new Error(String(reponse.status));
      const blob = await reponse.blob();
      await envoyer("enregistrer", { files: [new File([blob], nom, { type: blob.type })] });
    } catch {
      appli.postMessage(JSON.stringify({ id: 0, etape: "echec" }));
    }
  }

  document.addEventListener(
    "click",
    (event) => {
      const lien = event.target instanceof Element && event.target.closest("a[download]");
      if (!lien) return;
      event.preventDefault();
      void enregistrer(lien);
    },
    true,
  );
  // Un lien créé par le code sans être dans la page ne passe pas par l'écouteur ci-dessus.
  const clic = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute("download") && !this.isConnected) void enregistrer(this);
    else clic.call(this);
  };

  // ---- Notifications ----
  // Le site parle aux notifications d'un navigateur (components/usePush.ts). Voici les mêmes
  // commandes, reliées à l'appli : les boutons et les réglages du site marchent sans changement.
  const APPAREIL = "https://fcm.googleapis.com/pepite-app/"; // reconnu par lib/push-app.ts

  function notifications(quoi) {
    const { fin, dire } = demande();
    dire({ etape: "notifications", quoi });
    return fin;
  }

  let permission = "default";
  async function lirePermission() {
    const nouvelle = await notifications("etat");
    if (nouvelle === permission) return;
    permission = nouvelle;
    window.dispatchEvent(new Event("pepite-notifs-change"));
  }
  void lirePermission();
  // Le membre a pu changer l'autorisation dans les réglages du téléphone.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void lirePermission();
  });

  const abonnement = (jeton) => ({
    endpoint: APPAREIL + jeton,
    options: { applicationServerKey: null, userVisibleOnly: true },
    toJSON: () => ({ endpoint: APPAREIL + jeton, keys: { p256dh: "application", auth: "application" } }),
    unsubscribe: async () => {
      await notifications("desabonner");
      return true;
    },
  });
  const gestionnaire = {
    getSubscription: async () => {
      const jeton = await notifications("jeton");
      return jeton ? abonnement(jeton) : null;
    },
    subscribe: async () => abonnement(await notifications("abonner")),
  };

  window.Notification = class {
    static get permission() {
      return permission;
    }
    static async requestPermission() {
      permission = await notifications("permission");
      return permission;
    }
  };
  window.PushManager = class {};
  Object.defineProperty(ServiceWorkerRegistration.prototype, "pushManager", { get: () => gestionnaire, configurable: true });
})();
