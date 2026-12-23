// Pépite : programme qui tourne en arrière-plan sur le téléphone.
// Il affiche les notifications et ouvre la bonne page quand on touche l'une d'elles.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Demande à une page ouverte de jouer le son de Pépite. Sans réponse rapide, c'est non.
function askForSound(page) {
  return new Promise((done) => {
    const { port1, port2 } = new MessageChannel();
    const timer = setTimeout(() => done(false), 500);
    port1.onmessage = (event) => {
      clearTimeout(timer);
      done(event.data === true);
    };
    page.postMessage("pepite-son", [port2]);
  });
}

// Faut-il une notification muette ? Oui si Pépite est à l'écran : la page joue déjà son propre son.
// Sur ordinateur, oui aussi si un onglet caché peut jouer le son de Pépite à la place du système.
// Pas sur téléphone : une notification muette risquerait de ne plus s'afficher en haut de l'écran.
async function staysSilent() {
  const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  if (pages.some((page) => page.visibilityState === "visible")) return true;
  if (/android|iphone|ipad|ipod/i.test(self.navigator.userAgent)) return false;
  for (const page of pages.slice(0, 3)) if (await askForSound(page)) return true;
  return false;
}

// Le site envoie un simple « réveil » : on lui demande ce qu'il y a de neuf.
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let news = { title: "Pépite Music", body: "Du nouveau t'attend sur Pépite Music.", url: "/" };
      try {
        const res = await fetch("/api/push/latest", { credentials: "include", cache: "no-store" });
        if (res.ok) news = await res.json();
      } catch {
        // Pas de réseau : on garde le message par défaut.
      }
      await self.registration.showNotification(news.title, {
        body: news.body,
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-96.png",
        tag: news.tag,
        renotify: Boolean(news.tag),
        silent: await staysSilent(),
        data: { url: news.url || "/" },
      });
    })(),
  );
});

// Toucher la notification : on ouvre (ou on réutilise) un onglet Pépite sur la bonne page.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const tab of tabs) {
        if (new URL(tab.url).origin === self.location.origin && "focus" in tab) {
          await tab.navigate(url).catch(() => {});
          return tab.focus();
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
