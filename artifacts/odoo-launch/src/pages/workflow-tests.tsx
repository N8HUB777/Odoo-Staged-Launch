import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRole } from "@/hooks/use-role";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, FlaskConical, Edit2, Trash2, CheckCircle2, XCircle, Clock, AlertTriangle } from "lucide-react";
import { EntityNotes } from "@/components/entity-notes";

interface WorkflowTest {
  id: number;
  name: string;
  description: string | null;
  category: string;
  status: string;
  tester: string | null;
  notes: string | null;
  locationId: number | null;
  phaseId: number | null;
  testedAt: string | null;
  createdAt: string;
}

const CATEGORIES = ["login", "sales", "returns", "inventory", "reporting", "training", "configuration", "other"];
const CATEGORY_LABELS: Record<string, string> = { login: "Login", sales: "Sales", returns: "Returns", inventory: "Inventory", reporting: "Reporting", training: "Training", configuration: "Configuration", other: "Other" };

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; class: string; icon: React.ReactNode }> = {
    pending: { label: "Pending", class: "bg-slate-100 text-slate-600 border-slate-200", icon: <Clock className="h-3 w-3" /> },
    pass: { label: "Pass", class: "bg-green-50 text-green-700 border-green-200", icon: <CheckCircle2 className="h-3 w-3" /> },
    fail: { label: "Fail", class: "bg-red-50 text-red-700 border-red-200", icon: <XCircle className="h-3 w-3" /> },
    blocked: { label: "Blocked", class: "bg-amber-50 text-amber-700 border-amber-200", icon: <AlertTriangle className="h-3 w-3" /> },
  };
  const s = map[status] ?? map.pending;
  return <Badge variant="outline" className={`gap-1 ${s.class}`}>{s.icon}{s.label}</Badge>;
}

async function fetchTests(): Promise<WorkflowTest[]> {
  const res = await fetch("/api/workflow-tests", { credentials: "include" });
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

const DEFAULT_FORM = { name: "", description: "", category: "sales", status: "pending", tester: "", notes: "" };

export default function WorkflowTests() {
  const { isAdmin } = useRole();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<WorkflowTest | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: tests, isLoading } = useQuery({ queryKey: ["workflow-tests"], queryFn: fetchTests });

  const save = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? `/api/workflow-tests/${editing.id}` : "/api/workflow-tests";
      const res = await fetch(url, { method: editing ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workflow-tests"] }); setIsOpen(false); toast({ title: editing ? "Test updated" : "Test created" }); },
  });

  const remove = useMutation({
    mutationFn: async (id: number) => { await fetch(`/api/workflow-tests/${id}`, { method: "DELETE", credentials: "include" }); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workflow-tests"] }); toast({ title: "Test deleted" }); },
  });

  const markStatus = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const res = await fetch(`/api/workflow-tests/${id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, testedAt: new Date().toISOString() }) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workflow-tests"] }),
  });

  const openDialog = (t?: WorkflowTest) => {
    setEditing(t ?? null);
    setForm(t ? { name: t.name, description: t.description ?? "", category: t.category, status: t.status, tester: t.tester ?? "", notes: t.notes ?? "" } : DEFAULT_FORM);
    setIsOpen(true);
  };

  const handleSave = () => {
    if (!form.name) return;
    save.mutate({ name: form.name, description: form.description || null, category: form.category, status: form.status, tester: form.tester || null, notes: form.notes || null });
  };

  const filtered = tests?.filter(t =>
    (categoryFilter === "all" || t.category === categoryFilter) &&
    (statusFilter === "all" || t.status === statusFilter)
  ) ?? [];

  const counts = { total: tests?.length ?? 0, pass: tests?.filter(t => t.status === "pass").length ?? 0, fail: tests?.filter(t => t.status === "fail").length ?? 0, pending: tests?.filter(t => t.status === "pending").length ?? 0 };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workflow Tests</h1>
          <p className="text-muted-foreground mt-2">Track and record POS workflow test results.</p>
        </div>
        <Button className="gap-2" onClick={() => openDialog()}>
          <Plus className="h-4 w-4" /> Add Test
        </Button>
      </div>

      {/* Summary bar */}
      {!isLoading && (tests?.length ?? 0) > 0 && (
        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground"><span className="font-medium text-foreground">{counts.total}</span> total</div>
          <div className="flex items-center gap-1.5 text-green-700"><CheckCircle2 className="h-4 w-4" /><span className="font-medium">{counts.pass}</span> passed</div>
          <div className="flex items-center gap-1.5 text-red-700"><XCircle className="h-4 w-4" /><span className="font-medium">{counts.fail}</span> failed</div>
          <div className="flex items-center gap-1.5 text-muted-foreground"><Clock className="h-4 w-4" /><span className="font-medium">{counts.pending}</span> pending</div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-44"><SelectValue placeholder="All Categories" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map(c => <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="pass">Pass</SelectItem>
            <SelectItem value="fail">Fail</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed rounded-lg bg-slate-50">
          <FlaskConical className="h-10 w-10 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium">No tests found</h3>
          <p className="text-muted-foreground mt-2 mb-6">Add test cases to track POS workflow validation.</p>
          <Button onClick={() => openDialog()}>Add Test</Button>
        </div>
      ) : (
        <div className="bg-card border rounded-lg shadow-sm overflow-hidden">
          <div className="grid grid-cols-12 gap-4 p-4 border-b bg-muted/50 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <div className="col-span-5">Test Name</div>
            <div className="col-span-2">Category</div>
            <div className="col-span-2">Tester</div>
            <div className="col-span-1">Status</div>
            <div className="col-span-2 text-right">Actions</div>
          </div>
          <div className="divide-y">
            {filtered.map(test => (
              <div key={test.id} className="grid grid-cols-12 gap-4 p-4 items-center hover:bg-muted/20 transition-colors group">
                <div className="col-span-5">
                  <div className="font-medium text-sm">{test.name}</div>
                  {test.description && <div className="text-xs text-muted-foreground mt-0.5 truncate">{test.description}</div>}
                </div>
                <div className="col-span-2 text-sm text-muted-foreground">{CATEGORY_LABELS[test.category]}</div>
                <div className="col-span-2 text-sm text-muted-foreground">{test.tester || <span className="italic">—</span>}</div>
                <div className="col-span-1"><StatusBadge status={test.status} /></div>
                <div className="col-span-2 flex justify-end gap-1 items-center">
                  <EntityNotes entityType="workflowTest" entityId={test.id} entityLabel={test.name} variant="icon" />
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="sm" className="h-7 text-green-700 hover:bg-green-50 px-2" onClick={() => markStatus.mutate({ id: test.id, status: "pass" })}>✓ Pass</Button>
                    <Button variant="ghost" size="sm" className="h-7 text-red-700 hover:bg-red-50 px-2" onClick={() => markStatus.mutate({ id: test.id, status: "fail" })}>✗ Fail</Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDialog(test)}><Edit2 className="h-3.5 w-3.5 text-muted-foreground" /></Button>
                    {isAdmin && <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10" onClick={() => confirm("Delete this test?") && remove.mutate(test.id)}><Trash2 className="h-3.5 w-3.5" /></Button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Test" : "Add Test"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Test Name</label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Customer sale with discount" />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} placeholder="What does this test verify?" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Category</label>
                <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="pass">Pass</SelectItem>
                    <SelectItem value="fail">Fail</SelectItem>
                    <SelectItem value="blocked">Blocked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Tester</label>
              <Input value={form.tester} onChange={e => setForm({ ...form, tester: e.target.value })} placeholder="Who ran this test?" />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Notes</label>
              <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Observations, errors, or steps taken..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={save.isPending}>{editing ? "Save Changes" : "Add Test"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
