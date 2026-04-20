import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRole } from "@/hooks/use-role";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, StickyNote, Pencil, Trash2, Save } from "lucide-react";
import { formatDate } from "@/lib/format";

interface Note {
  id: number;
  title: string;
  content: string;
  author: string | null;
  phaseId: number | null;
  locationId: number | null;
  taskId: number | null;
  workflowTestId: number | null;
  updatedAt: string;
  createdAt: string;
}

async function fetchNotes(): Promise<Note[]> {
  const res = await fetch("/api/notes", { credentials: "include" });
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

export default function Notes() {
  const { isAdmin } = useRole();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newForm, setNewForm] = useState({ title: "", content: "", author: "" });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");

  const { data: notes, isLoading } = useQuery({ queryKey: ["notes"], queryFn: fetchNotes });

  const create = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/notes", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["notes"] }); setIsCreateOpen(false); setNewForm({ title: "", content: "", author: "" }); toast({ title: "Note created" }); },
  });

  const update = useMutation({
    mutationFn: async ({ id, content }: { id: number; content: string }) => {
      const res = await fetch(`/api/notes/${id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["notes"] }); setEditingId(null); toast({ title: "Note saved" }); },
  });

  const remove = useMutation({
    mutationFn: async (id: number) => { await fetch(`/api/notes/${id}`, { method: "DELETE", credentials: "include" }); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["notes"] }); toast({ title: "Note deleted" }); },
  });

  const startEdit = (note: Note) => {
    setEditingId(note.id);
    setEditContent(note.content);
  };

  const saveEdit = () => {
    if (editingId !== null) update.mutate({ id: editingId, content: editContent });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notes</h1>
          <p className="text-muted-foreground mt-2">Shared notes and documentation for the rollout team.</p>
        </div>
        <Button className="gap-2" onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4" /> New Note
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}</div>
      ) : notes?.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed rounded-lg bg-slate-50">
          <StickyNote className="h-10 w-10 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium">No notes yet</h3>
          <p className="text-muted-foreground mt-2 mb-6">Create shared notes for your rollout team.</p>
          <Button onClick={() => setIsCreateOpen(true)}>Create Note</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notes?.map(note => (
            <Card key={note.id} className="hover-elevate transition-shadow group flex flex-col">
              <CardHeader className="pb-3 flex-row items-start justify-between gap-2">
                <CardTitle className="text-base font-semibold leading-tight">{note.title}</CardTitle>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {editingId !== note.id ? (
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(note)}>
                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  ) : (
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-green-700" onClick={saveEdit} disabled={update.isPending}>
                      <Save className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {isAdmin && (
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10" onClick={() => confirm("Delete this note?") && remove.mutate(note.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col gap-3">
                {editingId === note.id ? (
                  <Textarea
                    value={editContent}
                    onChange={e => setEditContent(e.target.value)}
                    className="flex-1 min-h-[120px] resize-none text-sm"
                    autoFocus
                    onKeyDown={e => { if (e.key === "Escape") setEditingId(null); }}
                  />
                ) : (
                  <p className="text-sm text-foreground whitespace-pre-wrap flex-1 min-h-[80px]">
                    {note.content || <span className="text-muted-foreground italic">No content yet — click the pencil to edit.</span>}
                  </p>
                )}
                {(note.phaseId || note.locationId || note.taskId || note.workflowTestId) && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {note.phaseId && <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">Phase #{note.phaseId}</span>}
                    {note.locationId && <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200">Location #{note.locationId}</span>}
                    {note.taskId && <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">Task #{note.taskId}</span>}
                    {note.workflowTestId && <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">Test #{note.workflowTestId}</span>}
                  </div>
                )}
                <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                  <span>{note.author ? `By ${note.author}` : "No author"}</span>
                  <span>Updated {formatDate(note.updatedAt)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>New Note</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Title</label>
              <Input value={newForm.title} onChange={e => setNewForm({ ...newForm, title: e.target.value })} placeholder="e.g. Go-live checklist" />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Content</label>
              <Textarea value={newForm.content} onChange={e => setNewForm({ ...newForm, content: e.target.value })} rows={5} placeholder="Write your note here..." />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Author</label>
              <Input value={newForm.author} onChange={e => setNewForm({ ...newForm, author: e.target.value })} placeholder="Your name" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => create.mutate({ title: newForm.title, content: newForm.content, author: newForm.author || null })} disabled={!newForm.title || create.isPending}>Create Note</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
