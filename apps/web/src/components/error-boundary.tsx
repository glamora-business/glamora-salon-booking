"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

/**
 * Keeps a failure in a non-essential widget (for example the notification bell) from taking the whole page down.
 * Renders `fallback` (nothing by default) and logs the error.
 */
export class ErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Widget crashed and was hidden:", error, info.componentStack);
  }

  render() {
    return this.state.failed
      ? (this.props.fallback ?? null)
      : this.props.children;
  }
}
