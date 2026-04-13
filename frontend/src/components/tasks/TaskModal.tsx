import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Trash2 } from "lucide-react";
import { createProjectTask } from "../../api/projects";
import { updateTask, deleteTask } from "../../api/tasks";
import { Task, TaskPriority, TaskStatus } from "../../types";
import { LoadingSpinner } from "../ui/LoadingSpinner";
import { useAuthStore } from "../../store/authStore";
import axios from "axios";
import { ApiError } from "../../types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  task?: Task | null;
}

export function TaskModal({ isOpen, onClose, projectId, task }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  
  const queryClient = useQueryClient();
  const { user } = useAuthStore(); // Hack: We'll allow self-assignment. The backend is owner-based, but assignment doesn't matter unless checking project members.

  const isEditing = !!task;

  useEffect(() => {
    if (isOpen) {
      if (task) {
        setTitle(task.title);
        setDescription(task.description || "");
        setStatus(task.status);
        setPriority(task.priority);
        setDueDate(task.due_date || "");
      } else {
        setTitle("");
        setDescription("");
        setStatus("todo");
        setPriority("medium");
        setDueDate("");
      }
    }
  }, [isOpen, task]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const data = {
        title,
        description: description || null,
        status,
        priority,
        due_date: dueDate || null,
        // When creating, we can optionally assign to self, but let's keep it null unless selected.
        ...(isEditing ? {} : { assignee_id: user?.id }) 
      };

      if (isEditing) {
        return updateTask(task.id, data);
      } else {
        return createProjectTask(projectId, data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
      onClose();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteTask(task!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
      onClose();
    },
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    saveMutation.mutate();
  };

  const handleError = saveMutation.error && axios.isAxiosError(saveMutation.error)
    ? (saveMutation.error.response?.data as ApiError)?.error
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm px-4">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card shadow-lg">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold">{isEditing ? "Edit Task" : "Create Task"}</h2>
          <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {handleError && (
            <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive font-medium">
              {handleError}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium leading-none" htmlFor="title">Title</label>
            <input
              id="title"
              required
              autoFocus
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Task title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium leading-none" htmlFor="description">Description</label>
            <textarea
              id="description"
              className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              placeholder="Task details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none" htmlFor="status">Status</label>
              <select
                id="status"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium leading-none" htmlFor="priority">Priority</label>
              <select
                id="priority"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium leading-none" htmlFor="dueDate">Due Date</label>
            <input
              id="dueDate"
              type="date"
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [color-scheme:dark]"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-border mt-6">
            {isEditing ? (
              <button
                type="button"
                onClick={() => {
                  if (confirm("Are you sure you want to delete this task?")) {
                    deleteMutation.mutate();
                  }
                }}
                disabled={deleteMutation.isPending}
                className="inline-flex h-9 items-center justify-center rounded-md bg-destructive/10 px-3 text-sm font-medium text-destructive hover:bg-destructive hover:text-destructive-foreground disabled:opacity-50 transition-colors"
              >
                {deleteMutation.isPending ? <LoadingSpinner size={16} className="text-current" /> : <Trash2 size={16} className="mr-2" />}
                Delete
              </button>
            ) : (
              <div /> // Spacer
            )}
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending || !title}
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {saveMutation.isPending ? <LoadingSpinner className="text-primary-foreground" size={16} /> : "Save"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
