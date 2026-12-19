import { Link } from "react-router-dom"
import { Home, RotateCcw, Search } from "lucide-react"
import { Button } from "@/components/ui/button"

export function NotFoundPage() {
  return (
    <div className="page-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <div className="mb-6 flex items-center justify-center gap-2">
        <Search className="size-12 text-muted/50" />
        <span className="text-6xl font-bold text-muted/30">404</span>
      </div>
      <h1 className="mb-2 text-3xl font-bold">Página não encontrada</h1>
      <p className="mb-8 max-w-md text-muted">
        A rota que você tentou acessar não existe. Pode ser um link desatualizado ou uma funcionalidade ainda não implementada.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button onClick={() => window.history.back()} variant="outline">
          <RotateCcw className="mr-2 size-4" />
          Voltar
        </Button>
        <Link to="/" className="btn bg-accent px-4 py-2 rounded-md font-medium text-white hover:bg-blue-600">
          <Home className="mr-2 inline size-4" />
          Ir para o início
        </Link>
      </div>
    </div>
  )
}