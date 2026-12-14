import { useMutation } from "@tanstack/react-query";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { addCategory, renameCategory, deleteCategory } from "@/lib/admin.functions";

function errorText(err: unknown) {
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

export function ManageCategoriesDialog({
  open,
  onOpenChange,
  categories,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: string[];
  onChanged: () => Promise<void>;
}) {
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const add = useMutation({
    mutationFn: (name: string) => addCategory({ data: { name } }),
    onSuccess: async () => {
      toast.success("Category added");
      setNewName("");
      await onChanged();
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const rename = useMutation({
    mutationFn: (v: { oldName: string; newName: string }) => renameCategory({ data: v }),
    onSuccess: async () => {
      toast.success("Category renamed");
      setEditing(null);
      await onChanged();
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const remove = useMutation({
    mutationFn: (name: string) => deleteCategory({ data: { name } }),
    onSuccess: async () => {
      toast.success("Category removed");
      await onChanged();
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const busy = add.isPending || rename.isPending || remove.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Manage categories</DialogTitle>
          <DialogDescription>
            Add, rename or remove the categories customers browse by. Renaming moves every product
            in that category to the new name automatically.
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (newName.trim()) add.mutate(newName.trim());
          }}
        >
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New category name"
            maxLength={40}
            aria-label="New category name"
          />
          <Button type="submit" disabled={!newName.trim() || busy}>
            <Plus aria-hidden />
            Add
          </Button>
        </form>

        <ul className="mt-2 space-y-2">
          {categories.length === 0 && (
            <li className="text-sm text-muted-foreground">No categories yet. Add one above.</li>
          )}
          {categories.map((name) => (
            <li
              key={name}
              className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2"
            >
              {editing === name ? (
                <>
                  <Input
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    maxLength={40}
                    aria-label={`Rename ${name}`}
                    className="h-9"
                    autoFocus
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0 text-success"
                    disabled={busy || !editValue.trim()}
                    aria-label="Save new name"
                    onClick={() => rename.mutate({ oldName: name, newName: editValue.trim() })}
                  >
                    <Check aria-hidden />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0"
                    aria-label="Cancel rename"
                    onClick={() => setEditing(null)}
                  >
                    <X aria-hidden />
                  </Button>
                </>
              ) : (
                <>
                  <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0"
                    aria-label={`Rename ${name}`}
                    disabled={busy}
                    onClick={() => {
                      setEditing(name);
                      setEditValue(name);
                    }}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0 text-destructive hover:text-destructive"
                    aria-label={`Delete ${name}`}
                    disabled={busy}
                    onClick={() => remove.mutate(name)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          A category can only be removed once no products use it.
        </p>
      </DialogContent>
    </Dialog>
  );
}
