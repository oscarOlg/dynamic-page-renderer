"use client";

import { Component, type ReactNode } from "react";
import { warn } from "@/lib/log";
import { BlockDiagnostic } from "./BlockDiagnostic";

interface Props {
  blockType: string;
  showDiagnostics: boolean;
  children: ReactNode;
}

interface State {
  failed: boolean;
}

/** Isolates one block: if it throws while rendering, the rest of the page still renders. */
export class BlockErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    warn("Block failed to render", {
      type: this.props.blockType,
      error: error instanceof Error ? error.message : error,
    });
  }

  render() {
    if (this.state.failed) {
      return this.props.showDiagnostics ? (
        <BlockDiagnostic reason="render-error" type={this.props.blockType} />
      ) : null;
    }
    return this.props.children;
  }
}
