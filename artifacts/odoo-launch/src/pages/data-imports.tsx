import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRole } from "@/hooks/use-role";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Upload, Edit2, Trash2, CheckCircle2, XCircle, Loader2, Clock } from "lucide-react";
import { formatDate } from "@/lib/format";

interface DataImport {
  id: number;
  name: string;
  description: string | null;
  type: string;
  status: string;
  recordsProcessed: number | null;
  recordsTotal: number | null;
  notes: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  products: "Products",
  customers: "Customers",
  inventory: "Inventory",
  pricing: "Pricing",
  vendors: "Vendors",
  other: "Other",
};

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; class: string; icon: React.ReactNode }> = {
    pending: { label: "Pending", class: "bg-slate-100 text-slate-600 border-slate-200", icon: <Clock className="h-3 w-3" /> },
    running: { label: "Running", class: "bg-blue-50 text-blue-700 border-blue-200", icon: <Loader2 className="h-3 w-3 animate-spin" /> },
    completed: { label: "Completed", class: "bg-green-50 text-green-700 border-green-200", icon: <CheckCircle2 className="h-3 w-3" /> },
    failed: { label: "Failed", class: "bg-red-50 text-red-700 border-red-200", icon: <XCircle className="h-3 w-3" /> },
  };
  const s = map[status] ?? map.pending;
  return <Badge variant="outline" className={`gap-1 ${s.class}`}>{s.icon}{s.label}</Badge>;
}

async function fetchImports(): Promise<DataImport[]> {
  const res = await fetch("/api/imports", { credentials: "include" });
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

const DEFAULT_FORM = { name: "", description: "", type: "products", status: "pending", recordsTotal: "", notes: "" };

export default function DataImports() {
  const { isAdmin } = useRole();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<DataImport | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);

  const { data: imports, isLoading } = useQuery({ queryKey: ["imports"], queryFn: fetchImports });

  const save = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? `/api/imports/${editing.id}` : "/api/imports";
      const res = await fetch(url, { method: editing ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["imports"] }); setIsOpen(false); toast({ title: editing ? "Import updated" : "Import created" }); },
  });

  const remove = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`/api/imports/${id}`, { method: "DELETE", credentials: "include" });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["imports"] }); toast({ title: "Import deleted" }); },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const body: any = { status };
      if (status === "running") body.startedAt = new Date().toISOString();
      if (status === "completed" || status === "failed") body.completedAt = new Date().toISOString();
      const res = await fetch(`/api/imports/${id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["imports"] }),
  });

  const openDialog = (imp?: DataImport) => {
    setEditing(imp ?? null);
    setForm(imp ? { name: imp.name, description: imp.description ?? "", type: imp.type, status: imp.status, recordsTotal: imp.recordsTotal?.toString() ?? "", notes: imp.notes ?? "" } : DEFAULT_FORM);
    setIsOpen(true);
  };

  const handleSave = () => {
    if (!form.name) return;
    save.mutate({ name: form.name, description: form.description || null, type: form.type, status: form.status, recordsTotal: form.recordsTotal ? parseInt(form.recordsTotal) : null, notes: form.notes || null });
  };

  const byStatus = (s: string) => imports?.filter(i => i.status === s) ?? [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Data Imports</h1>
          <p className="text-muted-foreground mt-2">Track data migration and import jobs for the rollout.</p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={() => openDialog()}>
            <Plus className="h-4 w-4" /> New Import
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : imports?.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed rounded-lg bg-slate-50">
          <Upload className="h-10 w-10 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium">No imports yet</h3>
          <p className="text-muted-foreground mt-2 mb-6">Track your data import and migration jobs here.</p>
          {isAdmin && <Button onClick={() => openDialog()}>Add Import</Button>}
        </div>
      ) : (
        <div className="space-y-3">
          {imports?.map((imp) => (
            <Card key={imp.id} className="hover-elevate transition-shadow">
              <CardContent className="p-5 flex flex-col md:flex-row gap-4 md:items-center justify-between">
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-semibold text-foreground">{imp.name}</span>
                    <StatusBadge status={imp.status} />
                    <Badge variant="secondary" className="text-xs">{TYPE_LABELS[imp.type] ?? imp.type}</Badge>
                  </div>
                  {imp.description && <p className="text-sm text-muted-foreground">{imp.description}</p>}
                  <div className="flex gap-6 text-xs text-muted-foreground pt-1">
                    {imp.recordsTotal != null && (
                      <span>Records: <span className="font-medium text-foreground">{imp.recordsProcessed ?? 0} / {imp.recordsTotal}</span></span>
                    )}
                    {imp.completedAt && <span>Completed: {formatDate(imp.completedAt)}</span>}
                    {!imp.completedAt && imp.startedAt && <span>Started: {formatDate(imp.startedAt)}</span>}
                    <span>Added: {formatDate(imp.createdAt)}</span>
                  </div>
                  {imp.notes && <p className="text-xs text-muted-foreground italic border-l-2 border-muted pl-2 mt-1">{imp.notes}</p>}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {imp.status === "pending" && (
                    <Button size="sm" variant="outline" className="text-blue-700 border-blue-200 hover:bg-blue-50" onClick={() => setStatus.mutate({ id: imp.id, status: "running" })}>
                      Start
                    </Button>
                  )}
                  {imp.status === "running" && (
                    <>
                      <Button size="sm" variant="outline" className="text-green-700 border-green-200 hover:bg-green-50" onClick={() => setStatus.mutate({ id: imp.id, status: "completed" })}>
                        Complete
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-700 border-red-200 hover:bg-red-50" onClick={() => setStatus.mutate({ id: imp.id, status: "failed" })}>
                        Fail
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="outline" onClick={() => openDialog(imp)}>
                    <Edit2 className="h-4 w-4 mr-1" /> Edit
                  </Button>
                  {isAdmin && (
                    <Button size="sm" variant="outline" className="text-destructive hover:bg-destructive/10" onClick={() => confirm("Delete this import?") && remove.mutate(imp.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Import" : "New Import"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Name</label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Product catalog import" />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} placeholder="What data is being imported?" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Type</label>
                <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(TYPE_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Total Records</label>
              <Input type="number" value={form.recordsTotal} onChange={e => setForm({ ...form, recordsTotal: e.target.value })} placeholder="e.g. 5000" />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Notes</label>
              <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Any issues or observations..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={save.isPending}>{editing ? "Save Changes" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
