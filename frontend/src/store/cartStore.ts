import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SubMenuItem {
  subMenuItemId: string;
  quantity: number;
}

interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  notes?: string;
  allergies?: string;
  subMenuItems?: SubMenuItem[];
}

interface CartStore {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  updateItem: (index: number, updates: Partial<CartItem>) => void;
  removeItem: (index: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) =>
        set((state) => {
          // Check if exact same item with same sub-items exists
          const existingIndex = state.items.findIndex((i) => {
            if (i.menuItemId !== item.menuItemId) return false;

            // Compare sub-items
            const iSubItems = i.subMenuItems || [];
            const itemSubItems = item.subMenuItems || [];

            if (iSubItems.length !== itemSubItems.length) return false;

            // Check if all sub-items match
            return iSubItems.every((sub) =>
              itemSubItems.some(
                (s) =>
                  s.subMenuItemId === sub.subMenuItemId &&
                  s.quantity === sub.quantity,
              ),
            );
          });

          if (existingIndex >= 0) {
            const newItems = [...state.items];
            newItems[existingIndex].quantity += item.quantity;
            return { items: newItems };
          }
          return { items: [...state.items, item] };
        }),

      updateItem: (index, updates) =>
        set((state) => {
          const newItems = [...state.items];
          if (index >= 0 && index < newItems.length) {
            newItems[index] = { ...newItems[index], ...updates };
          }
          return { items: newItems };
        }),

      removeItem: (index) =>
        set((state) => ({
          items: state.items.filter((_, i) => i !== index),
        })),

      clearCart: () => set({ items: [] }),

      getTotalItems: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      getSubtotal: () => {
        return get().items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0,
        );
      },
    }),
    {
      name: "cart-storage",
    },
  ),
);
