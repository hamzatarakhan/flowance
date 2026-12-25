/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { DEFAULT_SECTIONS, sectionsOf, toWestern, type Section } from "@/core/ledger";
import { useMonth } from "@/lib/month-store";

/** Add a section, or change one's name and amount. The defaults stay; added ones can be removed. */
export function SectionSheet() {
  const state = useMonth();
  const [id, setId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const sections = state ? sectionsOf(state) : DEFAULT_SECTIONS;

  useEffect(() => {
    const open = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      const section = sectionsOf((window as any).S ?? {}).find((s) => s.id === next);
      const current = section ?? sections.find((s) => s.id === next);
      setId(next);
      setName(current?.name ?? "");
      setAmount(current?.limit === null || current === undefined ? "" : String(current.limit));
    };
    window.addEventListener("flowance:section", open);
    return () => window.removeEventListener("flowance:section", open);
  }, [sections]);

  if (id === null) return null;
  const isNew = id === "";
  const builtIn = DEFAULT_SECTIONS.some((s) => s.id === id);
  const value = Number(toWestern(amount));
  const ready = !!name.trim() && (amount.trim() ? value >= 0 : !isNew);
  const close = () => setId(null);
  const save = (list: Section[]) => {
    (window as any).setSections(list);
    close();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const changed = { name: name.trim().slice(0, 30), limit: amount.trim() ? value : null };
    save(
      isNew
        ? [...sections, { id: "s" + Date.now().toString(36), ...changed }]
        : sections.map((s) => (s.id === id ? { ...s, ...changed } : s)),
    );
  };

  return createPortal(
    <div className="confirm-overlay" onClick={(e) => e.target === e.currentTarget && close()}>
      <form className="confirm-sheet add-sheet" onSubmit={submit}>
        <p className="confirm-msg">{isNew ? "قسم جديد" : "تعديل القسم"}</p>
        <input
          className="add-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="اسم القسم، مثلاً: تعليم"
          aria-label="اسم القسم"
        />
        <input
          className="add-name"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={builtIn ? "فاضي = نسبته من الراتب" : "كم بالشهر؟"}
          aria-label="المبلغ بالشهر"
        />
        {!isNew && !builtIn && (
          <button
            type="button"
            className="confirm-no"
            onClick={() => save(sections.filter((s) => s.id !== id))}
          >
            احذف القسم (مجموعاته بترجع للأساسيات)
          </button>
        )}
        <button type="submit" className="scan-apply-btn" disabled={!ready}>
          {isNew ? "ضيف القسم" : "احفظ"}
        </button>
      </form>
    </div>,
    document.body,
  );
}
