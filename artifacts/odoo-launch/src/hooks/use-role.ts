import { useQuery, useQueryClient } from "@tanstack/react-query";

type Role = "admin" | "editor";
type Status = "pending" | "approved" | "denied";

interface RoleResponse {
  role: Role;
  status: Status;
}

async function fetchRole(): Promise<RoleResponse> {
  const res = await fetch("/api/me/role", { credentials: "include" });
  if (!res.ok) throw new Error("Failed to fetch role");
  return res.json();
}

export function useRole() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["me", "role"],
    queryFn: fetchRole,
    staleTime: 15 * 1000,
    retry: 2,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "pending" ? 5000 : 30 * 1000;
    },
    refetchOnWindowFocus: true,
  });

  return {
    role: data?.role ?? "editor",
    status: data?.status ?? (isError ? "error" : "pending"),
    isAdmin: data?.role === "admin",
    isApproved: data?.status === "approved",
    isPending: data?.status === "pending",
    isDenied: data?.status === "denied",
    isLoading,
    isError,
  };
}

export function useRefetchRole() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["me", "role"] });
}
