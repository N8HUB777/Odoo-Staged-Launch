import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Trash2, Users, Clock, ShieldCheck, ShieldX } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface SiteUser {
  id: number;
  clerkUserId: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
}

async function fetchUsers(): Promise<SiteUser[]> {
  const res = await fetch("/api/admin/users", { credentials: "include" });
  if (!res.ok) throw new Error("Failed to fetch users");
  return res.json();
}

async function patchUser(clerkUserId: string, action: "approve" | "deny") {
  const res = await fetch(`/api/admin/users/${clerkUserId}/${action}`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to update user");
  return res.json();
}

async function deleteUser(clerkUserId: string) {
  const res = await fetch(`/api/admin/users/${clerkUserId}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to delete user");
}

function StatusBadge({ status }: { status: string }) {
  if (status === "pending") return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 gap-1"><Clock className="h-3 w-3" /> Pending</Badge>;
  if (status === "approved") return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 gap-1"><ShieldCheck className="h-3 w-3" /> Approved</Badge>;
  if (status === "denied") return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 gap-1"><ShieldX className="h-3 w-3" /> Denied</Badge>;
  return null;
}

export function UserManagement() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: fetchUsers,
    refetchInterval: 15000,
  });

  const approveMutation = useMutation({
    mutationFn: (clerkUserId: string) => patchUser(clerkUserId, "approve"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      toast({ title: "User approved — they now have access." });
    },
  });

  const denyMutation = useMutation({
    mutationFn: (clerkUserId: string) => patchUser(clerkUserId, "deny"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      toast({ title: "User denied." });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (clerkUserId: string) => deleteUser(clerkUserId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      toast({ title: "Notification dismissed." });
    },
  });

  const pendingUsers = users?.filter((u) => u.status === "pending") ?? [];
  const otherUsers = users?.filter((u) => u.status !== "pending") ?? [];

  return (
    <Card className="border-primary/20 bg-primary/[0.02]">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Users className="h-4 w-4 text-primary" />
          Site Access Management
          {pendingUsers.length > 0 && (
            <Badge className="bg-amber-500 text-white ml-1">{pendingUsers.length} pending</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : users?.length === 0 ? (
          <p className="text-sm text-muted-foreground py-2">No user requests yet.</p>
        ) : (
          <div className="space-y-2">
            {[...pendingUsers, ...otherUsers].map((user) => (
              <div
                key={user.clerkUserId}
                className="flex items-center justify-between p-3 rounded-lg border bg-white gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold shrink-0">
                    {user.email ? user.email.charAt(0).toUpperCase() : "?"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {user.email || <span className="text-muted-foreground italic">Email not yet synced — they must log in first</span>}
                    </p>
                    <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={user.status} />
                  {user.status === "pending" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-green-700 border-green-200 hover:bg-green-50 gap-1"
                        onClick={() => approveMutation.mutate(user.clerkUserId)}
                        disabled={approveMutation.isPending}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-red-700 border-red-200 hover:bg-red-50 gap-1"
                        onClick={() => denyMutation.mutate(user.clerkUserId)}
                        disabled={denyMutation.isPending}
                      >
                        <XCircle className="h-3.5 w-3.5" /> Deny
                      </Button>
                    </>
                  )}
                  {user.status === "denied" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-green-700 border-green-200 hover:bg-green-50 gap-1"
                      onClick={() => approveMutation.mutate(user.clerkUserId)}
                      disabled={approveMutation.isPending}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                  )}
                  {user.status === "approved" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-red-700 border-red-200 hover:bg-red-50 gap-1"
                      onClick={() => denyMutation.mutate(user.clerkUserId)}
                      disabled={denyMutation.isPending}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Deny
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Dismiss notification"
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                    onClick={() => deleteMutation.mutate(user.clerkUserId)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
