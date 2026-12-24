/**
 * Kinetic — Alert Dialog behavior.
 * Reuses native <dialog> + components/dialog/dialog.js ([data-opens="#id"] and
 * focus return). Adds alertdialog semantics:
 *  - ensures role="alertdialog"
 *  - safe default focus (Cancel / [data-alert-cancel] / non-danger control)
 *  - backdrop clicks never dismiss and keep focus inside the dialog
 *  - Escape cancels cleanly with returnValue = "cancel" (unless data-close-on-escape="false")
 *  - [data-alert-cancel] and [data-alert-confirm] work even on type="button"
 *  - dispatches kx-alert-dialog-confirm, kx-alert-dialog-cancel and kx-alert-dialog-close
 * Idempotent: safe to re-run after rendering stories.
 */
const FOCUSABLE =
  "a[href], button:not([disabled]), input:not([disabled]):not([type='hidden']), " +
  "select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

let lastOutsideFocus = null;
let docFocusTracked = false;

function trackOutsideFocus() {
  if (docFocusTracked || typeof document === "undefined") return;
  docFocusTracked = true;
  document.addEventListener("focusin", (e) => {
    if (e.target instanceof HTMLElement && !e.target.closest("dialog[open]")) {
      lastOutsideFocus = e.target;
    }
  }, true);
}

function findSafeFocusTarget(dlg) {
  const explicit = dlg.querySelector("[data-alert-initial]:not([disabled])");
  if (explicit) return explicit;

  const auto = dlg.querySelector("[autofocus]:not([disabled]):not([data-intent='danger'])");
  if (auto) return auto;

  const cancel = dlg.querySelector("[data-alert-cancel]:not([disabled]), button[value='cancel']:not([disabled])");
  if (cancel) return cancel;

  const focusables = Array.from(dlg.querySelectorAll(FOCUSABLE));
  const safe = focusables.find((el) =>
    el.getAttribute("data-intent") !== "danger" && !el.hasAttribute("data-alert-confirm")
  );
  if (safe) return safe;

  if (focusables[0]) return focusables[0];
  if (!dlg.hasAttribute("tabindex")) dlg.tabIndex = -1;
  return dlg;
}

function applySafeFocus(dlg) {
  if (!dlg.open) return;
  const target = findSafeFocusTarget(dlg);
  if (target && document.activeElement !== target) {
    target.focus({ preventScroll: true });
  }
}

export function initAlertDialogs(root = document) {
  trackOutsideFocus();

  const dialogs = Array.from(root.querySelectorAll("dialog.kx-alert-dialog"));
  for (const dlg of dialogs) {
    if (dlg.dataset.kxAlertWired === "true") continue;
    dlg.dataset.kxAlertWired = "true";

    if (!dlg.hasAttribute("role")) dlg.setAttribute("role", "alertdialog");

    let wasOpen = dlg.open;
    let fallbackRestore = null;

    const onOpenTransition = () => {
      if (!fallbackRestore && lastOutsideFocus && !dlg.contains(lastOutsideFocus)) {
        fallbackRestore = lastOutsideFocus;
      }
      applySafeFocus(dlg);
    };

    const observer = new MutationObserver(() => {
      if (dlg.open && !wasOpen) {
        wasOpen = true;
        onOpenTransition();
      } else if (!dlg.open && wasOpen) {
        wasOpen = false;
      }
    });
    observer.observe(dlg, { attributes: true, attributeFilter: ["open"] });

    // Prevent accidental backdrop dismissal and keep focus inside the dialog.
    dlg.addEventListener("pointerdown", (e) => {
      if (e.target === dlg) e.preventDefault();
    });

    // Normalize Escape to returnValue="cancel" unless explicitly disabled.
    dlg.addEventListener("cancel", (e) => {
      if (dlg.dataset.closeOnEscape === "false") {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      dlg.close("cancel");
    });

    // Support [data-alert-cancel] / [data-alert-confirm] on type="button" triggers too.
    dlg.addEventListener("click", (e) => {
      const cancelBtn = e.target.closest("[data-alert-cancel]");
      if (cancelBtn && dlg.contains(cancelBtn)) {
        if (cancelBtn.getAttribute("type") === "button" || !cancelBtn.closest("form[method='dialog']")) {
          dlg.close("cancel");
        }
        return;
      }
      const confirmBtn = e.target.closest("[data-alert-confirm]");
      if (confirmBtn && dlg.contains(confirmBtn)) {
        if (confirmBtn.getAttribute("type") === "button" || !confirmBtn.closest("form[method='dialog']")) {
          dlg.close("confirm");
        }
      }
    });

    dlg.addEventListener("close", () => {
      wasOpen = false;
      const rv = dlg.returnValue;
      const explicitRestore = dlg._kxAlertRestore ?? null;
      dlg._kxAlertRestore = null;
      const restore = explicitRestore ?? fallbackRestore;
      fallbackRestore = null;

      // Run after dialog.js's synchronous close listener has restored focus to [data-opens].
      queueMicrotask(() => {
        if (document.activeElement === document.body && restore?.isConnected) {
          restore.focus();
        }
        const action = rv === "confirm" ? "confirm" : "cancel";
        const detail = { action, returnValue: rv || "cancel" };
        dlg.dispatchEvent(new CustomEvent(`kx-alert-dialog-${action}`, { bubbles: true, detail }));
        dlg.dispatchEvent(new CustomEvent("kx-alert-dialog-close", { bubbles: true, detail }));
      });
    });

    dlg._kxSyncAlertOpen = () => {
      if (dlg.open && !wasOpen) {
        wasOpen = true;
        onOpenTransition();
      }
    };
  }

  // Synchronously apply safe focus right after dialog.js handles [data-opens] on click.
  if (root instanceof Element || root instanceof Document) {
    if (!root._kxAlertClickWired) {
      root._kxAlertClickWired = true;
      root.addEventListener("click", (e) => {
        const opener = e.target.closest?.("[data-opens]");
        if (!opener) return;
        const sel = opener.getAttribute("data-opens");
        const dlg = sel && root.querySelector(sel);
        if (dlg instanceof HTMLDialogElement && dlg.matches("dialog.kx-alert-dialog")) {
          dlg._kxSyncAlertOpen?.();
        }
      });
    }
  }
}

/** Open an alert dialog programmatically, applying safe default focus and restoring focus on close. */
export function openAlertDialog(dlg, opener = typeof document !== "undefined" ? document.activeElement : null) {
  if (!(dlg instanceof HTMLDialogElement)) return;
  if (dlg.dataset.kxAlertWired !== "true") initAlertDialogs(dlg.parentElement ?? document);
  if (!dlg.hasAttribute("role")) dlg.setAttribute("role", "alertdialog");
  if (opener instanceof HTMLElement && !dlg.contains(opener)) {
    dlg._kxAlertRestore = opener;
  }
  if (!dlg.open) dlg.showModal();
  dlg._kxSyncAlertOpen?.();
}

if (typeof window !== "undefined" && window.document) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initAlertDialogs());
  } else {
    initAlertDialogs();
  }
}
