// Mirrors OPERATOR_MAX_RETRIES on the server, which is what enforces it.
const OPERATOR_MAX_RETRIES = 3;

/** Why an Operator can't retry this run, or null if they can. */
export function operatorRetryBlock(run: { retryNumber?: number; retried?: boolean }): string | null {
  if (run.retried) return "Already retried — use the newest attempt";
  if ((run.retryNumber ?? 0) >= OPERATOR_MAX_RETRIES) return "No retries left";
  return null;
}
