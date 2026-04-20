import { useQuery, useQueryClient } from "@tanstack/react-query";

type Role = "admin" | "editor";
type Status = "pending" | "approved" | "denied";

interface RoleResponse {
  role: Role;
  status: Status;
}

export class AuthNotReadyError extends Error {
  constructor() {
    super("Clerk session not yet established");
    this.name = "AuthNotReadyError";
  }
}

async function fetchRole(): Promise<RoleResponse> {
  const res = await fetch("/api/me/role", { credentials: "include" });
  if (res.status === 401) throw new AuthNotReadyError();
  if (!res.ok) throw new Error("Failed to fetch role");
  return res.json();
}

export function useRole() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["me", "role"],
    queryFn: fetchRole,
    staleTime: 15 * 1000,
    retry: (failureCount, err) => {
      if (err instanceof AuthNotReadyError) return failureCount < 10;
      return failureCount < 2;
    },
    retryDelay: (attempt, err) => {
      if (err instanceof AuthNotReadyError) return Math.min(1000 * (attempt + 1), 5000);
      return Math.min(1000 * 2 ** attempt, 10000);
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "pending" ? 5000 : 30 * 1000;
    },
    refetchOnWindowFocus: true,
  });

  const isAuthWaiting = isError && error instanceof AuthNotReadyError;
  const isRealError = isError && !(error instanceof AuthNotReadyError);

  return {
    role: data?.role ?? "editor",
    status: data?.status ?? "pending",
    isAdmin: data?.role === "admin",
    isApproved: data?.status === "approved",
    isPending: data?.status === "pending",
    isDenied: data?.status === "denied",
    isLoading: isLoading || isAuthWaiting,
    isError: isRealError,
  };
}

export function useRefetchRole() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["me", "role"] });
}
