import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useRole } from "@/hooks/use-role";
import { MessageSquare, Loader2, Trash2, StickyNote } from "lucide-react";
import { formatDate } from "@/lib/format";

export type EntityType = "phase" | "location" | "task" | "workflowTest";

interface Note {
  id: number;
  title: string;
  content: string;
  author: string | null;
  phaseId: number | null;
  locationId: number | null;
  taskId: number | null;
  workflowTestId: number | null;
  createdAt: string;
  updatedAt: string;
}

const ENTITY_KEY: Record<EntityType, string> = {
  phase: "phaseId",
  location: "locationId",
  task: "taskId",
  workflowTest: "workflowTestId",
};

const ENTITY_LABEL: Record<EntityType, string> = {
  phase: "phase",
  location: "location",
  task: "task",
  workflowTest: "workflow test",
};

interface Props {
  entityType: EntityType;
  entityId: number;
  entityLabel?: string;
  variant?: "button" | "icon" | "compact";
}

export function EntityNotes({ entityType, entityId, entityLabel, variant = "button" }: Props) {
  const [open, setOpen] = useState(false);
  const queryKeyParam = ENTITY_KEY[entityType];
  const qc = useQueryClient();
  const { toast } = useToast();
  const { isAdmin } = useRole();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [author, setAuthor] = useState("");

  const queryKey = ["notes", entityType, entityId];

  const { data: notes, isLoading } = useQuery<Note[]>({
    queryKey,
    queryFn: async () => {
      const res = await fetch(`/api/notes?${queryKeyParam}=${entityId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load notes");
      return res.json();
    },
    enabled: open,
  });

  // Lightweight count fetch (always on) so the button can show a badge
  const { data: count } = useQuery<number>({
    queryKey: ["notes-count", entityType, entityId],
    queryFn: async () => {
      const res = await fetch(`/api/notes?${queryKeyParam}=${entityId}`, { credentials: "include" });
      if (!res.ok) return 0;
      const rows = await res.json();
      return Array.isArray(rows) ? rows.length : 0;
    },
    staleTime: 30 * 1000,
  });

  const create = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = {
        title: title.trim() || `Note on ${ENTITY_LABEL[entityType]}`,
        content,
        author: author.trim() || null,
        [queryKeyParam]: entityId,
      };
      const res = await fetch("/api/notes", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to add note");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      qc.invalidateQueries({ queryKey: ["notes-count", entityType, entityId] });
      qc.invalidateQueries({ queryKey: ["notes"] });
      setTitle("");
      setContent("");
      setAuthor("");
      toast({ title: "Note added" });
    },
    onError: () => toast({ title: "Could not save note", variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      qc.invalidateQueries({ queryKey: ["notes-count", entityType, entityId] });
      qc.invalidateQueries({ queryKey: ["notes"] });
      toast({ title: "Note deleted" });
    },
  });

  const handleSubmit = () => {
    if (!content.trim() && !title.trim()) return;
    create.mutate();
  };

  const triggerLabel = count && count > 0 ? `Notes (${count})` : "Notes";

  return (
    <>
      {variant === "icon" ? (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 relative"
          onClick={(e) => { e.stopPropagation(); setOpen(true); }}
          title="Notes"
        >
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          {count !== undefined && count > 0 && (
            <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-medium">
              {count}
            </span>
          )}
        </Button>
      ) : variant === "compact" ? (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setOpen(true); }}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {triggerLabel}
        </button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 h-8"
          onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {triggerLabel}
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[560px] max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <StickyNote className="h-5 w-5 text-primary" />
              Notes
              {entityLabel && <Badge variant="secondary" className="ml-1 font-normal">{entityLabel}</Badge>}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1 -mr-1 min-h-0">
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            ) : !notes || notes.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-md">
                No notes on this {ENTITY_LABEL[entityType]} yet. Add the first one below.
              </div>
            ) : (
              notes.map(note => (
                <div key={note.id} className="border rounded-md p-3 bg-muted/30 group">
                  <div className="flex justify-between items-start gap-2">
                    <div className="font-medium text-sm">{note.title}</div>
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => confirm("Delete this note?") && remove.mutate(note.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                  {note.content && (
                    <p className="text-sm whitespace-pre-wrap mt-1.5 text-foreground/90">{note.content}</p>
                  )}
                  <div className="flex justify-between items-center text-xs text-muted-foreground mt-2 pt-2 border-t border-border/40">
                    <span>{note.author ?? "Anonymous"}</span>
                    <span>{formatDate(note.updatedAt)}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t pt-3 mt-3 space-y-2 shrink-0">
            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Add a note</div>
            <Input
              placeholder="Title (optional)"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="h-8 text-sm"
            />
            <Textarea
              placeholder={`Write a note about this ${ENTITY_LABEL[entityType]}...`}
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={3}
              className="text-sm"
            />
            <div className="flex gap-2">
              <Input
                placeholder="Your name (optional)"
                value={author}
                onChange={e => setAuthor(e.target.value)}
                className="h-8 text-sm flex-1"
              />
              <Button
                size="sm"
                onClick={handleSubmit}
                disabled={create.isPending || (!content.trim() && !title.trim())}
              >
                {create.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Add"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
