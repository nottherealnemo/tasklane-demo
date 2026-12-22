/**
 * Kinetic — Sheet behavior.
 * Opening, Escape, the focus trap and focus return come from the native
 * <dialog> plus components/dialog/dialog.js ([data-opens="#id"]).
 * This adds two things: clicking the backdrop closes the sheet, and the
 * header close button (type="button", so pressing Enter in a field doesn't
 * trigger it as the form's first submit button) closes it too.
 * Idempotent.
 */
export function initSheets(root = document) {
  for (const sheet of root.querySelectorAll("dialog.kx-sheet")) {
    if (sheet.dataset.kxWired === "true") continue;
    sheet.dataset.kxWired = "true";
    // The panel fills the dialog box, so a click whose target is the
    // <dialog> itself landed on the ::backdrop.
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet) sheet.close("dismiss");
      else if (e.target.closest(".kx-sheet-close")) sheet.close("cancel");
    });
  }
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initSheets());
  } else {
    initSheets();
  }
}
