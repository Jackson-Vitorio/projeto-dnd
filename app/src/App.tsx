import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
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
import { DataListPage } from "@/components/pages/DataListPage"
import { NotFoundPage } from "@/components/pages/NotFoundPage"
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
          {/* Páginas principais */}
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
          
          {/* Personagens */}
          <Route path="/characters" element={<CharactersListPage />} />
          <Route path="/characters/create" element={<CharacterCreatePage />} />
          <Route path="/characters/:id" element={<CharacterSheetPage />} />
          
          {/* Páginas de dados genéricas - listas */}
          <Route path="/actions" element={<DataListPage />} />
          <Route path="/variantrules" element={<DataListPage />} />
          <Route path="/encounters" element={<DataListPage />} />
          <Route path="/trapshazards" element={<DataListPage />} />
          <Route path="/objects" element={<DataListPage />} />
          <Route path="/vehicles" element={<DataListPage />} />
          <Route path="/cultsboons" element={<DataListPage />} />
          <Route path="/bastions" element={<DataListPage />} />
          <Route path="/decks" element={<DataListPage />} />
          <Route path="/optionalfeatures" element={<DataListPage />} />
          <Route path="/psionics" element={<DataListPage />} />
          <Route path="/rewards" element={<DataListPage />} />
          <Route path="/magicvariants" element={<DataListPage />} />
          <Route path="/recipes" element={<DataListPage />} />
          <Route path="/senses" element={<DataListPage />} />
          <Route path="/skills" element={<DataListPage />} />
          <Route path="/tables" element={<DataListPage />} />
          <Route path="/names" element={<DataListPage />} />
          <Route path="/languages" element={<DataListPage />} />
          
          {/* Detalhes de itens de dados */}
          <Route path="/:dataset/:name" element={<DataDetailPage />} />
          
          {/* 404 - Rota não encontrada (deve ser a última) */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
