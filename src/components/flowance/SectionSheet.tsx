/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { SheetHead } from "@/components/flowance/SheetHead";
import { createPortal } from "react-dom";

import { DEFAULT_SECTIONS, sectionsOf, shareOf, toWestern, type Section } from "@/core/ledger";
import { useMonth } from "@/lib/month-store";

/** Add a section, change its name and its share or amount, or remove it. */
export function SectionSheet() {
  const state = useMonth();
  const [id, setId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [byShare, setByShare] = useState(true); // a percentage of the salary, else a fixed sum
  const [preset, setPreset] = useState(""); // the suggestion that filled a new section

  const sections = state ? sectionsOf(state) : DEFAULT_SECTIONS;

  useEffect(() => {
    const open = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      const current = sections.find((s) => s.id === next);
      setId(next);
      setPreset("");
      setName(current?.name ?? "");
      const fixed = current?.limit ?? null;
      const share = current?.share ?? (shareOf(next) || undefined);
      setByShare(fixed === null);
      setAmount(String(fixed ?? share ?? ""));
    };
    // held on a tab: delete it straight away, after asking
    const drop = (e: Event) => confirmRemove((e as CustomEvent<string>).detail);
    window.addEventListener("flowance:section", open);
    window.addEventListener("flowance:section-delete", drop);
    return () => {
      window.removeEventListener("flowance:section", open);
      window.removeEventListener("flowance:section-delete", drop);
    };
  }, [sections]);

  function confirmRemove(gone: string | null) {
    const engine = window as any;
    const label = sections.find((s) => s.id === gone)?.name ?? "";
    engine.showConfirm(
      `تحذف قسم «${engine.esc(label)}»؟ بتقدر تعمله من جديد وقت ما بدك.`,
      "احذف",
      () => {
        engine.setSections(sections.filter((s) => s.id !== gone));
        setId(null);
      },
      { goes: ["القسم", "حصته من الراتب"], stays: ["بنوده", "مصاريفك"] },
    );
  }

  if (id === null) return null;
  const isNew = id === "";
  const builtIn = DEFAULT_SECTIONS.some((s) => s.id === id);
  const missing = DEFAULT_SECTIONS.filter((d) => !sections.some((s) => s.id === d.id));
  const value = Number(toWestern(amount));
  const ready =
    !!name.trim() && (amount.trim() ? value >= 0 && (!byShare || value <= 100) : !isNew);
  const close = () => setId(null);
  const save = (list: Section[]) => {
    (window as any).setSections(list);
    close();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const typed = amount.trim() ? value : undefined;
    const changed = {
      name: name.trim().slice(0, 30),
      limit: byShare ? null : (typed ?? null),
      share: byShare ? typed : undefined,
    };
    save(
      isNew
        ? [
            ...sections,
            {
              ...(missing.find((d) => d.id === preset) ?? { id: "s" + Date.now().toString(36) }),
              ...changed,
            },
          ]
        : sections.map((s) => (s.id === id ? { ...s, ...changed } : s)),
    );
  };

  return createPortal(
    <div className="confirm-overlay" onClick={(e) => e.target === e.currentTarget && close()}>
      <form className="confirm-sheet add-sheet" onSubmit={submit}>
        <SheetHead
          art="folder"
          title={isNew ? "قسم جديد" : "تعديل القسم"}
          note={
            isNew
              ? "كل قسم إله حصة من راتبك، وبنحسبلك الباقي فيها."
              : "غيّر اسمه أو حصته وقت ما بدك."
          }
        />
        {isNew && missing.length > 0 && (
          <div className="add-chips">
            {missing.map((d) => (
              <button
                type="button"
                key={d.id}
                onClick={() => {
                  setPreset(d.id);
                  setName(d.name);
                  setByShare(true);
                  setAmount(String(shareOf(d.id)));
                }}
              >
                {d.name} {shareOf(d.id)}%
              </button>
            ))}
          </div>
        )}
        <input
          className="add-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="سمّي القسم، مثلاً: تعليم"
          aria-label="اسم القسم"
        />
        <div className="set-seg" role="group" aria-label="كيف بتحدده">
          {[
            [true, "نسبة من الراتب"],
            [false, "مبلغ ثابت"],
          ].map(([share, label]) => (
            <button
              type="button"
              key={String(label)}
              aria-pressed={byShare === share}
              onClick={() => {
                setByShare(share as boolean);
                setAmount("");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          className="add-name"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={
            byShare
              ? builtIn
                ? `فاضي = ${shareOf(id)}%`
                : "كم بالمية من راتبك؟"
              : "كم دينار بالشهر؟"
          }
          aria-label={byShare ? "النسبة من الراتب" : "المبلغ بالشهر"}
        />
        <button type="submit" className="scan-apply-btn" disabled={!ready}>
          {isNew ? "ضيف القسم" : "احفظ"}
        </button>
        {!isNew && (
          <button type="button" className="sec-del" onClick={() => confirmRemove(id)}>
            احذف القسم
          </button>
        )}
      </form>
    </div>,
    document.body,
  );
}
