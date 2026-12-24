import { h } from "@/lib/flowance-runtime";

export function Onboarding() {
  return (
    <div id="onboarding" className="ob-overlay" style={{ display: 'none' }}>
      <div className="ob-inner">
        <div className="ob-slides-wrap">

          {/* Slide 1: Welcome */}
          <div className="ob-slide ob-active">
            <div className="ob-icon-wrap c1">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
            </div>
            <h2 className="ob-title">أهلاً فيك</h2>
            <p className="ob-desc">اعرف قديش صرفت، وقديش باقي معك لآخر الشهر</p>
          </div>

          {/* Slide 2: Groups */}
          <div className="ob-slide">
            <div className="ob-icon-wrap c2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
            </div>
            <h2 className="ob-title">سجّل بثواني</h2>
            <p className="ob-desc">اضغط ＋ تحت، اكتب المبلغ وعلى شو، وخلص</p>
          </div>

          {/* Slide 3: Items & Check */}
          <div className="ob-slide">
            <div className="ob-icon-wrap c3">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 className="ob-title">اللي لسا عليك</h2>
            <p className="ob-desc">الإيجار والفواتير سجّلهم «لسا عليّ»، وعلّم الدائرة لما تدفعهم</p>
          </div>

          {/* Slide 4: Budget */}
          <div className="ob-slide">
            <div className="ob-icon-wrap c4">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
                <path d="M12 6v6l4 2" />
              </svg>
            </div>
            <h2 className="ob-title">حط راتبك</h2>
            <p className="ob-desc">اضغط على الرقم الكبير فوق، وبنحسبلك قديش بتقدر تصرف باليوم</p>
          </div>

        </div>

        <div className="ob-footer">
          <div className="ob-dots" id="obDots">
            <div className="ob-dot active"></div>
            <div className="ob-dot"></div>
            <div className="ob-dot"></div>
            <div className="ob-dot"></div>
          </div>
          <div className="ob-btn-row">
            <button className="ob-skip" id="obSkip" onClick={h(`finishOnboarding()`)}>تخطي</button>
            <button className="ob-next" id="obNextBtn" onClick={h(`obNext()`)}>التالي</button>
          </div>
        </div>
      </div>
    </div>
  );
}
