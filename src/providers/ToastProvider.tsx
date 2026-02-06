import React, { useCallback, useMemo, useState, type ReactNode } from "react";
import type { Toast, ToastInput } from "@app-types/types";
import { ToastItem } from "@components/ToastItem";
import { ToastContext } from "@context/ToastContext";

const DEFAULT_DURATION = 3000;

export const ToastProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback((toast: ToastInput) => {
    setToasts((prev) => {
      const existing = prev.find(
        (item) => item.message === toast.message && item.type === toast.type,
      );

      if (existing) {
        return prev.map((item) =>
          item.id === existing.id
            ? {
                ...item,
                duration: toast.duration ?? item.duration ?? DEFAULT_DURATION,
                updatedAt: Date.now(),
              }
            : item,
        );
      }

      return [
        ...prev,
        {
          ...toast,
          id: createToastId(),
          duration: toast.duration ?? DEFAULT_DURATION,
          updatedAt: Date.now(),
        },
      ];
    });
  }, []);

  const value = useMemo(
    () => ({ addToast, removeToast }),
    [addToast, removeToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-list" aria-live="polite">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

function createToastId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
