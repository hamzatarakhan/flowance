/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pencil, Trash2 } from "lucide-react";
import { LvCategory, type LvCatData } from "./LvCategory";
import { SpendRows, type SpendRow } from "./SpendRows";
import { money } from "@/core/ledger";

export type SectionData = {
  id: string;
  name: string;
  amount: number;
  used: number;
  owed: number;
};
export type ListData = {
  sections: SectionData[];
  cats: LvCatData[];
  loose: SpendRow[];
  budget: number;
};

const COLORS: Record<string, string> = { needs: "var(--brand)", wants: "#e0a44a", save: "#3fae7f" };
const OTHERS = ["#a78bfa", "#f472b6", "#38bdf8"];
const STARTERS: Record<string, string[]> = {
  needs: ["البيت", "أكل وشرب", "مواصلات"],
  wants: ["ترفيه", "مطاعم وقهوة", "تسوق"],
  save: ["جمعية", "توفير"],
};
const whole = (n: number) => (Number.isInteger(n) ? String(n) : money(n));
const editSection = (id: string) =>
  window.dispatchEvent(new CustomEvent("flowance:section", { detail: id }));

/** No sections yet: nothing is made for the user, only shown by example. */
function FirstSection() {
  return (
    <section className="sec-empty">
      <h2>رتّب مصاريفك على كيفك</h2>
      <p>اعمل قسم وسمّيه زي ما بدك، وتحته ضيف بنودك.</p>
      <div className="sec-example">
        <small>مثلاً</small>
        <b>أساسيات</b>
        <span>البيت</span>
        <span>أكل وشرب</span>
        <span>مواصلات</span>
      </div>
      <button type="button" className="scan-apply-btn" onClick={() => editSection("")}>
        + ضيف أول قسم
      </button>
    </section>
  );
}

/** The home list: the salary's sections, their groups, and what is not filed yet. */
export function ListView({ sections, cats, loose, budget }: ListData) {
  const w = window as any;
  const planned = sections.reduce((a, s) => a + s.amount, 0);
  const unfiled = cats.filter((c) => !c.section); // groups in no section
  let other = 0;
  const colors = new Map(
    sections.map((s) => [s.id, COLORS[s.id] ?? OTHERS[other++ % OTHERS.length]]),
  );
  const [picked, setPicked] = useState("needs");
  const open = sections.some((s) => s.id === picked) ? picked : sections[0]?.id;
  const bar = useRef<HTMLDivElement>(null);
  const seen = useRef(sections.map((s) => s.id));
  // holding a section (or a right click) offers what can be done with it
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const hold = useRef<{ timer?: ReturnType<typeof setTimeout>; x: number; y: number; done: boolean }>(
    { x: 0, y: 0, done: false },
  );
  const letGo = () => clearTimeout(hold.current.timer);
  const openMenu = (id: string, tab: Element) => {
    letGo();
    hold.current.done = true;
    navigator.vibrate?.(12);
    const r = tab.getBoundingClientRect();
    setMenu({
      id,
      x: Math.min(Math.max(12, r.left + r.width / 2 - 92), window.innerWidth - 196),
      y: r.bottom + 120 > window.innerHeight ? r.top - 118 : r.bottom + 8,
    });
  };
  const choose = (event: string) => {
    window.dispatchEvent(new CustomEvent(event, { detail: menu!.id }));
    setMenu(null);
  };
  useEffect(() => {
    const added = sections.find((s) => !seen.current.includes(s.id));
    if (added && seen.current.length) {
      setPicked(added.id);
      // it lands at the far end of the row: bring it into sight
      setTimeout(
        () =>
          bar.current
            ?.querySelector('[aria-selected="true"]')
            ?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" }),
        60,
      );
    }
    seen.current = sections.map((s) => s.id);
  }, [sections]);

  // the search jumps into a group: show its section first
  useEffect(() => {
    const show = (e: Event) => {
      const section = cats.find((c) => c.id === (e as CustomEvent).detail)?.section;
      if (section) setPicked(section);
    };
    window.addEventListener("flowance:show-group", show);
    return () => window.removeEventListener("flowance:show-group", show);
  }, [cats]);

  // the tabs get a backing only once they pin under the status bar
  useEffect(() => {
    const el = bar.current;
    const box = el?.closest(".scroll-body");
    if (!el || !box) return;
    const check = () =>
      el.classList.toggle(
        "stuck",
        box.scrollTop > 0 &&
          el.getBoundingClientRect().top <= parseFloat(getComputedStyle(el).top) + 1,
      );
    box.addEventListener("scroll", check, { passive: true });
    check();
    return () => box.removeEventListener("scroll", check);
  }, []);

  return (
    <>
      {!sections.length && <FirstSection />}

      {menu &&
        createPortal(
          <>
            <div className="hold-shade" onClick={() => setMenu(null)} />
            <div className="hold-menu" role="menu" style={{ left: menu.x, top: menu.y }}>
              <button type="button" role="menuitem" onClick={() => choose("flowance:section")}>
                عدّل القسم
                <Pencil aria-hidden="true" />
              </button>
              <button type="button" role="menuitem" onClick={() => choose("flowance:section-delete")}>
                احذف القسم
                <Trash2 aria-hidden="true" />
              </button>
            </div>
          </>,
          document.body,
        )}

      <div
        ref={bar}
        className="sec-tabs"
        hidden={!sections.length}
      >
        <div className="sec-scroll" role="tablist" aria-label="أقسام الراتب">
        {sections.map((s) => {
          const over = budget > 0 && s.used > s.amount;
          const share = (n: number) =>
            budget > 0 ? Math.min(100, (n / (s.amount || 1)) * 100) : 0;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === open}
              className={over ? "over" : ""}
              style={{ ["--sec" as any]: colors.get(s.id) }}
              onPointerDown={(e) => {
                const tab = e.currentTarget;
                letGo();
                hold.current = {
                  x: e.clientX,
                  y: e.clientY,
                  done: false,
                  timer: setTimeout(() => openMenu(s.id, tab), 450),
                };
              }}
              onPointerMove={(e) => {
                // a finger sliding the row along is not holding
                if (Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 10) letGo();
              }}
              onPointerUp={letGo}
              onPointerLeave={letGo}
              onPointerCancel={letGo}
              onContextMenu={(e) => {
                e.preventDefault();
                openMenu(s.id, e.currentTarget);
              }}
              onClick={() => {
                if (!hold.current.done) setPicked(s.id);
                hold.current.done = false;
              }}
            >
              <b>{s.name}</b>
              <span>
                {budget <= 0
                  ? whole(s.used)
                  : over
                    ? `زدت ${whole(s.used - s.amount)}`
                    : `باقي ${whole(s.amount - s.used)}`}
              </span>
              {/* solid: paid and spent; faint: still owed */}
              <em>
                <i className="owed" style={{ width: `${share(s.used)}%` }} />
                <i style={{ width: `${share(s.used - s.owed)}%` }} />
              </em>
            </button>
          );
        })}
        </div>
        <button type="button" className="sec-tab-add" onClick={() => editSection("")}>
          <b>+</b>
          <span>قسم</span>
        </button>
      </div>

      {sections.map((section) => {
        const color = colors.get(section.id);
        const groups = cats.filter((c) => c.section === section.id);
        const over = budget > 0 && section.used > section.amount;
        return (
          <section
            className="home-sec"
            role="tabpanel"
            key={section.id}
            hidden={section.id !== open}
            style={{ ["--sec" as any]: color }}
          >
            <button type="button" className="home-sec-head" onClick={() => editSection(section.id)}>
              <h2>{section.name}</h2>
              <span className={over ? "over" : ""}>
                {budget <= 0
                  ? "عدّل القسم"
                  : `صرفت ${whole(section.used - section.owed)} من ${whole(section.amount)}${
                      section.owed > 0 ? ` · لسا عليك ${whole(section.owed)}` : ""
                    }`}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
                </svg>
              </span>
            </button>
            <div className="sec-groups" data-section={section.id}>
              {groups.map((cat) => (
                <LvCategory key={cat.id} cat={cat} />
              ))}
            </div>
            {!groups.length && <p className="sec-hint">ضيف أول بند تحت «{section.name}»</p>}
            <div className="sec-add">
              {!groups.length &&
                STARTERS[section.id]?.map((name) => (
                  <button type="button" key={name} onClick={() => w.quickGroup(name, section.id)}>
                    + {name}
                  </button>
                ))}
              <button
                type="button"
                className="sec-add-new"
                onClick={() => w.addCategory(section.id)}
              >
                + بند
              </button>
            </div>
          </section>
        );
      })}

      {unfiled.length > 0 && (
        <section className="home-sec">
          <div className="home-sec-head">
            <h2>{sections.length ? "بدون قسم" : "بنودك"}</h2>
          </div>
          <div className="sec-groups" data-section="">
            {unfiled.map((cat) => (
              <LvCategory key={cat.id} cat={cat} />
            ))}
          </div>
          <div className="sec-add">
            {!unfiled.length &&
              STARTERS["needs"]?.map((name) => (
                <button type="button" key={name} onClick={() => w.quickGroup(name)}>
                  + {name}
                </button>
              ))}
            <button type="button" className="sec-add-new" onClick={() => w.addCategory()}>
              + بند
            </button>
          </div>
        </section>
      )}

      {loose.length > 0 && (
        <section className="home-sec">
          <div className="home-sec-head">
            <h2>بدون بند</h2>
            <span>اكبس على المصروف وحطه ببند</span>
          </div>
          <div className="sec-loose">
            <SpendRows rows={loose} more="" />
          </div>
        </section>
      )}

      {budget > 0 && sections.length > 0 && (
        <p className={"sec-plan" + (planned > budget ? " over" : "")}>
          {planned > budget
            ? `وزّعت أكتر من راتبك بـ ${whole(planned - budget)}، نقّص من قسم تاني`
            : `موزّع ${whole(planned)} من ${whole(budget)}`}
        </p>
      )}
    </>
  );
}
