import { useState } from "react";
import { createPortal } from "react-dom";

import { wipe } from "@/core/data";
import { monthKey } from "@/core/ledger";
import { saveBackup } from "@/data/backup-file";
import { appStore } from "@/data/idb";
import { forgetProfile } from "@/lib/profile";

const WORD = "امسح";

/** Erasing everything cannot be undone, so it takes typing the word, not just a tap. */
export function EraseAll({ onClose }: { onClose: () => void }) {
  const [word, setWord] = useState("");
  const sure = word.trim() === WORD;

  const erase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sure) return;
    await wipe(appStore(), monthKey(new Date()));
    // without this, spends kept in old month snapshots would be merged back on the next open
    localStorage.setItem("flowance_daily_restored", "1");
    forgetProfile();
    location.reload();
  };

  return createPortal(
    <div className="confirm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="confirm-sheet add-sheet" onSubmit={erase}>
        <p className="confirm-msg">امسح كل بياناتي</p>
        <p className="erase-note">
          راتبك ومجموعاتك ومصاريفك والشهور المحفوظة بتنمسح من هالجهاز، <b>وما بترجع</b>.
        </p>
        <button type="button" className="confirm-no" onClick={() => void saveBackup()}>
          احفظ نسخة قبل المسح
        </button>
        <input
          className="add-name"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder={`اكتب «${WORD}» للتأكيد`}
          aria-label={`اكتب ${WORD} للتأكيد`}
          autoComplete="off"
          autoCorrect="off"
        />
        <button type="submit" className="confirm-yes" disabled={!sure}>
          امسح كل شي
        </button>
      </form>
    </div>,
    document.body,
  );
}
