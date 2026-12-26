import { Camera, MessageSquareText, Mic } from "lucide-react";

import { h } from "@/lib/flowance-runtime";

export function QuickActions() {
  return (
    <div className="quick-actions">
      <button type="button" onClick={() => window.dispatchEvent(new Event("flowance:capture"))}>
        <Mic strokeWidth={1.8} aria-hidden="true" />
        احكي المصروف
      </button>
      <button type="button" onClick={h(`openScanSheet('img')`)}>
        <Camera strokeWidth={1.8} aria-hidden="true" />
        صوّر الفاتورة
      </button>
      <button type="button" onClick={h(`openScanSheet('txt')`)}>
        <MessageSquareText strokeWidth={1.8} aria-hidden="true" />
        الصق رسالة
      </button>
    </div>
  );
}
