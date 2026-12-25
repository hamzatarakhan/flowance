import { h } from "@/lib/flowance-runtime";

// filled glyphs, like the iOS system icons
const svg = { viewBox: "0 0 24 24", fill: "currentColor", fillRule: "evenodd" as const };

export function QuickActions() {
  return (
    <div className="quick-actions">
      <button type="button" onClick={() => window.dispatchEvent(new Event("flowance:capture"))}>
        <svg {...svg}>
          <rect x="8.5" y="2" width="7" height="12.5" rx="3.5" />
          <path
            d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        احكي المصروف
      </button>
      <button type="button" onClick={h(`openScanSheet('img')`)}>
        <svg {...svg}>
          <path d="M9.2 4h5.6c.5 0 1 .3 1.3.7l1 1.8H19A2.5 2.5 0 0 1 21.5 9v9a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 18V9A2.5 2.5 0 0 1 5 6.5h1.9l1-1.8c.3-.4.8-.7 1.3-.7zM12 9.2a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2z" />
        </svg>
        صوّر الفاتورة
      </button>
      <button type="button" onClick={h(`openScanSheet('txt')`)}>
        <svg {...svg}>
          <rect x="8" y="2" width="8" height="3.6" rx="1.2" />
          <path d="M6.5 4H7v1a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V4h.5A2.5 2.5 0 0 1 20 6.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-13A2.5 2.5 0 0 1 6.5 4zM8.5 11a.9.9 0 0 0 0 1.8h7a.9.9 0 0 0 0-1.8zm0 4a.9.9 0 0 0 0 1.8h5a.9.9 0 0 0 0-1.8z" />
        </svg>
        الصق رسالة
      </button>
    </div>
  );
}
