import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Toast } from "@app-types/types";

interface ToastItemProps {
  toast: Toast;
  onRemove: (id: string) => void;
}

const DEFAULT_DURATION = 3000;
const EXIT_ANIMATION_MS = 200;

export const ToastItem: React.FC<ToastItemProps> = ({ toast, onRemove }) => {
  const [isVisible, setIsVisible] = useState(false);
  const remainingRef = useRef<number>(toast.duration ?? DEFAULT_DURATION);
  const startTimeRef = useRef<number>(0);
  const timeoutRef = useRef<number | null>(null);
  const isRemovingRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const triggerRemove = useCallback(() => {
    if (isRemovingRef.current) {
      return;
    }
    isRemovingRef.current = true;
    clearTimer();
    setIsVisible(false);
    window.setTimeout(() => onRemove(toast.id), EXIT_ANIMATION_MS);
  }, [clearTimer, onRemove, toast.id]);

  const scheduleRemoval = useCallback(
    (delay: number) => {
      clearTimer();
      remainingRef.current = delay;
      startTimeRef.current = Date.now();
      timeoutRef.current = window.setTimeout(triggerRemove, delay);
    },
    [clearTimer, triggerRemove],
  );

  const handleMouseEnter = () => {
    if (timeoutRef.current === null) {
      return;
    }
    const elapsed = Date.now() - startTimeRef.current;
    remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    clearTimer();
  };

  const handleMouseLeave = () => {
    if (isRemovingRef.current) {
      return;
    }
    if (remainingRef.current <= 0) {
      triggerRemove();
      return;
    }
    startTimeRef.current = Date.now();
    timeoutRef.current = window.setTimeout(triggerRemove, remainingRef.current);
  };

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => setIsVisible(true));
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    scheduleRemoval(toast.duration ?? DEFAULT_DURATION);
    return clearTimer;
  }, [toast.updatedAt, toast.duration, scheduleRemoval, clearTimer]);

  return (
    <div
      className={`toast toast-${toast.type} ${isVisible ? "toast-show" : "toast-hide"}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role="status"
    >
      <span>{toast.message}</span>
      <button onClick={triggerRemove}>×</button>
    </div>
  );
};
