import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** Quando muda (ex.: a rota), o erro é limpo e a página tenta renderizar de novo. */
  resetKey?: string
  /** Onde o erro aconteceu (aparece na mensagem). */
  where?: string
}

interface State {
  error: Error | null
}

/**
 * Evita a "tela azul" (árvore do React desmontada por um erro de render).
 * Mostra o erro na tela, com botões para tentar de novo / voltar.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: unknown): State {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[ErrorBoundary${this.props.where ? ` ${this.props.where}` : ''}]`, error, info.componentStack)
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div role="alert" className="mx-auto max-w-2xl space-y-4 p-6 text-center">
        <h1 className="text-2xl font-bold text-fg">Algo deu errado nesta tela</h1>
        <p className="text-muted">O erro foi contido para o app não fechar. Você pode tentar de novo ou voltar.</p>
        <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border border-red-500/30 bg-red-950/20 p-3 text-left text-xs text-red-300">
          {error.message}
        </pre>
        <div className="flex justify-center gap-2">
          <button type="button" className="btn border border-white/10 px-4 py-2 rounded-md text-fg hover:bg-white/5" onClick={() => this.setState({ error: null })}>
            Tentar de novo
          </button>
          <button type="button" className="btn border border-white/10 px-4 py-2 rounded-md text-fg hover:bg-white/5" onClick={() => window.history.back()}>
            Voltar
          </button>
          <a href="/" className="btn bg-accent px-4 py-2 rounded-md text-white">Início</a>
        </div>
      </div>
    )
  }
}
