import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom"
import { useEffect, type ReactNode } from "react"
import { Navbar, SidebarPanel } from "@/components/layout/Navbar"
import { HomePage } from "@/components/pages/HomePage"
import { SearchPage } from "@/components/pages/SearchPage"
import { SpellsPage } from "@/components/pages/SpellsPage"
import { ItemsPage } from "@/components/pages/ItemsPage"
import { ClassesPage } from "@/components/pages/ClassesPage"
import { BestiaryPage } from "@/components/pages/BestiaryPage"
import { RacesPage } from "@/components/pages/RacesPage"
import { FeatsPage } from "@/components/pages/FeatsPage"
import { BackgroundsPage } from "@/components/pages/BackgroundsPage"
import { ConditionsPage } from "@/components/pages/ConditionsPage"
import { DeitiesPage } from "@/components/pages/DeitiesPage"
import { CharactersListPage } from "@/components/characters/CharactersListPage"
import { CharacterCreatePage } from "@/components/characters/CharacterCreatePage"
import { CharacterSheetPage } from "@/components/characters/CharacterSheetPage"
import { DataDetailPage } from "@/components/pages/DataDetailPage"
import { DataListPage } from "@/components/pages/DataListPage"
import { NotFoundPage } from "@/components/pages/NotFoundPage"
import { ErrorBoundary } from "@/components/layout/ErrorBoundary"
import { useAppStore } from "@/store/useAppStore"

function ThemeSync() {
  const theme = useAppStore((state) => state.theme)

  useEffect(() => {
    document.documentElement.classList.toggle("theme-light", theme === "light")
    document.documentElement.style.colorScheme = theme
  }, [theme])

  return null
}

/** Contém erros de render por rota: a tela não fica azul/vazia e muda de rota limpa o erro. */
function RouteBoundary({ children }: { children: ReactNode }) {
  const location = useLocation()
  return <ErrorBoundary resetKey={location.pathname} where={location.pathname}>{children}</ErrorBoundary>
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeSync />
      <Navbar />
      <SidebarPanel />
      <main className="min-h-screen pt-16">
        <RouteBoundary>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/spells" element={<SpellsPage />} />
          <Route path="/items" element={<ItemsPage />} />
          <Route path="/classes" element={<ClassesPage />} />
          <Route path="/bestiary" element={<BestiaryPage />} />
          <Route path="/races" element={<RacesPage />} />
          <Route path="/feats" element={<FeatsPage />} />
          <Route path="/backgrounds" element={<BackgroundsPage />} />
          <Route path="/conditionsdiseases" element={<ConditionsPage />} />
          <Route path="/deities" element={<DeitiesPage />} />
          <Route path="/characters" element={<CharactersListPage />} />
          <Route path="/characters/create" element={<CharacterCreatePage />} />
          <Route path="/characters/:id" element={<CharacterSheetPage />} />
          <Route path="/:dataset" element={<DataListPage />} />
          <Route path="/:dataset/:name" element={<DataDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </RouteBoundary>
      </main>
    </BrowserRouter>
  )
}
