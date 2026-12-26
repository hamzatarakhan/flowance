/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";

import { isDemo } from "@/data/idb";

/**
 * The sign-in journey, as a preview only: nothing signs in and nothing is saved. It shows on
 * ?demo&login so real users never meet a button that does not work yet.
 * ponytail: swap the timeout for Supabase's Google sign-in when the project keys exist.
 */
export const loginPreview = () => isDemo() && /[?&]login\b/.test(location.search);

type Step = "welcome" | "signing" | "name" | "salary" | "done";

export function Welcome() {
  const [step, setStep] = useState<Step | null>(null);
  const [name, setName] = useState("");
  const [salary, setSalary] = useState("");
  const [video, setVideo] = useState(false);

  useEffect(() => {
    if (loginPreview()) setStep("welcome");
    const show = () => setStep("welcome");
    const play = () => setVideo(true);
    window.addEventListener("flowance:welcome", show);
    window.addEventListener("flowance:video", play);
    return () => {
      window.removeEventListener("flowance:welcome", show);
      window.removeEventListener("flowance:video", play);
    };
  }, []);

  useEffect(() => {
    if (step !== "signing") return;
    const timer = setTimeout(() => setStep("name"), 1200);
    return () => clearTimeout(timer);
  }, [step]);

  const sheet = video && (
    <div className="video-shade" onClick={() => setVideo(false)}>
      <div className="video-sheet" role="dialog" aria-label="كيف بيشتغل التطبيق">
        <video
          className="video-slot"
          src={`${import.meta.env.BASE_URL}how.mp4`}
          poster={`${import.meta.env.BASE_URL}how.jpg`}
          controls
          autoPlay
          muted
          playsInline
          onClick={(e) => e.stopPropagation()} // the shade behind closes on a tap
        />
        <button type="button" className="wl-ghost">
          سكّر
        </button>
      </div>
    </div>
  );

  if (!step) return sheet || null;

  return (
    <div className="welcome" role="dialog" aria-label="تسجيل الدخول">
      {step === "welcome" && (
        <>
          <div className="wl-hero">
            <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
            <h1>اعرف وين بيروح راتبك</h1>
            <p>سجّل مصروفك بصوتك أو بصورة، وشوف قديش باقي معك.</p>
          </div>

          <button type="button" className="wl-video" onClick={() => setVideo(true)}>
            <span className="video-play" />
            <span>
              <b>شوف كيف بيشتغل</b>
              <small>فيديو 30 ثانية</small>
            </span>
          </button>

          <div className="wl-actions">
            <button type="button" className="wl-google" onClick={() => setStep("signing")}>
              <svg viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.5 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.5 5.8c4.4-4.1 6.8-10.1 6.8-17.2z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.4 0 20.1 0 24s1 7.6 2.6 10.8l7.9-6.2z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z"
                />
              </svg>
              كمّل بحساب Google
            </button>
            <button type="button" className="wl-ghost" onClick={() => setStep(null)}>
              جرّب بدون حساب
            </button>
            <p>معاينة للشكل: الدخول لسا مش شغّال.</p>
          </div>
        </>
      )}

      {step === "signing" && (
        <div className="wl-center">
          <span className="wl-spin" />
          <p>عم ندخّلك…</p>
        </div>
      )}

      {(step === "name" || step === "salary") && (
        <form
          className="wl-form"
          onSubmit={(e) => {
            e.preventDefault();
            setStep(step === "name" ? "salary" : "done");
          }}
        >
          <div className="wl-dots" aria-hidden="true">
            <i className="on" />
            <i className={step === "salary" ? "on" : ""} />
          </div>
          <h1>{step === "name" ? "شو نناديك؟" : "قديش راتبك بالشهر؟"}</h1>
          <p>
            {step === "name"
              ? "عشان نرحّب فيك باسمك."
              : "منه بنحسب قديش باقي معك. بتغيّره وقت ما بدك."}
          </p>
          {step === "name" ? (
            <input
              key="name"
              className="add-name"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 30))}
              placeholder="اسمك"
              aria-label="اسمك"
              enterKeyHint="next"
            />
          ) : (
            <input
              key="salary"
              className="add-name"
              value={salary}
              onChange={(e) => setSalary(e.target.value.replace(/[^\d.]/g, ""))}
              placeholder="0.000 JOD"
              aria-label="الراتب"
              inputMode="decimal"
              enterKeyHint="done"
            />
          )}
          <button
            type="submit"
            className="wl-primary"
            disabled={step === "name" ? !name.trim() : !(+salary > 0)}
          >
            متابعة
          </button>
        </form>
      )}

      {step === "done" && (
        <div className="wl-form">
          <h1>جاهز يا {name.trim()}</h1>
          <p>هلأ كل ما تصرف إشي، سجّله بوحدة من هدول:</p>
          <ul className="wl-ways">
            <li>احكيه بصوتك</li>
            <li>صوّر الفاتورة</li>
            <li>الصق رسالة البنك</li>
          </ul>
          <button type="button" className="wl-primary" onClick={() => setStep(null)}>
            يلا نبلّش
          </button>
        </div>
      )}
      {sheet}
    </div>
  );
}
