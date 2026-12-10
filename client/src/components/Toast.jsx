import { useEffect } from 'react';

// Small message at the bottom of the screen, with an optional action like "Undo".
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, toast.action ? 6000 : 3000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          className="btn btn-small btn-secondary toast-action"
          onClick={() => {
            toast.action.onClick();
            onClose();
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}
