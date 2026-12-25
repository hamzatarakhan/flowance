/* eslint-disable @typescript-eslint/no-explicit-any */
const g = (): any => window as any;

export interface GroupTabData {
  id: string;
  label: string;
  color: string;
  active: boolean;
}

export function GroupTabs({ tabs, allActive }: { tabs: GroupTabData[]; allActive: boolean }) {
  const w = g();
  if (!tabs.length) {
    return (
      <div className="gtab-empty">
        <b>ما في مجموعات لسا</b>
        <span className="gtab-empty-txt">للإيجار والفواتير والأقساط</span>
        <button className="gtab-empty-btn" onClick={() => w.addCategory()}>
          + إضافة مجموعة
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        className={"gtab" + (allActive ? " on on-all" : "")}
        onClick={() => w.filterGroup("all")}
      >
        الكل
      </button>

      {tabs.map((tab) => (
        <div className="gtab-wrap" key={tab.id}>
          <button
            className={"gtab" + (tab.active ? " on" : "")}
            style={{ ["--gtab-color" as any]: tab.color }}
            onClick={() => w.filterGroup(tab.id)}
          >
            {tab.label}
          </button>
        </div>
      ))}
    </>
  );
}
