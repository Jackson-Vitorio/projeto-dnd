import { BrowserRouter, Routes, Route } from "react-router-dom"
import { useEffect } from "react"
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
import { useAppStore } from "@/store/useAppStore"

function ThemeSync() {
  const theme = useAppStore((state) => state.theme)

  useEffect(() => {
    document.documentElement.classList.toggle("theme-light", theme === "light")
    document.documentElement.style.colorScheme = theme
  }, [theme])

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeSync />
      <Navbar />
      <SidebarPanel />
      <main className="min-h-screen pt-16">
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
          <Route path="/:dataset/:name" element={<DataDetailPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
