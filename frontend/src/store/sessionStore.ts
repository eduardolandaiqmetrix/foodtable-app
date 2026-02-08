import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SessionStore {
  restaurantId: string | null;
  tableId: string | null;
  orderId: string | null;
  qrToken: string | null;
  customerName: string | null;
  setSession: (
    restaurantId: string,
    tableId: string,
    orderId: string,
    qrToken: string,
  ) => void;
  setCustomerName: (name: string) => void;
  clearSession: () => void;
}

export const useSessionStore = create<SessionStore>()(
  persist(
    (set) => ({
      restaurantId: null,
      tableId: null,
      orderId: null,
      qrToken: null,
      customerName: null,

      setSession: (restaurantId, tableId, orderId, qrToken) => {
        set({ restaurantId, tableId, orderId, qrToken });
      },

      setCustomerName: (name) => {
        set({ customerName: name });
      },

      clearSession: () => {
        set({
          restaurantId: null,
          tableId: null,
          orderId: null,
          qrToken: null,
          customerName: null,
        });
      },
    }),
    {
      name: "session-storage",
    },
  ),
);
