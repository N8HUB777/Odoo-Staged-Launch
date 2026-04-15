import { useQuery } from "@tanstack/react-query";

type Role = "admin" | "editor";
type Status = "pending" | "approved" | "denied";

interface RoleResponse {
  role: Role;
  status: Status;
}

async function fetchRole(): Promise<RoleResponse> {
  const res = await fetch("/api/me/role", { credentials: "include" });
  if (!res.ok) return { role: "editor", status: "pending" };
  return res.json();
}

export function useRole() {
  const { data, isLoading } = useQuery({
    queryKey: ["me", "role"],
    queryFn: fetchRole,
    staleTime: 5 * 60 * 1000,
  });

  return {
    role: data?.role ?? "editor",
    status: data?.status ?? "pending",
    isAdmin: data?.role === "admin",
    isApproved: data?.status === "approved",
    isPending: data?.status === "pending",
    isDenied: data?.status === "denied",
    isLoading,
  };
}
