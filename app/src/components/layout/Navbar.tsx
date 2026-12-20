import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Book, BookOpen, LayoutDashboard, Menu, Search, ShieldAlert, Users, Wrench, X, Cog } from 'lucide-react'
import { DATASET_GROUPS } from '@/config/navigation'
import { getDataSetMeta } from '@/utils/data'
import { useAppStore } from '@/store/useAppStore'

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: 'Início', path: '/' },
  { icon: Users, label: 'Personagens', path: '/characters' },
  { icon: Users, label: 'Jogador', path: '/classes' },
  { icon: Book, label: 'Regras', path: '/variantrules' },
  { icon: ShieldAlert, label: 'Mestre', path: '/bestiary' },
  { icon: BookOpen, label: 'Referências', path: '/actions' },
  { icon: Wrench, label: 'Ferramentas', path: '/search' },
  { icon: Cog, label: 'Configurações', path: '/settings' },
]

export function Navbar() {
  const { theme, toggleTheme, sidebarOpen, setSidebarOpen } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault()
    const query = searchQuery.trim()
    if (!query) return
    navigate(`/search?q=${encodeURIComponent(query)}`)
    setSearchQuery('')
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 border-b border-white/10 bg-black/50 backdrop-blur-md" aria-label="Navegação principal">
      <div className="flex items-center justify-between px-4 py-3 lg:px-6">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="lg:hidden p-2 text-muted hover:text-fg transition-colors rounded-md"
          aria-label={sidebarOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
          aria-expanded={sidebarOpen}
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tight no-underline hover:no-underline" aria-label="Página inicial">
          <svg className="w-6 h-6 text-yellow-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
          projeto-dnd
        </Link>

        <form onSubmit={handleSearch} className="hidden md:flex items-center gap-2 max-w-md w-full mx-auto px-4" role="search">
          <input
            type="search"
            className="input w-full"
            placeholder="Buscar magias, monstros, itens, classes…"
            aria-label="Busca global"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
          <button type="submit" className="btn btn-primary" aria-label="Pesquisar">
            <Search className="w-4 h-4" />
          </button>
        </form>

        <button
          onClick={toggleTheme}
          className="p-2 text-muted hover:text-fg transition-colors rounded-md"
          aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
      </div>
    </nav>
  )
}

export function SidebarPanel() {
  const { sidebarOpen, setSidebarOpen, theme, toggleTheme } = useAppStore()
  const location = useLocation()

  return (
    <>
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Fechar menu"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto bg-card border-r border-white/10 transform transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:hidden`}
        aria-label="Menu lateral"
      >
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h2 className="font-bold text-lg">Menu</h2>
          <button onClick={() => setSidebarOpen(false)} className="p-1 text-muted hover:text-fg rounded-md" aria-label="Fechar menu lateral">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-4 space-y-1" aria-label="Navegação principal">
          {NAV_ITEMS.map(({ icon: Icon, label, path }) => (
            <Link
              key={label}
              to={path}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === path ? 'bg-white/5 text-accent' : 'text-muted hover:bg-white/5 hover:text-fg'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>

        {DATASET_GROUPS.map((group) => (
          <section key={group.title} className="px-4 pt-4" aria-label={group.title}>
            <h3 className="px-3 mb-1 text-xs font-semibold tracking-wider uppercase text-muted">{group.title}</h3>
            <div className="space-y-1">
              {group.items.map((dataset) => {
                const meta = getDataSetMeta(dataset)
                if (!meta) return null
                const path = `/${dataset}`
                return (
                  <Link
                    key={dataset}
                    to={path}
                    onClick={() => setSidebarOpen(false)}
                    className={`block px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      location.pathname === path ? 'bg-white/5 text-accent' : 'text-muted hover:bg-white/5 hover:text-fg'
                    }`}
                  >
                    {meta.label}
                  </Link>
                )
              })}
            </div>
          </section>
        ))}

        <div className="mt-6 p-4 border-t border-white/10">
          <button onClick={toggleTheme} className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted hover:text-fg transition-colors rounded-md">
            {theme === 'dark' ? '☀️ Usar tema claro' : '🌙 Usar tema escuro'}
          </button>
        </div>
      </aside>
    </>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-black/30 mt-auto py-4" aria-label="Rodapé">
      <div className="container mx-auto px-4 text-xs text-muted text-center">
        versão 2.0.0 &bull; projeto-dnd &bull; D&D 5ª Edição
      </div>
    </footer>
  )
}
