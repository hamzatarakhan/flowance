/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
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

/** The home list: the salary's sections, their groups, and what is not filed yet. */
export function ListView({ sections, cats, loose, budget }: ListData) {
  const w = window as any;
  const planned = sections.reduce((a, s) => a + s.amount, 0);
  let other = 0;
  const colors = new Map(
    sections.map((s) => [s.id, COLORS[s.id] ?? OTHERS[other++ % OTHERS.length]]),
  );
  const [picked, setPicked] = useState("needs");
  const open = sections.some((s) => s.id === picked) ? picked : sections[0]?.id;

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
  const bar = useRef<HTMLDivElement>(null);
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
      <div ref={bar} className="sec-tabs" role="tablist" aria-label="أقسام الراتب">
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
              onClick={() => setPicked(s.id)}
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
                + مجموعة
              </button>
            </div>
          </section>
        );
      })}

      {loose.length > 0 && (
        <section className="home-sec">
          <div className="home-sec-head">
            <h2>بدون مجموعة</h2>
            <span>اكبس على المصروف وحطه بمجموعة</span>
          </div>
          <div className="sec-loose">
            <SpendRows rows={loose} more="" />
          </div>
        </section>
      )}

      <button type="button" className="sec-new" onClick={() => editSection("")}>
        + قسم جديد
      </button>
      {budget > 0 && (
        <p className={"sec-plan" + (planned > budget ? " over" : "")}>
          {planned > budget
            ? `وزّعت أكتر من راتبك بـ ${whole(planned - budget)}، نقّص من قسم تاني`
            : `موزّع ${whole(planned)} من ${whole(budget)}`}
        </p>
      )}
    </>
  );
}
