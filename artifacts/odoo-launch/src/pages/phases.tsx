import { useState } from "react";
import { 
  useListPhases, 
  useCreatePhase, 
  useUpdatePhase, 
  useDeletePhase,
  getListPhasesQueryKey,
  Phase
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Edit2, Trash2, Layers } from "lucide-react";
import { PhaseStatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { CreatePhaseBodyStatus, UpdatePhaseBodyStatus } from "@workspace/api-zod/src/generated/types";
import { useRole } from "@/hooks/use-role";
import { EntityNotes } from "@/components/entity-notes";

export default function Phases() {
  const { data: phases, isLoading } = useListPhases();
  const { isAdmin } = useRole();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createPhase = useCreatePhase();
  const updatePhase = useUpdatePhase();
  const deletePhase = useDeletePhase();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPhase, setEditingPhase] = useState<Phase | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    orderIndex: "1",
    startDate: "",
    endDate: "",
    status: "planned" as CreatePhaseBodyStatus | UpdatePhaseBodyStatus
  });

  const handleOpenDialog = (phase?: Phase) => {
    if (phase) {
      setEditingPhase(phase);
      setFormData({
        name: phase.name,
        description: phase.description || "",
        orderIndex: phase.orderIndex.toString(),
        startDate: phase.startDate ? phase.startDate.split('T')[0] : "",
        endDate: phase.endDate ? phase.endDate.split('T')[0] : "",
        status: phase.status as any
      });
    } else {
      setEditingPhase(null);
      setFormData({
        name: "",
        description: "",
        orderIndex: (phases ? phases.length + 1 : 1).toString(),
        startDate: "",
        endDate: "",
        status: "planned"
      });
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!formData.name) return;

    const payload = {
      name: formData.name,
      description: formData.description || null,
      orderIndex: parseInt(formData.orderIndex) || 1,
      startDate: formData.startDate ? new Date(formData.startDate).toISOString() : null,
      endDate: formData.endDate ? new Date(formData.endDate).toISOString() : null,
      status: formData.status
    };

    if (editingPhase) {
      updatePhase.mutate({ id: editingPhase.id, data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPhasesQueryKey() });
          setIsDialogOpen(false);
          toast({ title: "Phase updated successfully" });
        }
      });
    } else {
      createPhase.mutate({ data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPhasesQueryKey() });
          setIsDialogOpen(false);
          toast({ title: "Phase created successfully" });
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this phase?")) {
      deletePhase.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPhasesQueryKey() });
          toast({ title: "Phase deleted" });
        }
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Phases</h1>
          <p className="text-muted-foreground mt-2">Manage deployment phases for the rollout.</p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4" />
            New Phase
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          <>
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </>
        ) : (
          phases?.map((phase) => (
            <Card key={phase.id} className="hover-elevate transition-shadow">
              <CardContent className="p-6 flex flex-col md:flex-row gap-6 md:items-center justify-between">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                    <Layers className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-semibold">{phase.name}</h3>
                    <PhaseStatusBadge status={phase.status} />
                    <span className="text-xs font-medium bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                      Order: {phase.orderIndex}
                    </span>
                  </div>
                  {phase.description && (
                    <p className="text-muted-foreground text-sm max-w-3xl">{phase.description}</p>
                  )}
                  <div className="flex gap-4 text-sm text-muted-foreground pt-2">
                    <div>Dates: {formatDate(phase.startDate)} - {formatDate(phase.endDate)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <EntityNotes entityType="phase" entityId={phase.id} entityLabel={phase.name} />
                  {isAdmin && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => handleOpenDialog(phase)}>
                        <Edit2 className="h-4 w-4 mr-2" /> Edit
                      </Button>
                      <Button variant="outline" size="sm" className="text-destructive hover:bg-destructive/10" onClick={() => handleDelete(phase.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
        {!isLoading && phases?.length === 0 && (
          <div className="text-center py-12 border-2 border-dashed rounded-lg bg-slate-50">
            <Layers className="h-10 w-10 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium">No phases found</h3>
            <p className="text-muted-foreground mt-2 mb-6">Create a phase to start organizing the rollout.</p>
            {isAdmin && <Button onClick={() => handleOpenDialog()}>Create Phase</Button>}
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingPhase ? "Edit Phase" : "Create Phase"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Name</label>
              <Input 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})} 
                placeholder="e.g. Phase 1: Pilot"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Details about this phase..."
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Order Index</label>
                <Input 
                  type="number" 
                  value={formData.orderIndex} 
                  onChange={(e) => setFormData({...formData, orderIndex: e.target.value})} 
                />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={formData.status} onValueChange={(v: any) => setFormData({...formData, status: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planned">Planned</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Start Date</label>
                <Input 
                  type="date" 
                  value={formData.startDate} 
                  onChange={(e) => setFormData({...formData, startDate: e.target.value})} 
                />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">End Date</label>
                <Input 
                  type="date" 
                  value={formData.endDate} 
                  onChange={(e) => setFormData({...formData, endDate: e.target.value})} 
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createPhase.isPending || updatePhase.isPending}>
              {editingPhase ? "Save Changes" : "Create Phase"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
