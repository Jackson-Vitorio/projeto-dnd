import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'

export interface AppState {
  theme: 'dark' | 'light'
  language: 'pt-BR'
  sidebarOpen: boolean
  viewType: 'list' | 'grid'
  toggleTheme: () => void
  setSidebarOpen: (open: boolean) => void
  setViewType: (type: 'list' | 'grid') => void
  setLanguage: (lang: 'pt-BR') => void
}

export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set) => ({
        theme: 'dark',
        language: 'pt-BR',
        sidebarOpen: false,
        viewType: 'list',
        toggleTheme: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
        setSidebarOpen: (open) => set({ sidebarOpen: open }),
        setViewType: (type) => set({ viewType: type }),
        setLanguage: (lang) => set({ language: lang }),
      }),
      {
        name: 'projeto-dnd-storage',
        partialize: (state) => ({ theme: state.theme, sidebarOpen: state.sidebarOpen, viewType: state.viewType, language: state.language }),
      }
    )
  )
)
