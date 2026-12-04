"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export interface Operator {
  id: string;
  label: string;
}

/** The approved Operators. Empty for Operators themselves, who see only their own runs anyway. */
export function useOperators(): Operator[] {
  const { user } = useAuth();
  const [operators, setOperators] = useState<Operator[]>([]);
  const allowed = !!user && user.role !== "operator";
  useEffect(() => {
    if (!allowed) return;
    api
      .get<Operator[]>("/assignments/operators")
      .then(setOperators)
      .catch(() => {});
  }, [allowed]);
  return operators;
}

export const assignRuns = (runIds: string[], operatorId: string | null) => api.post("/assignments", { runIds, operatorId });

/** Who has this run. A Super Admin changes it here; an Observer only reads it. */
export function AssignSelect({ runId, assignedTo, operators }: { runId: string; assignedTo?: string; operators: Operator[] }) {
  const { isSuperAdmin, isOperator } = useAuth();
  const [value, setValue] = useState(assignedTo ?? "");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setValue(assignedTo ?? ""), [assignedTo]);

  if (isOperator) return null;
  const known = operators.find((o) => o.id === value);
  if (!isSuperAdmin) {
    return <span className="text-[11px] font-mono text-text-dim">{value ? `Operator: ${known?.label ?? "removed"}` : "Not assigned"}</span>;
  }

  async function change(next: string) {
    const before = value;
    setValue(next);
    setError(null);
    try {
      await assignRuns([runId], next || null);
    } catch (e) {
      setValue(before);
      setError(e instanceof ApiError ? e.message : "Could not assign");
    }
  }

  return (
    <span className="relative z-10 inline-flex items-center gap-2">
      <select
        data-testid="assign-run"
        aria-label="Operator for this run"
        className="input !py-1 !text-xs !w-auto"
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option value="">Not assigned</option>
        {value && !known && <option value={value}>Removed operator</option>}
        {operators.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <span className="text-[11px] text-danger">{error}</span>}
    </span>
  );
}
