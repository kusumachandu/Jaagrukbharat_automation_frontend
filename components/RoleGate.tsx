"use client";

import { ReactNode, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

// Where an Operator may go. The server refuses everything else anyway; this keeps them from landing on a page
// that could only show errors.
const OPERATOR_PAGES = /^\/(sessions|campaigns|runs\/[^/]+|session\/|start\/|login|signup)/;

export function RoleGate({ children }: { children: ReactNode }) {
  const { isOperator } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const blocked = isOperator && !OPERATOR_PAGES.test(pathname ?? "/");

  useEffect(() => {
    if (blocked) router.replace("/sessions");
  }, [blocked, router]);

  return blocked ? null : <>{children}</>;
}
