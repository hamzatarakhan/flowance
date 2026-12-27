import { CirclePlay, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { BudgetCard } from "@/components/flowance/BudgetCard";
import { ListViewArea } from "@/components/flowance/ListViewArea";
import { SpendRows } from "@/components/flowance/lv/SpendRows";
import { Nudge } from "@/components/flowance/Nudge";
import { StickyBar } from "@/components/flowance/StickyBar";
import { useLayout } from "@/lib/layout";
import { useMonth } from "@/lib/month-store";

function Recent() {
  const state = useMonth();
  const rows = [...(state?.daily ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  if (!rows.length) return null;
  return (
    <section className="home-sec">
      <div className="home-sec-head">
        <h2>آخر المصاريف</h2>
      </div>
      <div className="sec-loose">
        <SpendRows rows={rows} more="" />
      </div>
    </section>
  );
}

const BLOCKS: Record<string, ReactNode> = {
  salary: (
    <div className="summary-card">
      <BudgetCard />
      <StickyBar />
    </div>
  ),
  message: <Nudge />,
  list: <ListViewArea />,
  recent: <Recent />,
};

/** The home below the greeting, in the order and with the parts the user picked. */
export function HomeBlocks() {
  const [layout] = useLayout("home");
  return (
    <div className="home-blocks">
      {/* switched off is hidden, not removed: the engine draws into the list wherever it is */}
      {layout.order.map((id) => (
        <div className="home-block" data-block={id} key={id} hidden={layout.off.includes(id)}>
          {BLOCKS[id]}
        </div>
      ))}
      <button
        type="button"
        className="arrange-link"
        onClick={() => window.dispatchEvent(new Event("flowance:customize"))}
      >
        <SlidersHorizontal aria-hidden="true" />
        رتّب الصفحة
      </button>
    </div>
  );
}

/** The how-to video, on the home until it has been opened or waved away. It stays in the settings. */
export function VideoTip() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(!localStorage.getItem("flowance_video")), []);
  if (!show) return null;
  const hide = () => {
    localStorage.setItem("flowance_video", "1");
    setShow(false);
  };
  return (
    <div className="video-tip">
      <button
        type="button"
        onClick={() => {
          window.dispatchEvent(new Event("flowance:video"));
          hide();
        }}
      >
        <CirclePlay strokeWidth={1.8} aria-hidden="true" />
        <span>
          <b>كيف بيشتغل التطبيق؟</b>
          <small>فيديو 39 ثانية</small>
        </span>
      </button>
      <button type="button" aria-label="إخفاء" onClick={hide}>
        <X strokeWidth={1.8} aria-hidden="true" />
      </button>
    </div>
  );
}
