import { useEffect, useState } from "react";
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
        <button className="icon-btn" onClick={h(`toggleTheme()`)} title="فاتح / غامق" aria-label="التبديل بين الوضع الفاتح والغامق">
          {/* updateThemeIcon() swaps this between sun and moon */}
          <svg id="themeIco" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="5" />
            <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
            <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
          </svg>
        </button>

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
              <button className="more-item" role="menuitem" onClick={tour}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                جولة تعريفية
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
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
