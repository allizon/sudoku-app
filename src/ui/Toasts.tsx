import { useCallback, useEffect, useRef, useState } from 'react';
import type { ToastPlacement } from './toast-placement';

/** How long a toast stays before dismissing itself. */
const TOAST_MS = 10_000;

/** What a toast reports, which sets how it looks. */
export type ToastKind = 'rejection';

type Toast = { readonly id: number; readonly kind: ToastKind; readonly message: string };

/** The messages one rejected paste showed, and the ids of their toasts. */
type Rejection = { readonly messages: readonly string[]; readonly ids: readonly number[] };

function sameMessages(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((message, index) => message === b[index]);
}

/**
 * The toasts on screen, oldest first, with functions to show and dismiss
 * them. All the functions keep their identity across renders.
 */
export function useToasts() {
  const [toasts, setToasts] = useState<readonly Toast[]>([]);
  const nextId = useRef(0);
  // The toasts the most recent rejected paste showed (milestones.md M0).
  const lastRejection = useRef<Rejection | null>(null);

  // Shows one toast per message of a rejected paste. When those messages are
  // exactly the previous rejected paste's, the new toasts replace its toasts,
  // each with a fresh 10 seconds; otherwise they stack with what is showing.
  const showRejection = useCallback((kind: ToastKind, messages: readonly string[]) => {
    const previous = lastRejection.current;
    const replaced = previous !== null && sameMessages(previous.messages, messages) ? previous.ids : [];
    const added = messages.map((message) => ({ id: nextId.current++, kind, message }));
    lastRejection.current = { messages, ids: added.map((toast) => toast.id) };
    setToasts((current) => [...current.filter((toast) => !replaced.includes(toast.id)), ...added]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const dismissAllToasts = useCallback(() => setToasts([]), []);

  return { toasts, showRejection, dismissToast, dismissAllToasts };
}

type ToastsProps = {
  readonly toasts: readonly Toast[];
  /** Beside the grid (top-right) or below it. */
  readonly placement: ToastPlacement;
  readonly onDismiss: (id: number) => void;
};

/**
 * The stack of toasts, beside the grid in the top-right corner or below it.
 * The stack is one live region, always rendered, so screen readers announce each toast as it is added, and
 * only that toast. Pressing anywhere on it (a toast, a gap, the scrollbar)
 * cancels the browser's focus change, so the grid keeps focus.
 */
export function Toasts({ toasts, placement, onDismiss }: ToastsProps) {
  return (
    <div
      className="toasts"
      data-placement={placement}
      role="alert"
      aria-atomic="false"
      onMouseDown={(event) => event.preventDefault()}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

type ToastItemProps = {
  readonly toast: Toast;
  readonly onDismiss: (id: number) => void;
};

/** One toast: gone after 10 seconds, or as soon as it is clicked. */
function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const { id, kind, message } = toast;

  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), TOAST_MS);
    return () => clearTimeout(timer);
  }, [id, onDismiss]);

  return (
    <div className="toast" data-kind={kind} onClick={() => onDismiss(id)}>
      {message}
    </div>
  );
}
