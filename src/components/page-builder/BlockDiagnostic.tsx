import { sanitizeForLog } from "@/lib/log";

export type DiagnosticReason = "unknown-type" | "invalid-block" | "invalid-props" | "render-error";

const messages: Record<DiagnosticReason, string> = {
  "unknown-type": "Unknown component type",
  "invalid-block": "Invalid block",
  "invalid-props": "Invalid props",
  "render-error": "Block failed to render",
};

/**
 * Placeholder shown only when diagnostics are on (development and tests) so
 * content editors can see what went wrong. In production the block renders nothing.
 */
export function BlockDiagnostic({ reason, type }: { reason: DiagnosticReason; type?: unknown }) {
  return (
    <div
      role="note"
      data-testid="block-diagnostic"
      data-reason={reason}
      className="mx-auto my-4 max-w-3xl rounded-lg border-2 border-dashed border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-900"
    >
      <strong>{messages[reason]}</strong>
      {type !== undefined && <>: “{sanitizeForLog(type, 60)}”</>}
      <span className="block text-xs text-amber-800">This notice is only visible in development.</span>
    </div>
  );
}
