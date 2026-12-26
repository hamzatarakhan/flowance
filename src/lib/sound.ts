// Short sounds for what the user does, cut from the brand folder into public/sounds.
// Web Audio, so an iPhone's silent switch mutes them like any app.

export type Sound = "tap" | "tick" | "bubble" | "air" | "money";

// the files peak at -6 dB; these are set by ear on a phone speaker, where quiet clicks vanish
const VOLUME: Record<Sound, number> = { tap: 1, tick: 1.9, bubble: 1.4, air: 0.8, money: 0.9 };

export const soundOn = () => localStorage.getItem("fsound") !== "off";
export const setSound = (on: boolean) => localStorage.setItem("fsound", on ? "on" : "off");

let ctx: AudioContext | undefined;
let last = 0;
const loaded = new Map<Sound, Promise<AudioBuffer>>();

/** Must first run inside a tap: a phone only lets a page start audio from one. */
function wake() {
  if (!ctx) {
    ctx = new AudioContext();
    // an iPhone stays mute until something has been started from inside the tap itself
    const silent = ctx.createBufferSource();
    silent.buffer = ctx.createBuffer(1, 1, 22050);
    silent.connect(ctx.destination);
    silent.start();
  }
  void ctx.resume();
  return ctx;
}

export async function play(name: Sound) {
  if (!soundOn()) return;
  last = performance.now();
  await emit(wake(), name, VOLUME[name]);
}

function load(audio: AudioContext, name: Sound) {
  let buffer = loaded.get(name);
  if (!buffer) {
    buffer = fetch(`/sounds/${name}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((b) => audio.decodeAudioData(b));
    loaded.set(name, buffer);
    buffer.catch(() => loaded.delete(name)); // offline the first time: try again next time
  }
  return buffer;
}

async function emit(audio: AudioContext, name: Sound, volume: number) {
  const buffer = await load(audio, name).catch(() => null);
  if (!buffer) return;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const gain = audio.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(audio.destination);
  source.start();
}

/** Which sound a press makes. The microphone buttons make none. */
function soundFor(el: Element): Sound | null {
  if (el.closest(".orb, .quickadd-mic")) return null;
  if (el.closest(".lv-chk, button.in-row")) return "bubble";
  if (el.closest(".nav-tab, .sec-tabs, .set-seg, .period-tabs, .in-dots, .in-legend"))
    return "tick";
  if (el.closest(".quickadd-fab, .quick-actions button, .set-row, .swipe-del")) return "air";
  return el.closest("button, [role='button'], [role='tab']") ? "tap" : null;
}

if (typeof document !== "undefined") {
  document.addEventListener(
    "click",
    (e) => {
      // let go of the audio before the microphone opens
      if (e.target instanceof Element && e.target.closest(".orb, .quickadd-mic")) {
        void ctx?.suspend();
        return;
      }
      const name = e.target instanceof Element ? soundFor(e.target) : null;
      if (!name || !soundOn()) return;
      wake();
      const at = performance.now();
      // one sound per press: what the press did (a saved expense) speaks instead of the button
      setTimeout(() => last < at && void play(name));
    },
    true,
  );
  // a finger lifting is enough to open the audio, so a dragged slider can count
  document.addEventListener(
    "touchend",
    (e) => {
      if (e.target instanceof Element && e.target.closest(".orb, .quickadd-mic")) return;
      if (soundOn()) wake();
    },
    { capture: true, passive: true },
  );
  // the salary slider: money sounds when the finger lifts on a bigger number than it started on
  let was = 0;
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.target instanceof HTMLInputElement && e.target.type === "range") was = +e.target.value;
    },
    true,
  );
  document.addEventListener(
    "change",
    (e) => {
      const el = e.target;
      if (el instanceof HTMLInputElement && el.type === "range" && +el.value > was)
        void play("money");
    },
    true,
  );
  window.addEventListener("flowance:sound", (e) => void play((e as CustomEvent<Sound>).detail));
}
