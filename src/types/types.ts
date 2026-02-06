export type ToastType = "success" | "error" | "warning" | "info";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
  updatedAt: number;
}

export type ToastInput = Omit<Toast, "id" | "updatedAt">;

export interface ToastContextValue {
  addToast: (toast: ToastInput) => void;
  removeToast: (id: string) => void;
}
