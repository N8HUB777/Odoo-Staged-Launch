import { useGetDashboardSummary, useGetPhaseProgress, useGetRecentActivity, useGetLocationStatusBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Layers, MapPin, CheckSquare, Users, Activity, Target } from "lucide-react";
import { formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: phaseProgress, isLoading: loadingPhases } = useGetPhaseProgress();
  const { data: activity, isLoading: loadingActivity } = useGetRecentActivity({ limit: 10 });
  const { data: statusBreakdown, isLoading: loadingBreakdown } = useGetLocationStatusBreakdown();

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Mission Control</h1>
        <p className="text-muted-foreground mt-2">High-level overview of the entire Odoo POS rollout.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Overall Progress"
          value={loadingSummary ? <Skeleton className="h-8 w-16" /> : `${summary?.overallProgress || 0}%`}
          icon={Target}
          description="Completion across all tasks"
        />
        <KpiCard
          title="Active Phases"
          value={loadingSummary ? <Skeleton className="h-8 w-16" /> : `${summary?.activePhases || 0} / ${summary?.totalPhases || 0}`}
          icon={Layers}
          description="Phases currently in progress"
        />
        <KpiCard
          title="Locations Live"
          value={loadingSummary ? <Skeleton className="h-8 w-16" /> : `${summary?.completedLocations || 0} / ${summary?.totalLocations || 0}`}
          icon={MapPin}
          description={`${summary?.inProgressLocations || 0} in progress`}
        />
        <KpiCard
          title="Task Status"
          value={loadingSummary ? <Skeleton className="h-8 w-16" /> : `${summary?.completedTasks || 0} / ${summary?.totalTasks || 0}`}
          icon={CheckSquare}
          description={`${summary?.blockedTasks || 0} blocked tasks`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Phase Progress */}
          <Card>
            <CardHeader>
              <CardTitle>Phase Progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {loadingPhases ? (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (
                phaseProgress?.map((phase) => (
                  <div key={phase.phaseId} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">{phase.phaseName}</span>
                      <span className="text-muted-foreground">{phase.progress}%</span>
                    </div>
                    <Progress value={phase.progress} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{phase.completedLocations} / {phase.totalLocations} Locations Live</span>
                      <span>{phase.completedTasks} / {phase.totalTasks} Tasks</span>
                    </div>
                  </div>
                ))
              )}
              {!loadingPhases && phaseProgress?.length === 0 && (
                <div className="text-center py-6 text-muted-foreground">No phases created yet.</div>
              )}
            </CardContent>
          </Card>

          {/* Location Status Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Location Status</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingBreakdown ? (
                <div className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-4 justify-between">
                  {statusBreakdown?.map((item) => (
                    <div key={item.status} className="flex-1 p-4 rounded-lg bg-slate-50 border">
                      <div className="text-sm font-medium text-muted-foreground capitalize">{item.status.replace('_', ' ')}</div>
                      <div className="text-2xl font-bold mt-1 text-foreground">{item.count}</div>
                    </div>
                  ))}
                  {!loadingBreakdown && statusBreakdown?.length === 0 && (
                    <div className="text-center py-6 text-muted-foreground w-full">No location data available.</div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Activity Feed */}
        <div className="space-y-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingActivity ? (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (
                <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                  {activity?.map((item) => (
                    <div key={item.id} className="relative flex items-start gap-4">
                      <div className="mt-1 h-3 w-3 rounded-full border-2 border-primary bg-background ring-4 ring-background z-10" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">
                          {item.description}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDate(item.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {!loadingActivity && activity?.length === 0 && (
                    <div className="text-center py-4 text-muted-foreground text-sm">No recent activity.</div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, description }: { title: string, value: React.ReactNode, icon: React.ElementType, description: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}
