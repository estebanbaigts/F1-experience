import { Component, type ReactNode } from 'react'
import { describeError } from './describeError'

/**
 * Scenery the film can do without: if it fails to load, it is left out (with a warning in the
 * console) instead of taking the whole scene down with it.
 */
export class OptionalPart extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn(`${this.props.name} left out: ${describeError(error)}`)
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
