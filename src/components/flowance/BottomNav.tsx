import { ChartColumn, House, ReceiptText, Settings } from "lucide-react";
import { h } from "@/lib/flowance-runtime";

// Outline icon when idle, filled when selected, like the iOS tab bar.
const fill = {
  className: "ic-fill",
  viewBox: "0 0 24 24",
  fill: "currentColor",
  fillRule: "evenodd" as const,
};

export function BottomNav() {
  return (
    <nav className="bottom-nav">
      {/* setMode() toggles "on" on these two ids */}
      <button
        type="button"
        className="nav-tab on"
        id="modeTabMonthly"
        onClick={h(`setMode('monthly')`)}
      >
        <House className="ic-line" />
        <svg {...fill}>
          <path d="M11.3 3.2a1 1 0 0 1 1.4 0l8 7.3c.2.2.3.5.3.8V20a1 1 0 0 1-1 1h-4.5v-5.5a1 1 0 0 0-1-1h-5a1 1 0 0 0-1 1V21H4a1 1 0 0 1-1-1v-8.7c0-.3.1-.6.3-.8z" />
        </svg>
        الرئيسية
      </button>
      <button type="button" className="nav-tab" id="modeTabDaily" onClick={h(`setMode('daily')`)}>
        <ReceiptText className="ic-line" />
        <svg {...fill}>
          <path d="M6 2.5h12a1 1 0 0 1 1 1v18L16.7 20l-2.4 1.5L12 20l-2.3 1.5L7.3 20 5 21.5v-18a1 1 0 0 1 1-1zM8.5 7.1a.9.9 0 0 0 0 1.8h7a.9.9 0 0 0 0-1.8zm0 4a.9.9 0 0 0 0 1.8h5a.9.9 0 0 0 0-1.8z" />
        </svg>
        مصاريفي
      </button>
      <button
        type="button"
        className="nav-tab"
        id="modeTabReport"
        onClick={() => window.dispatchEvent(new Event("flowance:report"))}
      >
        <ChartColumn className="ic-line" />
        وين راحت
      </button>
      <button
        type="button"
        className="nav-tab"
        id="modeTabSettings"
        onClick={() => window.dispatchEvent(new Event("flowance:settings"))}
      >
        <Settings className="ic-line" />
        الإعدادات
      </button>
    </nav>
  );
}
