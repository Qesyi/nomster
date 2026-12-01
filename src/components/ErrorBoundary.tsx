import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '../lib/monitoring'
import { MessageScreen } from './StatusScreens'

interface State { failed: boolean }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, { componentStack: info.componentStack })
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div id="app">
        <MessageScreen title="Something broke" action={{ label: 'Reload', onClick: () => location.reload() }}>
          Sorry about that. Reloading usually fixes it, and your room will still be there.
        </MessageScreen>
      </div>
    )
  }
}
