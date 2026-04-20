import { 
  useListLocations,
  useListPhases,
  useCreateLocation,
  useUpdateLocation,
  useDeleteLocation,
  getListLocationsQueryKey,
  Location
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, MapPin, Search, Edit2, Trash2 } from "lucide-react";
import { LocationStatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { ListLocationsStatus } from "@workspace/api-zod/src/generated/types";
import { useRole } from "@/hooks/use-role";
import { EntityNotes } from "@/components/entity-notes";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

export default function Locations() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const { isAdmin } = useRole();

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: locations, isLoading } = useListLocations({
    status: statusFilter !== "all" ? (statusFilter as ListLocationsStatus) : undefined,
    phaseId: phaseFilter !== "all" ? parseInt(phaseFilter) : undefined
  });
  
  const { data: phases } = useListPhases();
  
  const createLocation = useCreateLocation();
  const updateLocation = useUpdateLocation();
  const deleteLocation = useDeleteLocation();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    address: "",
    city: "",
    country: "",
    phaseId: "",
    status: "pending" as any,
    goLiveDate: "",
    notes: ""
  });

  const handleOpenDialog = (loc?: Location) => {
    if (loc) {
      setEditingLocation(loc);
      setFormData({
        name: loc.name,
        address: loc.address || "",
        city: loc.city || "",
        country: loc.country || "",
        phaseId: loc.phaseId.toString(),
        status: loc.status,
        goLiveDate: loc.goLiveDate ? loc.goLiveDate.split('T')[0] : "",
        notes: loc.notes || ""
      });
    } else {
      setEditingLocation(null);
      setFormData({
        name: "",
        address: "",
        city: "",
        country: "",
        phaseId: phases && phases.length > 0 ? phases[0].id.toString() : "",
        status: "pending",
        goLiveDate: "",
        notes: ""
      });
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!formData.name || !formData.phaseId) return;

    const payload = {
      name: formData.name,
      address: formData.address || null,
      city: formData.city || null,
      country: formData.country || null,
      phaseId: parseInt(formData.phaseId),
      status: formData.status,
      goLiveDate: formData.goLiveDate ? new Date(formData.goLiveDate).toISOString() : null,
      notes: formData.notes || null
    };

    if (editingLocation) {
      updateLocation.mutate({ id: editingLocation.id, data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLocationsQueryKey() });
          setIsDialogOpen(false);
          toast({ title: "Location updated successfully" });
        }
      });
    } else {
      createLocation.mutate({ data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLocationsQueryKey() });
          setIsDialogOpen(false);
          toast({ title: "Location created successfully" });
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this location?")) {
      deleteLocation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLocationsQueryKey() });
          toast({ title: "Location deleted" });
        }
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Locations</h1>
          <p className="text-muted-foreground mt-2">Manage stores and their deployment status.</p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4" />
            Add Location
          </Button>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-end md:items-center bg-card p-4 rounded-lg border shadow-sm">
        <div className="flex-1 w-full relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search locations..." className="pl-9 w-full" />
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
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))
        ) : (
          locations?.map((location) => {
            const phase = phases?.find(p => p.id === location.phaseId);
            return (
              <Card key={location.id} className="hover-elevate transition-shadow flex flex-col">
                <CardContent className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-2 text-primary font-semibold text-lg">
                      <MapPin className="h-5 w-5" />
                      {location.name}
                    </div>
                    <LocationStatusBadge status={location.status} />
                  </div>
                  
                  <div className="space-y-2 text-sm text-muted-foreground flex-1">
                    <div>{location.address || "No address provided"}</div>
                    <div>{location.city}{location.city && location.country ? ", " : ""}{location.country}</div>
                    <div className="pt-2 border-t mt-2">
                      <span className="font-medium text-foreground">Phase:</span> {phase?.name || `Phase ${location.phaseId}`}
                    </div>
                    <div>
                      <span className="font-medium text-foreground">Go Live:</span> {formatDate(location.goLiveDate)}
                    </div>
                  </div>
                  
                  <div className="mt-6 pt-4 border-t flex justify-end gap-2">
                    <EntityNotes entityType="location" entityId={location.id} entityLabel={location.name} />
                    <Button variant="outline" size="sm" onClick={() => handleOpenDialog(location)}>
                      <Edit2 className="h-4 w-4 mr-2" /> Edit
                    </Button>
                    {isAdmin && (
                      <Button variant="outline" size="sm" className="text-destructive hover:bg-destructive/10" onClick={() => handleDelete(location.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
        {!isLoading && locations?.length === 0 && (
          <div className="col-span-full text-center py-12 border-2 border-dashed rounded-lg bg-slate-50">
            <MapPin className="h-10 w-10 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium">No locations found</h3>
            <p className="text-muted-foreground mt-2 mb-4">Try adjusting your filters or add a new location.</p>
            {isAdmin && <Button onClick={() => handleOpenDialog()}>Add Location</Button>}
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingLocation ? "Edit Location" : "Add Location"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto px-1">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Name</label>
              <Input 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})} 
                placeholder="e.g. Store 042 - Downtown"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Address</label>
              <Input 
                value={formData.address} 
                onChange={(e) => setFormData({...formData, address: e.target.value})} 
                placeholder="Street address"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">City</label>
                <Input 
                  value={formData.city} 
                  onChange={(e) => setFormData({...formData, city: e.target.value})} 
                />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Country</label>
                <Input 
                  value={formData.country} 
                  onChange={(e) => setFormData({...formData, country: e.target.value})} 
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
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
              <div className="grid gap-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={formData.status} onValueChange={(v: any) => setFormData({...formData, status: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="on_hold">On Hold</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Go Live Date</label>
              <Input 
                type="date" 
                value={formData.goLiveDate} 
                onChange={(e) => setFormData({...formData, goLiveDate: e.target.value})} 
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Notes</label>
              <Textarea 
                value={formData.notes} 
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Any special requirements..."
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createLocation.isPending || updateLocation.isPending}>
              {editingLocation ? "Save Changes" : "Create Location"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
