import { 
  useListTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  useListLocations,
  useListPhases,
  useListTeamMembers,
  getListTasksQueryKey,
  Task
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Plus, Search, Edit2, Trash2 } from "lucide-react";
import { TaskStatusBadge, TaskPriorityBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { ListTasksStatus } from "@workspace/api-zod/src/generated/types";
import { useRole } from "@/hooks/use-role";
import { EntityNotes } from "@/components/entity-notes";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

export default function Tasks() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const { isAdmin } = useRole();

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: tasks, isLoading } = useListTasks({
    status: statusFilter !== "all" ? (statusFilter as ListTasksStatus) : undefined,
    phaseId: phaseFilter !== "all" ? parseInt(phaseFilter) : undefined
  });
  
  const { data: phases } = useListPhases();
  const { data: locations } = useListLocations();
  const { data: team } = useListTeamMembers();

  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    phaseId: "",
    locationId: "none",
    assigneeId: "none",
    status: "todo" as any,
    priority: "medium" as any,
    category: "software" as any,
    dueDate: ""
  });

  const handleOpenDialog = (task?: Task) => {
    if (task) {
      setEditingTask(task);
      setFormData({
        title: task.title,
        description: task.description || "",
        phaseId: task.phaseId.toString(),
        locationId: task.locationId ? task.locationId.toString() : "none",
        assigneeId: task.assigneeId ? task.assigneeId.toString() : "none",
        status: task.status,
        priority: task.priority,
        category: task.category,
        dueDate: task.dueDate ? task.dueDate.split('T')[0] : ""
      });
    } else {
      setEditingTask(null);
      setFormData({
        title: "",
        description: "",
        phaseId: phases && phases.length > 0 ? phases[0].id.toString() : "",
        locationId: "none",
        assigneeId: "none",
        status: "todo",
        priority: "medium",
        category: "software",
        dueDate: ""
      });
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!formData.title || !formData.phaseId || !formData.category) return;

    const payload = {
      title: formData.title,
      description: formData.description || null,
      phaseId: parseInt(formData.phaseId),
      locationId: formData.locationId !== "none" ? parseInt(formData.locationId) : null,
      assigneeId: formData.assigneeId !== "none" ? parseInt(formData.assigneeId) : null,
      status: formData.status,
      priority: formData.priority,
      category: formData.category,
      dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
    };

    if (editingTask) {
      updateTask.mutate({ id: editingTask.id, data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
          setIsDialogOpen(false);
          toast({ title: "Task updated successfully" });
        }
      });
    } else {
      createTask.mutate({ data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
          setIsDialogOpen(false);
          toast({ title: "Task created successfully" });
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this task?")) {
      deleteTask.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
          toast({ title: "Task deleted" });
        }
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
          <p className="text-muted-foreground mt-2">Checklist and assignments for rollout.</p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-end md:items-center bg-card p-4 rounded-lg border shadow-sm">
        <div className="flex-1 w-full relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search tasks..." className="pl-9 w-full" />
        </div>
        <div className="flex gap-4 w-full md:w-auto">
          <Select value={phaseFilter} onValueChange={setPhaseFilter}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder="All Phases" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Phases</SelectItem>
              {phases?.map(p => (
                <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="done">Done</SelectItem>
              <SelectItem value="blocked">Blocked</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-card border rounded-lg shadow-sm overflow-hidden">
        <div className="grid grid-cols-12 gap-4 p-4 border-b bg-muted/50 font-medium text-sm text-muted-foreground">
          <div className="col-span-5">Task</div>
          <div className="col-span-2">Context</div>
          <div className="col-span-2">Assignee</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-2">Due Date</div>
        </div>
        
        <div className="divide-y">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="p-4 grid grid-cols-12 gap-4 items-center">
                <Skeleton className="h-6 w-full col-span-5" />
                <Skeleton className="h-6 w-full col-span-2" />
                <Skeleton className="h-6 w-full col-span-2" />
                <Skeleton className="h-6 w-full col-span-1" />
                <Skeleton className="h-6 w-full col-span-2" />
              </div>
            ))
          ) : (
            tasks?.map((task) => {
              const location = locations?.find(l => l.id === task.locationId);
              const phase = phases?.find(p => p.id === task.phaseId);
              const assignee = team?.find(t => t.id === task.assigneeId);
              
              return (
                <div key={task.id} className="p-4 grid grid-cols-12 gap-4 items-center hover:bg-muted/30 transition-colors group">
                  <div className="col-span-5">
                    <div className="font-medium text-foreground">{task.title}</div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                      <span className="uppercase tracking-wider font-semibold opacity-75">{task.category.replace('_', ' ')}</span>
                      <TaskPriorityBadge priority={task.priority} />
                    </div>
                  </div>
                  <div className="col-span-2 text-sm text-muted-foreground">
                    <div className="truncate" title={phase?.name}>{phase?.name || `Phase ${task.phaseId}`}</div>
                    {location && <div className="truncate mt-1 text-xs" title={location.name}>@ {location.name}</div>}
                  </div>
                  <div className="col-span-2 text-sm">
                    {assignee ? (
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-medium shrink-0">
                          {assignee.name.charAt(0)}
                        </div>
                        <span className="truncate">{assignee.name}</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground italic">Unassigned</span>
                    )}
                  </div>
                  <div className="col-span-1">
                    <TaskStatusBadge status={task.status} />
                  </div>
                  <div className="col-span-2 text-sm text-muted-foreground flex justify-between items-center">
                    <span>{formatDate(task.dueDate)}</span>
                    <div className="flex items-center gap-1">
                      <EntityNotes entityType="task" entityId={task.id} entityLabel={task.title} variant="icon" />
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialog(task)}>
                          <Edit2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                        {isAdmin && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(task.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          {!isLoading && tasks?.length === 0 && (
            <div className="text-center py-12">
              <h3 className="text-lg font-medium text-foreground">No tasks found</h3>
              <p className="text-muted-foreground mt-1 mb-4">Try adjusting your filters or add a new task.</p>
              {isAdmin && <Button onClick={() => handleOpenDialog()}>Add Task</Button>}
            </div>
          )}
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>{editingTask ? "Edit Task" : "Add Task"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto px-1">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Title</label>
              <Input 
                value={formData.title} 
                onChange={(e) => setFormData({...formData, title: e.target.value})} 
                placeholder="e.g. Install POS Terminals"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Task details..."
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Category</label>
                <Select value={formData.category} onValueChange={(v: any) => setFormData({...formData, category: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hardware">Hardware</SelectItem>
                    <SelectItem value="software">Software</SelectItem>
                    <SelectItem value="training">Training</SelectItem>
                    <SelectItem value="data_migration">Data Migration</SelectItem>
                    <SelectItem value="testing">Testing</SelectItem>
                    <SelectItem value="go_live">Go Live</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Priority</label>
                <Select value={formData.priority} onValueChange={(v: any) => setFormData({...formData, priority: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={formData.status} onValueChange={(v: any) => setFormData({...formData, status: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                    <SelectItem value="blocked">Blocked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Due Date</label>
                <Input 
                  type="date" 
                  value={formData.dueDate} 
                  onChange={(e) => setFormData({...formData, dueDate: e.target.value})} 
                />
              </div>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Phase</label>
              <Select value={formData.phaseId} onValueChange={(v) => setFormData({...formData, phaseId: v})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Phase" />
                </SelectTrigger>
                <SelectContent>
                  {phases?.map(p => (
                    <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Location</label>
                <Select value={formData.locationId} onValueChange={(v) => setFormData({...formData, locationId: v})}>
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Global / No Location</SelectItem>
                    {locations?.filter(l => l.phaseId.toString() === formData.phaseId).map(l => (
                      <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Assignee</label>
                <Select value={formData.assigneeId} onValueChange={(v) => setFormData({...formData, assigneeId: v})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {team?.map(t => (
                      <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createTask.isPending || updateTask.isPending}>
              {editingTask ? "Save Changes" : "Create Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
