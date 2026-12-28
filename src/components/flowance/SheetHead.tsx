/** A sheet's drawing, title and one line of what it does; the drawing is the app script's own. */
export function SheetHead({ art, title, note }: { art: string; title: string; note: string }) {
  const svg = (window as unknown as { sheetArt?: (kind: string) => string }).sheetArt?.(art) ?? "";
  return (
    <div className="sheet-head">
      <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
      <div>
        <p className="confirm-msg">{title}</p>
        <p className="confirm-note">{note}</p>
      </div>
    </div>
  );
}
