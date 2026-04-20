import { useSignOut } from "@/hooks/use-sign-out";
import { useRole, useRefetchRole } from "@/hooks/use-role";
import { Clock, ShieldX, Loader2, WifiOff, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";

function PendingScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 px-4">
      <div className="bg-white rounded-2xl shadow-lg p-10 max-w-md w-full text-center space-y-5 border">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-full bg-amber-100 flex items-center justify-center">
            <Clock className="h-8 w-8 text-amber-500" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-foreground">Awaiting Approval</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Your account has been created and is pending admin review. You'll be
          notified once access is granted.
        </p>
        <p className="text-xs text-muted-foreground">
          This page checks automatically — you'll be let in as soon as an admin approves your account.
        </p>
        <Button variant="outline" className="w-full" onClick={onSignOut}>
          Sign Out
        </Button>
      </div>
    </div>
  );
}

function DeniedScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 px-4">
      <div className="bg-white rounded-2xl shadow-lg p-10 max-w-md w-full text-center space-y-5 border">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
            <ShieldX className="h-8 w-8 text-red-500" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Your request for access has been denied. Please contact your
          administrator if you believe this is an error.
        </p>
        <Button variant="outline" className="w-full" onClick={onSignOut}>
          Sign Out
        </Button>
      </div>
    </div>
  );
}

function ErrorScreen({ onRetry, onSignOut }: { onRetry: () => void; onSignOut: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 px-4">
      <div className="bg-white rounded-2xl shadow-lg p-10 max-w-md w-full text-center space-y-5 border">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center">
            <WifiOff className="h-8 w-8 text-slate-400" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-foreground">Connection Error</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Could not reach the server. Please check your connection and try again.
        </p>
        <Button className="w-full" onClick={onRetry}>
          Retry
        </Button>
        <Button variant="outline" className="w-full" onClick={onSignOut}>
          Sign Out
        </Button>
      </div>
    </div>
  );
}

function SessionExpiredScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 px-4">
      <div className="bg-white rounded-2xl shadow-lg p-10 max-w-md w-full text-center space-y-5 border">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center">
            <KeyRound className="h-8 w-8 text-blue-500" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-foreground">Session Expired</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Your sign-in session is no longer valid. Please sign out and sign back in to continue.
        </p>
        <Button className="w-full" onClick={onSignOut}>
          Sign Out & Sign Back In
        </Button>
      </div>
    </div>
  );
}

export function AccessGate({ children }: { children: React.ReactNode }) {
  const { status, isLoading, isError, isAuthExpired } = useRole();
  const signOut = useSignOut();
  const refetch = useRefetchRole();

  if (isAuthExpired) return <SessionExpiredScreen onSignOut={signOut} />;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError) return <ErrorScreen onRetry={refetch} onSignOut={signOut} />;
  if (status === "pending") return <PendingScreen onSignOut={signOut} />;
  if (status === "denied") return <DeniedScreen onSignOut={signOut} />;

  return <>{children}</>;
}
