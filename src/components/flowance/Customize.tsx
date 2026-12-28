/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  Check,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Layers,
  Moon,
  Palette,
  Square,
  RotateCcw,
  Sun,
  SunMoon,
  Image as Sky,
  Type,
  type LucideIcon,
} from "lucide-react";

import { BudgetCard } from "@/components/flowance/BudgetCard";
import { PageHeader } from "@/components/flowance/PageHeader";
import { StickyBar } from "@/components/flowance/StickyBar";
import { readable } from "@/core/colour";
import { move } from "@/core/layout";
import { PAGES, useLayout, type PageId } from "@/lib/layout";

const w = () => window as any;
const root = () => document.documentElement;

const ACCENTS = [
  ["blue", "أزرق", "#3f6fd8"],
  ["violet", "بنفسجي", "#7656e8"],
  ["teal", "تركواز", "#0e8f8c"],
  ["green", "أخضر", "#2c8f55"],
  ["orange", "برتقالي", "#c8651f"],
  ["pink", "زهري", "#c94a78"],
] as const;

const CARDS = [
  ["solid", "ملوّن"],
  ["waves", "موجات"],
  ["night", "ليلي"],
  ["glass", "زجاجي"],
  ["plain", "سادة"],
] as const;
const CARD_COLOURS = [
  ["app", "لون التطبيق", "var(--pick, #3f6fd8)"],
  ...ACCENTS,
  ["black", "أسود", "#2b3445"],
] as const;
// the gradient's shape, its two colours, and what is drawn over it
const SKIES = [
  ["glow", "ضو"],
  ["fade", "من فوق"],
  ["corners", "قطري"],
  ["blobs", "هالات"],
  ["bottom", "من تحت"],
  ["center", "من النص"],
  ["aurora", "شفق"],
  ["rings", "دوائر"],
] as const;
const SKY_COLOURS = [
  ["app", "لون التطبيق", "var(--pick, #3f6fd8)"],
  ["sea", "بحر", "linear-gradient(135deg, #2f7cf6, #12b5a5)"],
  ["lilac", "ليلك", "linear-gradient(135deg, #7656e8, #d4508c)"],
  ["sunset", "غروب", "linear-gradient(135deg, #e07a24, #c94a78)"],
  ["forest", "غابة", "linear-gradient(135deg, #2c8f55, #0e8f8c)"],
] as const;
const NAV_SHAPES = [
  ["float", "عايم"],
  ["dock", "ملزوق"],
  ["capsule", "كبسولة"],
  ["split", "منفصلة"],
] as const;
const CARD_DESIGNS = [
  ["classic", "كلاسيك"],
  ["ring", "دائرة"],
  ["split", "ميزان"],
  ["daily", "اليومي"],
  ["compact", "مختصر"],
  ["rings", "حلقات"],
  ["gauge", "عدّاد"],
  ["week", "أسبوعك"],
  ["sum", "الحسبة"],
  ["tank", "خزان"],
] as const;
const CARD_PARTS = [
  ["daily", "كم بتقدر تصرف باليوم"],
  ["bar", "خط الصرف"],
  ["boxes", "خانتين اليوم واللي عليك"],
] as const;

/** A circle for each colour, the picked one ticked, and one that opens the phone's own picker. */
function Colours({
  label,
  picked,
  options,
  onPick,
}: {
  label: string;
  picked: string;
  options: readonly (readonly [string, string, string])[];
  onPick: (key: string) => void;
}) {
  return (
    <div className="set-accents" role="group" aria-label={label}>
      {options.map(([key, name, colour]) => (
        <button type="button" key={key} aria-pressed={picked === key} onClick={() => onPick(key)}>
          <i style={{ "--c": colour } as CSSProperties} aria-hidden="true">
            <Check />
          </i>
          {name}
        </button>
      ))}
      <label data-on={picked.startsWith("#")}>
        <i
          style={
            {
              "--c": picked.startsWith("#")
                ? picked
                : "conic-gradient(#e5484d, #e5a000, #30a46c, #0090ff, #8e4ec6, #e5484d)",
            } as CSSProperties
          }
          aria-hidden="true"
        >
          <Check />
        </i>
        أي لون
        {/* left to itself, so the picker isn't moved while the finger is on it */}
        <input
          type="color"
          aria-label={label + ": أي لون"}
          defaultValue={picked.startsWith("#") ? picked : "#3f6fd8"}
          onChange={(e) => onPick(readable(e.target.value))}
        />
      </label>
    </div>
  );
}

/** A colour by its name, or one of the user's own, which the stylesheet reads from a variable. */
function paint(name: "accent" | "cardc" | "skyc", value: string) {
  const custom = { accent: "--pick", cardc: "--card-custom", skyc: "--sky-custom" }[name];
  root().style.removeProperty(custom);
  if (value === DEFAULTS[name]) {
    delete root().dataset[name];
    localStorage.removeItem("f" + name);
    return;
  }
  if (value.startsWith("#")) root().style.setProperty(custom, value);
  root().dataset[name] = value.startsWith("#") ? "custom" : value;
  localStorage.setItem("f" + name, value);
}

/** Corners, from nearly square to rounder than it came; under 1, the pills square off too. */
function corners(r: number) {
  const { style } = root();
  style.setProperty("--r", String(r));
  style.setProperty("--pill", r < 1 ? Math.round(r * 22) + "px" : "999px");
  localStorage.setItem("fradius", String(r));
}

/** How strong the gradient is, 1 being as it came. */
function strength(k: string) {
  root().style.setProperty("--sky-k", k);
  root().dataset["skyk"] = k;
  localStorage.setItem("fskyk", k);
}

/** A row being carried: where it started, where it would land, and how far the finger has gone. */
type Drag = {
  id: string;
  from: number;
  to: number;
  dy: number;
  height: number;
  settling: boolean;
};

/** How dark or how light, lightest first, each shown in its own page and card colour. */
const SHADES: Record<"dark" | "light", [key: string, label: string, bg: string, card: string][]> = {
  dark: [
    ["soft", "أفتح", "#222b3d", "#2e384d"],
    ["mid", "وسط", "#161d2b", "#212a3b"],
    ["deep", "أغمق", "#0b101a", "#151d2b"],
    ["black", "أسود", "#000000", "#12161f"],
  ],
  light: [
    ["white", "أفتح", "#ffffff", "#f1f4fa"],
    ["mid", "وسط", "#e9edf5", "#f7f9fc"],
    ["dim", "أغمق", "#d9dfea", "#e9edf5"],
    ["warm", "دافي", "#f4efe6", "#fffaf2"],
  ],
};

/** A choice between a few, under its own name when the section's title doesn't already say it. */
function Pick({
  icon: Icon,
  label,
  picked,
  options,
  onPick,
}: {
  icon?: LucideIcon;
  label: string;
  picked: string;
  options: [key: string, label: ReactNode][];
  onPick: (key: string) => void;
}) {
  return (
    <div className="set-pick">
      {Icon && (
        <span>
          <Icon className="set-ico" strokeWidth={1.8} aria-hidden="true" />
          {label}
        </span>
      )}
      <div className="set-seg" role="group" aria-label={label}>
        {options.map(([key, name]) => (
          <button type="button" key={key} aria-pressed={picked === key} onClick={() => onPick(key)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A page's blocks: drag one by its handle or nudge it with the arrows, and switch off what you don't need. */
function Arrange({ page }: { page: PageId }) {
  const [layout, save] = useLayout(page);
  const [drag, setDrag] = useState<Drag | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const tops = useRef(new Map<string, number>());
  const dropped = useRef(false);
  const names = Object.fromEntries(PAGES[page].blocks) as Record<string, string>;
  const locked: string[] =
    "locked" in PAGES[page] ? (PAGES[page] as { locked: string[] }).locked : [];

  // a row moved by an arrow glides to its new place; a dropped one is already there
  useLayoutEffect(() => {
    for (const row of (list.current?.children ?? []) as HTMLCollectionOf<HTMLElement>) {
      const id = row.dataset["id"]!;
      const was = tops.current.get(id);
      if (was !== undefined && was !== row.offsetTop && !dropped.current) {
        row.animate(
          [{ transform: `translateY(${was - row.offsetTop}px)` }, { transform: "none" }],
          { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        );
      }
      tops.current.set(id, row.offsetTop);
    }
    dropped.current = false;
  }, [layout.order]);

  const grab = (id: string, from: number) => (down: React.PointerEvent) => {
    down.preventDefault();
    const boxes = ([...list.current!.children] as HTMLElement[]).map((row) => ({
      top: row.offsetTop,
      height: row.offsetHeight,
    }));
    const me = boxes[from]!;
    const last = boxes[boxes.length - 1]!;
    let to = from;
    setDrag({ id, from, to, dy: 0, height: me.height, settling: false });
    // on the window, so the finger is followed wherever it goes
    const over = (e: PointerEvent) => {
      const dy = Math.max(
        boxes[0]!.top - me.top,
        Math.min(last.top + last.height - me.top - me.height, e.clientY - down.clientY),
      );
      const centre = me.top + me.height / 2 + dy;
      to = boxes.filter((b, i) => i !== from && b.top + b.height / 2 < centre).length;
      setDrag({ id, from, to, dy, height: me.height, settling: false });
    };
    const drop = () => {
      window.removeEventListener("pointermove", over);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      const gap = boxes[to]!;
      const rest = to > from ? gap.top + gap.height - me.top - me.height : gap.top - me.top;
      setDrag({ id, from, to, dy: rest, height: me.height, settling: true });
      // once it has landed, the order changes under it, with nothing to see
      setTimeout(() => {
        flushSync(() => setDrag(null));
        if (to === from) return;
        dropped.current = true;
        save({ ...layout, order: move(layout.order, from, to) });
      }, 220);
    };
    window.addEventListener("pointermove", over);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
  };

  /** How far each row stands from its own place while one is being carried. */
  const offset = (at: number) => {
    if (!drag) return 0;
    if (at === drag.from) return drag.dy;
    if (at > drag.from && at <= drag.to) return -drag.height;
    if (at < drag.from && at >= drag.to) return drag.height;
    return 0;
  };

  return (
    <section>
      <h2>ترتيب «{PAGES[page].title}»</h2>
      <div className={"set-group arr-list" + (drag ? " moving" : "")} ref={list}>
        {layout.order.map((id, at) => {
          const on = !layout.off.includes(id);
          const shift = (to: number) => save({ ...layout, order: move(layout.order, at, to) });
          return (
            <div
              className={
                "arr-row" +
                (on ? "" : " off") +
                (drag?.id === id ? " dragging" + (drag.settling ? " settling" : "") : "")
              }
              style={drag ? { transform: `translate3d(0, ${offset(at)}px, 0)` } : undefined}
              data-id={id}
              key={id}
            >
              <button
                type="button"
                className="arr-grip"
                aria-label={`اسحب ${names[id]}`}
                onPointerDown={grab(id, at)}
              >
                <GripVertical aria-hidden="true" />
              </button>
              <span>{names[id]}</span>
              <button
                type="button"
                aria-label={`ارفع ${names[id]}`}
                disabled={at === 0}
                onClick={() => shift(at - 1)}
              >
                <ChevronUp aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`نزّل ${names[id]}`}
                disabled={at === layout.order.length - 1}
                onClick={() => shift(at + 1)}
              >
                <ChevronDown aria-hidden="true" />
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={`اعرض ${names[id]}`}
                className="arr-switch"
                disabled={locked.includes(id)}
                onClick={() =>
                  save({
                    ...layout,
                    off: on ? [...layout.off, id] : layout.off.filter((x) => x !== id),
                  })
                }
              >
                <i className="set-switch" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const DEFAULTS = {
  theme: "auto",
  look: "glass",
  dark: "mid",
  light: "white",
  accent: "blue",
  sky: "glow",
  skyc: "app",
  skyk: "1",
  pattern: "none",
  card: "solid",
  cardlayout: "classic",
  cardc: "app",
  cardoff: "",
  navtext: "on",
  radius: "1",
  edge: "thin",
  edgec: "soft",
  navstyle: "float",
};
type View = typeof DEFAULTS;
const read = (): View => ({
  ...DEFAULTS,
  ...(root().dataset as Partial<View>),
  theme: localStorage.getItem("ftheme_ar") ?? "auto",
  // the dataset only says «custom» for a colour of the user's own
  accent: localStorage.getItem("faccent") ?? DEFAULTS.accent,
  cardc: localStorage.getItem("fcardc") ?? DEFAULTS.cardc,
  radius: localStorage.getItem("fradius") ?? DEFAULTS.radius,
  skyc: localStorage.getItem("fskyc") ?? DEFAULTS.skyc,
  skyk: localStorage.getItem("fskyk") ?? DEFAULTS.skyk,
  // the plain look comes without a glow until a background is chosen
  sky: root().dataset["sky"] ?? (root().dataset["look"] === "plain" ? "fade" : DEFAULTS.sky),
});

/** Everything about how the app looks and what sits where, opened from the settings or the home. */
export function Customize() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>(DEFAULTS);
  const [tab, setTab] = useState("order");
  const [, saveHome] = useLayout("home");
  const [, saveReport] = useLayout("report");
  const [, saveNav] = useLayout("nav");

  useEffect(() => {
    const show = () => {
      setView(read());
      setOpen(true);
    };
    const close = () => setOpen(false);
    window.addEventListener("flowance:customize", show);
    window.addEventListener("flowance:report", close);
    window.addEventListener("flowance:report-close", close);
    return () => {
      window.removeEventListener("flowance:customize", show);
      window.removeEventListener("flowance:report", close);
      window.removeEventListener("flowance:report-close", close);
    };
  }, []);

  if (!open) return null;

  const mode: "dark" | "light" = root().dataset["theme"] === "light" ? "light" : "dark";
  // the status bar takes its colour from the page
  const recolour = () => w().updateThemeIcon(root().dataset["theme"] === "dark");

  const pickTheme = (theme: string) => {
    w().setTheme(theme);
    setView((v) => ({ ...v, theme }));
  };
  const pick = (name: Exclude<keyof View, "theme">, value: string) => {
    // a colour, a strength or a pattern needs a background to sit on
    if (["skyc", "skyk", "pattern"].includes(name)) {
      const sky = view.sky === "plain" ? DEFAULTS.sky : view.sky;
      root().dataset["sky"] = sky;
      localStorage.setItem("fsky", sky);
      setView((v) => ({ ...v, sky }));
    }
    if (name === "radius") corners(+value);
    else if (name === "skyk") strength(value);
    else if (name === "accent" || name === "cardc" || name === "skyc") paint(name, value);
    // what came with the app is not written down, so it can change with the app
    else if (value === DEFAULTS[name] && !["look", "dark", "light", "sky"].includes(name)) {
      delete root().dataset[name];
      localStorage.removeItem("f" + name);
    } else {
      root().dataset[name] = value;
      localStorage.setItem("f" + name, value);
    }
    setView((v) => ({ ...v, [name]: value }));
    recolour();
  };
  const reset = () =>
    w().showConfirm("تعديلاتك على الشكل رح تروح، وبيناتك ما بنلمسها.", "رجّع الأصلي", restore, {
      art: "reset",
      goesTitle: "بيرجع متل أول",
      title: "نرجّع الشكل الأصلي؟",
      goes: ["الترتيب", "الألوان", "الخلفية", "شكل الكرت"],
      stays: ["مصاريفك", "أقسامك", "راتبك"],
    });
  const restore = () => {
    localStorage.removeItem("ftheme_ar");
    for (const name of Object.keys(DEFAULTS)) localStorage.removeItem("f" + name);
    for (const name of [
      "accent",
      "sky",
      "skyc",
      "skyk",
      "pattern",
      "edge",
      "edgec",
      "navstyle",
      "card",
      "cardlayout",
      "cardc",
      "cardoff",
      "navtext",
    ])
      delete root().dataset[name];
    for (const name of ["--pick", "--card-custom", "--sky-custom", "--sky-k", "--r", "--pill"])
      root().style.removeProperty(name);
    Object.assign(root().dataset, { look: "glass", dark: "mid", light: "white" });
    saveNav(null);
    w().setTheme("auto");
    saveHome(null);
    saveReport(null);
    setView(read());
  };

  return (
    <div className="settings customize" role="region" aria-label="خصّص التطبيق">
      <PageHeader title="خصّص التطبيق" sub="رتّبه ولوّنه على كيفك" onBack={() => setOpen(false)} />

      <div className="set-seg custom-tabs" role="group" aria-label="شو بدك تغيّر">
        {[
          ["order", "الترتيب"],
          ["card", "كرت الراتب"],
          ["look", "الألوان والشكل"],
        ].map(([key, name]) => (
          <button type="button" key={key} aria-pressed={tab === key} onClick={() => setTab(key!)}>
            {name}
          </button>
        ))}
      </div>

      {tab === "order" && (
        <>
          <Arrange page="home" />
          <Arrange page="report" />
          <Arrange page="nav" />
          <section>
            <h2>شكل الشريط</h2>
            <div className="card-styles navs" role="group" aria-label="شكل الشريط">
              {NAV_SHAPES.map(([key, name]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={view.navstyle === key}
                  onClick={() => pick("navstyle", key)}
                >
                  <i data-nav={key} aria-hidden="true" />
                  {name}
                </button>
              ))}
            </div>
          </section>
          <div className="set-group">
            <button
              type="button"
              role="switch"
              aria-checked={view.navtext !== "off"}
              className="set-row"
              onClick={() => pick("navtext", view.navtext === "off" ? "on" : "off")}
            >
              <Type className="set-ico" strokeWidth={1.8} aria-hidden="true" />
              <span>أسماء تحت الأيقونات</span>
              <i className="set-switch" aria-hidden="true" />
            </button>
          </div>
        </>
      )}

      {tab === "card" && (
        <>
          {/* the card itself, changing as you choose; it does nothing when touched */}
          <div className="card-preview" inert>
            <div className="summary-card">
              <BudgetCard />
              <StickyBar />
            </div>
          </div>
          <section>
            <h2>تصميمه</h2>
            <div className="card-styles layouts" role="group" aria-label="تصميم الكرت">
              {CARD_DESIGNS.map(([key, name]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={view.cardlayout === key}
                  onClick={() => pick("cardlayout", key)}
                >
                  <i data-design={key} aria-hidden="true" />
                  {name}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h2>خلفيته</h2>
            <div className="card-styles" role="group" aria-label="شكل الكرت">
              {CARDS.map(([key, name]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={view.card === key}
                  onClick={() => pick("card", key)}
                >
                  <i data-style={key} aria-hidden="true" />
                  {name}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h2>لونه</h2>
            <div className="set-group">
              <Colours
                label="لون الكرت"
                picked={view.cardc}
                options={CARD_COLOURS}
                onPick={(v) => pick("cardc", v)}
              />
            </div>
          </section>
          <section>
            <h2>شو يبيّن فيه</h2>
            <div className="set-group">
              {CARD_PARTS.map(([key, name]) => {
                const off = view.cardoff.split(" ").filter(Boolean);
                const on = !off.includes(key);
                return (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    className="set-row"
                    key={key}
                    onClick={() =>
                      pick("cardoff", (on ? [...off, key] : off.filter((x) => x !== key)).join(" "))
                    }
                  >
                    <span>{name}</span>
                    <i className="set-switch" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      {tab === "look" && (
        <>
          <section>
            <h2>لون التطبيق</h2>
            <div className="set-group">
              <Colours
                label="لون التطبيق"
                picked={view.accent}
                options={ACCENTS}
                onPick={(v) => pick("accent", v)}
              />
            </div>
          </section>

          <section>
            <h2>الزوايا</h2>
            <div className="set-group">
              <label className="set-range">
                <span>حادة</span>
                <input
                  type="range"
                  min="0.2"
                  max="1.6"
                  step="0.1"
                  value={view.radius}
                  aria-label="الزوايا"
                  onChange={(e) => pick("radius", e.target.value)}
                />
                <span>مدوّرة</span>
              </label>
            </div>
          </section>

          <section>
            <h2>حدود الأقسام</h2>
            <div className="set-group">
              <Pick
                icon={Square}
                label="سماكتها"
                picked={view.edge}
                options={[
                  ["none", "بدون"],
                  ["thin", "رفيعة"],
                  ["thick", "عريضة"],
                ]}
                onPick={(v) => pick("edge", v)}
              />
              <Pick
                icon={Palette}
                label="لونها"
                picked={view.edgec}
                options={[
                  ["soft", "هادي"],
                  ["section", "لون القسم"],
                  ["app", "لون التطبيق"],
                ]}
                onPick={(v) => pick("edgec", v)}
              />
            </div>
          </section>

          <section>
            <h2>المظهر</h2>
            <div className="set-group">
              <Pick
                label="المظهر"
                picked={view.theme}
                options={(
                  [
                    ["light", "فاتح", Sun],
                    ["dark", "غامق", Moon],
                    ["auto", "حسب الجهاز", SunMoon],
                  ] as const
                ).map(([key, name, Icon]) => [
                  key,
                  <>
                    <Icon aria-hidden="true" />
                    {name}
                  </>,
                ])}
                onPick={pickTheme}
              />
              <Pick
                icon={Layers}
                label="الأزرار والكروت"
                picked={view.look}
                options={[
                  ["glass", "زجاجي"],
                  ["plain", "عادي"],
                ]}
                onPick={(v) => pick("look", v)}
              />
            </div>
          </section>

          <section>
            <h2>الخلفية</h2>
            <div className="set-group">
              {/* a new mode is a new box, so it fades in */}
              <div className="set-pick set-shade" key={mode}>
                <span>{mode === "dark" ? "درجة الغامق" : "درجة الفاتح"}</span>
                <div className="set-swatches" role="group" aria-label="الدرجة">
                  {SHADES[mode].map(([key, name, bg, card]) => (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={view[mode] === key}
                      onClick={() => pick(mode, key)}
                    >
                      <i
                        style={{ "--sw": bg, "--sw-card": card } as CSSProperties}
                        aria-hidden="true"
                      >
                        <b />
                        <b />
                      </i>
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <Pick
                icon={Sky}
                label="التدرّج"
                picked={view.sky === "plain" ? "plain" : "gradient"}
                options={[
                  ["gradient", "متدرّجة"],
                  ["plain", "سادة"],
                ]}
                onPick={(v) => pick("sky", v === "plain" ? "plain" : DEFAULTS.sky)}
              />
            </div>
          </section>

          {view.sky !== "plain" && (
            <>
              <section>
                <h2>شكل التدرّج</h2>
                <div className="card-styles skies" role="group" aria-label="شكل التدرّج">
                  {SKIES.map(([key, name]) => (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={view.sky === key}
                      onClick={() => pick("sky", key)}
                    >
                      <i data-shape={key} aria-hidden="true" />
                      {name}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <h2>ألوانه وقوّته</h2>
                <div className="set-group">
                  <Colours
                    label="لون التدرّج"
                    picked={view.skyc}
                    options={SKY_COLOURS}
                    onPick={(v) => pick("skyc", v)}
                  />
                  <label className="set-range">
                    <span>خفيف</span>
                    <input
                      type="range"
                      min="0.3"
                      max="1.8"
                      step="0.1"
                      value={view.skyk}
                      aria-label="قوة التدرّج"
                      onChange={(e) => pick("skyk", e.target.value)}
                    />
                    <span>قوي</span>
                  </label>
                </div>
              </section>
              <section>
                <h2>نقشة فوقه</h2>
                <div className="set-group">
                  <Pick
                    label="نقشة"
                    picked={view.pattern}
                    options={[
                      ["none", "بدون"],
                      ["grid", "شبكة"],
                      ["dots", "نقاط"],
                    ]}
                    onPick={(v) => pick("pattern", v)}
                  />
                </div>
              </section>
            </>
          )}
        </>
      )}

      <section>
        <div className="set-group">
          <button type="button" className="set-row" onClick={reset}>
            <RotateCcw className="set-ico" strokeWidth={1.8} aria-hidden="true" />
            <span>رجّع كل إشي زي ما كان</span>
          </button>
        </div>
      </section>
    </div>
  );
}
