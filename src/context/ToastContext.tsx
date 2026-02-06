import { createContext } from "react";
import type { ToastContextValue } from "@app-types/types";

export const ToastContext = createContext<ToastContextValue | undefined>(
  undefined,
);
