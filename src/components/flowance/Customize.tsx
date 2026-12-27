/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Layers,
  Moon,
  RotateCcw,
  Sun,
  SunMoon,
  Image as Sky,
  type LucideIcon,
} from "lucide-react";

import { PageHeader } from "@/components/flowance/PageHeader";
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

/** How dark or how light, lightest first, each shown in its own page and card colour. */
const SHADES: Record<"dark" | "light", [key: string, label: string, bg: string, card: string][]> = {
  dark: [
    ["soft", "أفتح", "#222b3d", "#2e384d"],
    ["mid", "وسط", "#161d2b", "#212a3b"],
    ["deep", "أغمق", "#0b101a", "#151d2b"],
  ],
  light: [
    ["white", "أفتح", "#ffffff", "#f1f4fa"],
    ["mid", "وسط", "#e9edf5", "#f7f9fc"],
    ["dim", "أغمق", "#d9dfea", "#e9edf5"],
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
  const [dragging, setDragging] = useState("");
  const names = Object.fromEntries(PAGES[page].blocks) as Record<string, string>;

  const drag = (id: string) => (down: React.PointerEvent) => {
    down.preventDefault();
    const list = down.currentTarget.closest(".arr-list")!;
    let order = layout.order;
    setDragging(id);
    // on the window: the row under the finger is moved about while it is held
    const over = (e: PointerEvent) => {
      const rows = [...list.children];
      let to = rows.findIndex((row) => e.clientY < row.getBoundingClientRect().bottom);
      if (to < 0) to = rows.length - 1;
      const from = order.indexOf(id);
      if (to === from) return;
      order = move(order, from, to);
      save({ ...layout, order });
    };
    const drop = () => {
      window.removeEventListener("pointermove", over);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      setDragging("");
    };
    window.addEventListener("pointermove", over);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
  };

  return (
    <section>
      <h2>ترتيب «{PAGES[page].title}»</h2>
      <div className="set-group arr-list">
        {layout.order.map((id, at) => {
          const on = !layout.off.includes(id);
          const shift = (to: number) => save({ ...layout, order: move(layout.order, at, to) });
          return (
            <div
              className={"arr-row" + (on ? "" : " off") + (dragging === id ? " dragging" : "")}
              key={id}
            >
              <button
                type="button"
                className="arr-grip"
                aria-label={`اسحب ${names[id]}`}
                onPointerDown={drag(id)}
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

const read = () => {
  const { look = "glass", dark = "mid", light = "white", accent = "blue", sky = "glow" } =
    root().dataset;
  return { theme: localStorage.getItem("ftheme_ar") ?? "auto", look, dark, light, accent, sky };
};

/** Everything about how the app looks and what sits where, opened from the settings or the home. */
export function Customize() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({
    theme: "auto",
    look: "glass",
    dark: "mid",
    light: "white",
    accent: "blue",
    sky: "glow",
  });
  const [, saveHome] = useLayout("home");
  const [, saveReport] = useLayout("report");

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
  const pick = (name: "look" | "dark" | "light" | "accent" | "sky", value: string) => {
    if (name === "accent" && value === "blue") delete root().dataset["accent"];
    else root().dataset[name] = value;
    localStorage.setItem("f" + name, value);
    setView((v) => ({ ...v, [name]: value }));
    recolour();
  };
  const reset = () => {
    for (const name of ["ftheme_ar", "flook", "fdark", "flight", "faccent", "fsky"])
      localStorage.removeItem(name);
    Object.assign(root().dataset, { look: "glass", dark: "mid", light: "white" });
    delete root().dataset["accent"];
    delete root().dataset["sky"];
    w().setTheme("auto");
    saveHome(null);
    saveReport(null);
    setView(read());
  };

  return (
    <div className="settings customize" role="region" aria-label="خصّص التطبيق">
      <PageHeader title="خصّص التطبيق" sub="رتّبه ولوّنه على كيفك" onBack={() => setOpen(false)} />

      <Arrange page="home" />
      <Arrange page="report" />

      <section>
        <h2>اللون</h2>
        <div className="set-group">
          <div className="set-accents" role="group" aria-label="اللون">
            {ACCENTS.map(([key, name, colour]) => (
              <button
                type="button"
                key={key}
                aria-pressed={view.accent === key}
                onClick={() => pick("accent", key)}
              >
                <i style={{ "--c": colour } as CSSProperties} aria-hidden="true">
                  <Check />
                </i>
                {name}
              </button>
            ))}
          </div>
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
                  <i style={{ "--sw": bg, "--sw-card": card } as CSSProperties} aria-hidden="true">
                    <b />
                    <b />
                  </i>
                  {name}
                </button>
              ))}
            </div>
          </div>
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
          <Pick
            icon={Sky}
            label="الخلفية"
            picked={view.sky}
            options={[
              ["glow", "ضو وشبكة"],
              ["plain", "سادة"],
            ]}
            onPick={(v) => pick("sky", v)}
          />
        </div>
      </section>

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
