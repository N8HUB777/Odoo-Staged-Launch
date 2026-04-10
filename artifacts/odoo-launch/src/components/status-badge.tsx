import { Badge } from "@/components/ui/badge";

export function PhaseStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "planned": return <Badge variant="secondary" className="bg-slate-100 text-slate-700 hover:bg-slate-100 border-slate-200">Planned</Badge>;
    case "active": return <Badge variant="default" className="bg-primary text-primary-foreground hover:bg-primary">Active</Badge>;
    case "completed": return <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200">Completed</Badge>;
    default: return <Badge variant="outline">{status}</Badge>;
  }
}

export function LocationStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "pending": return <Badge variant="secondary" className="bg-slate-100 text-slate-700 hover:bg-slate-100 border-slate-200">Pending</Badge>;
    case "in_progress": return <Badge variant="default" className="bg-blue-100 text-blue-800 hover:bg-blue-100 border-blue-200">In Progress</Badge>;
    case "completed": return <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200">Completed</Badge>;
    case "on_hold": return <Badge variant="destructive" className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200">On Hold</Badge>;
    default: return <Badge variant="outline">{status}</Badge>;
  }
}

export function TaskStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "todo": return <Badge variant="secondary" className="bg-slate-100 text-slate-700 hover:bg-slate-100 border-slate-200">To Do</Badge>;
    case "in_progress": return <Badge variant="default" className="bg-blue-100 text-blue-800 hover:bg-blue-100 border-blue-200">In Progress</Badge>;
    case "done": return <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200">Done</Badge>;
    case "blocked": return <Badge variant="destructive" className="bg-red-100 text-red-800 hover:bg-red-100 border-red-200">Blocked</Badge>;
    default: return <Badge variant="outline">{status}</Badge>;
  }
}

export function TaskPriorityBadge({ priority }: { priority: string }) {
  switch (priority) {
    case "low": return <Badge variant="outline" className="text-slate-500 border-slate-200">Low</Badge>;
    case "medium": return <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50">Medium</Badge>;
    case "high": return <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">High</Badge>;
    case "critical": return <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50">Critical</Badge>;
    default: return <Badge variant="outline">{priority}</Badge>;
  }
}
