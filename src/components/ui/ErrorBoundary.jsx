import { Component } from 'react'
import { AlertTriangle } from 'lucide-react'

/** Last line of defence so a render bug never leaves a white screen. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('TERRANOVA UI error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-semibold">Something went wrong on this page</h2>
        <p className="mt-2 max-w-md text-sm text-ink/60">{String(this.state.error?.message || this.state.error)}</p>
        <button className="btn-primary mt-6" onClick={() => this.setState({ error: null })}>
          Try again
        </button>
      </div>
    )
  }
}
