import { Camera, CirclePlay, MessageSquareText, Mic, X } from "lucide-react";
import { useEffect, useState } from "react";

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
          <small>فيديو 37 ثانية</small>
        </span>
      </button>
      <button type="button" aria-label="إخفاء" onClick={hide}>
        <X strokeWidth={1.8} aria-hidden="true" />
      </button>
    </div>
  );
}
