import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

type Props = { children: ReactNode }
type State = { error: Error | null }

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-6">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-sm leading-6 text-muted">
          TWB Sound hit an unexpected error. You can try the screen again. If it keeps happening, reload the page.
        </p>
        <Button className="self-start" onClick={() => this.setState({ error: null })}>Try again</Button>
      </main>
    )
  }
}
