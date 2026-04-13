import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { createProject } from "../../api/projects";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import axios from "axios";
import { ApiError } from "../../types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateProjectModal({ isOpen, onClose }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isOpen) {
      setName("");
      setDescription("");
    }
  }, [isOpen]);

  const mutation = useMutation({
    mutationFn: () => createProject({ name, description }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
  });

  if (!isOpen) return null;

  const getFieldError = (fieldName: string) => {
    if (mutation.error && axios.isAxiosError(mutation.error)) {
      const apiError = mutation.error.response?.data as ApiError;
      return apiError?.fields?.[fieldName];
    }
    return null;
  };

  const generalError = mutation.error && axios.isAxiosError(mutation.error)
    ? (mutation.error.response?.data as ApiError)?.error
    : mutation.error?.message;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm px-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card shadow-lg">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold">Create Project</h2>
          <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name) return;
            mutation.mutate();
          }}
          className="p-6 space-y-4"
        >
          {generalError && !getFieldError("name") && (
            <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive font-medium">
              {generalError}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium leading-none" htmlFor="name">Name</label>
            <input
              id="name"
              required
              autoFocus
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="E.g. Website Redesign"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {getFieldError("name") && (
              <p className="text-xs text-destructive">{getFieldError("name")}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium leading-none" htmlFor="description">Description (optional)</label>
            <textarea
              id="description"
              className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              placeholder="What is this project about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="button"
              onClick={onClose}
              className="mr-2 inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !name}
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {mutation.isPending ? <LoadingSpinner className="text-primary-foreground" size={20} /> : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
