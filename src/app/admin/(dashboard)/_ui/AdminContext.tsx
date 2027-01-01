"use client";

import { createContext, useContext } from "react";
import type { Admin } from "../../client";

type AdminContextValue = {
  admin: Admin;
  /** Reviews waiting for a decision, shown on the sidebar. */
  pendingReviews: number;
  /** Orders nobody has confirmed yet. */
  pendingOrders: number;
  refreshCounts: () => void;
};

export const AdminContext = createContext<AdminContextValue | null>(null);

/** The signed-in admin. Only usable inside the dashboard layout, which waits for the session check. */
export function useAdmin(): AdminContextValue {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin must be used inside the admin dashboard layout");
  return value;
}
