/* eslint-disable @typescript-eslint/no-explicit-any */
import { LvCategory, type LvCatData } from "./LvCategory";
import { SpendRows, type SpendRow } from "./SpendRows";
import { money } from "@/core/ledger";

export type SectionData = { id: string; name: string; amount: number; used: number };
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

  return (
    <>
      {sections.map((section) => {
        const color = COLORS[section.id] ?? OTHERS[other++ % OTHERS.length];
        const groups = cats.filter((c) => c.section === section.id);
        const over = budget > 0 && section.used > section.amount;
        return (
          <section className="home-sec" key={section.id} style={{ ["--sec" as any]: color }}>
            <button type="button" className="home-sec-head" onClick={() => editSection(section.id)}>
              <h2>{section.name}</h2>
              <span className={over ? "over" : ""}>
                {budget <= 0
                  ? whole(section.used)
                  : over
                    ? `زدت ${whole(section.used - section.amount)} عن ${whole(section.amount)}`
                    : `باقي ${whole(section.amount - section.used)} من ${whole(section.amount)}`}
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
            {budget > 0 && (
              <div className={"home-sec-bar" + (over ? " over" : "")}>
                <i
                  style={{
                    width: `${Math.min(100, (section.used / (section.amount || 1)) * 100)}%`,
                  }}
                />
              </div>
            )}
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
