// Le son de Pépite, joué pour un message comme pour une notification.
const FILE = "/sons/nouveaute.mp3";

const KEY = "pepite-sons";
const CHANGED = "pepite-sons-change";

let context: AudioContext | null = null;
let audio: AudioBuffer | null = null;
let loading: Promise<void> | null = null;

// Le choix est gardé sur cet appareil. Sans choix, les sons sont activés.
export function soundsOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "non";
  } catch {
    return true;
  }
}

export function setSoundsOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "oui" : "non");
  } catch {
    // Navigation privée : le choix ne peut pas être gardé.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function onSoundsChange(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", listener);
  };
}

// Le fichier (10 Ko) n'est chargé qu'une fois ; en cas d'échec, on réessaie au geste suivant.
async function load(ctx: AudioContext) {
  const response = await fetch(FILE);
  if (!response.ok) throw new Error(`Son introuvable (${response.status})`);
  audio = await ctx.decodeAudioData(await response.arrayBuffer());
}

// Les navigateurs refusent tout son avant un premier geste sur la page :
// à appeler pendant un toucher, un clic ou une touche.
export async function unlockSounds() {
  try {
    context ??= new AudioContext();
    if (context.state !== "running") await context.resume();
    if (!audio) await (loading ??= load(context));
  } catch {
    // Appareil sans son : le reste du site marche pareil.
  } finally {
    loading = null;
  }
}

export function soundsReady(): boolean {
  return context?.state === "running" && audio !== null;
}

export function playSound() {
  if (!context || !audio || context.state !== "running") return;
  const source = context.createBufferSource();
  source.buffer = audio;
  source.connect(context.destination);
  source.start();
}
