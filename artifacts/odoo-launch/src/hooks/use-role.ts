import { useQuery } from "@tanstack/react-query";

type Role = "admin" | "editor";

async function fetchRole(): Promise<Role> {
  const res = await fetch("/api/me/role", { credentials: "include" });
  if (!res.ok) return "editor";
  const data = await res.json();
  return data.role as Role;
}

export function useRole() {
  const { data: role, isLoading } = useQuery({
    queryKey: ["me", "role"],
    queryFn: fetchRole,
    staleTime: 5 * 60 * 1000,
  });

  return {
    role: role ?? "editor",
    isAdmin: role === "admin",
    isLoading,
  };
}
