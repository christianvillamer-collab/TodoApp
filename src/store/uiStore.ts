import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { storage } from '../services/storage';

export type TodoFilter = 'all' | 'active' | 'completed';

type UiState = {
  /** Client-only view preference, persisted between launches. */
  filter: TodoFilter;
  /** One-shot demo switch: the next add/toggle/delete is forced to fail. */
  failNextSave: boolean;
  setFilter: (filter: TodoFilter) => void;
  toggleFailNextSave: () => void;
  consumeFailNextSave: () => boolean;
};

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      filter: 'all',
      failNextSave: false,
      setFilter: (filter) => set({ filter }),
      toggleFailNextSave: () => set((state) => ({ failNextSave: !state.failNextSave })),
      consumeFailNextSave: () => {
        const shouldFail = get().failNextSave;
        if (shouldFail) {
          set({ failNextSave: false });
        }
        return shouldFail;
      },
    }),
    {
      name: 'todoapp.ui',
      storage: createJSONStorage(() => storage),
      // The failure switch is deliberately not persisted: it is a one-shot demo.
      partialize: (state) => ({ filter: state.filter }),
    },
  ),
);

// Selectors keep components subscribed only to the slice they read.
export const useTodoFilter = () => useUiStore((state) => state.filter);
export const useSetTodoFilter = () => useUiStore((state) => state.setFilter);
export const useFailNextSave = () => useUiStore((state) => state.failNextSave);
export const useToggleFailNextSave = () => useUiStore((state) => state.toggleFailNextSave);
