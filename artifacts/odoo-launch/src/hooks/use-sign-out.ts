import { useClerk } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";

export function useSignOut() {
  const { signOut } = useClerk();
  const qc = useQueryClient();
  return () => {
    qc.clear();
    signOut();
  };
}
