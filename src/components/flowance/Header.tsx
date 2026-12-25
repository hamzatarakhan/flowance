import { useEffect, useState } from "react";
import { pickBackup, saveBackup } from "@/data/backup-file";
import { h } from "@/lib/flowance-runtime";

const tour = () => window.dispatchEvent(new Event("flowance:tour"));

export function Header() {
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menu]);

  return (
    <header className="header">
      <div className="brand">
        <div className="brand-text">
          <span className="brand-name">مرحبا</span>
          <span className="brand-month" suppressHydrationWarning>
            {new Date().toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" })}
          </span>
        </div>
      </div>

      <div className="header-right">
        <button className="icon-btn" onClick={h(`openSearch()`)} title="بحث" aria-label="بحث">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </button>

        <button className="icon-btn" onClick={tour} title="كيف أستخدمه؟" aria-label="جولة تعريفية">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </button>

        <div className="more-wrap">
          <button
            className={"icon-btn" + (menu ? " on" : "")}
            title="المزيد"
            aria-label="المزيد"
            aria-expanded={menu}
            onClick={(e) => { e.stopPropagation(); setMenu((v) => !v); }}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" />
            </svg>
          </button>

          {menu && (
            <div className="more-menu" role="menu">
              <button className="more-item" role="menuitem" onClick={h(`toggleTheme()`)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" />
                </svg>
                فاتح / غامق
              </button>
              <button className="more-item" role="menuitem" onClick={h(`exportCSV()`)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                تصدير Excel
              </button>
              <button className="more-item" role="menuitem" onClick={h(`exportPDF()`)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" />
                </svg>
                تصدير PDF
              </button>
              <button className="more-item" role="menuitem" onClick={() => void saveBackup()}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v12" /><polyline points="8 7 12 3 16 7" /><path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" />
                </svg>
                احفظ نسخة احتياطية
              </button>
              <button className="more-item" role="menuitem" onClick={pickBackup}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 109-9 9 9 0 00-7 3.3L3 8" /><path d="M3 3v5h5" />
                </svg>
                رجّع نسخة
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
