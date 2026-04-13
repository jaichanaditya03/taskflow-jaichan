import { CalendarDays, User, Clock } from "lucide-react";
import { format } from "date-fns";
import clsx from "clsx";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Task } from "../../types";

interface TaskCardProps {
  task: Task;
  onClick: (task: Task) => void;
}

export function TaskCard({ task, onClick }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: "Task",
      task,
    },
  });

  const priorityColors = {
    high: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-900/50",
    medium: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-900/50",
    low: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-900/50",
  };

  const isOverdue =
    task.due_date && new Date(task.due_date) < new Date() && task.status !== "done";

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  // Prevent drag listeners from interfering with the card click to edit
  const handleClick = (e: React.MouseEvent) => {
    // Only fire if we are not actively dragging
    if (!isDragging) {
      onClick(task);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleClick}
      className={clsx(
        "group cursor-grab active:cursor-grabbing rounded-lg border border-border bg-card p-4 shadow-sm hover:border-primary/40 hover:shadow-md transition-shadow",
        isDragging && "ring-2 ring-primary ring-offset-2 ring-offset-background z-50"
      )}
    >
      <div className="flex items-start justify-between mb-2">
        <h4 className="font-medium text-sm leading-tight text-foreground line-clamp-2 pr-2">
          {task.title}
        </h4>
        <span
          className={clsx(
            "shrink-0 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
            priorityColors[task.priority]
          )}
        >
          {task.priority}
        </span>
      </div>
      
      {task.description && (
        <p className="text-xs text-muted-foreground line-clamp-2 mb-4 cursor-text">
          {task.description}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground border-t border-border/50 pt-3">
        <div className="flex items-center gap-3">
          {task.due_date && (
            <div className={clsx("flex items-center gap-1", isOverdue && "text-destructive font-medium")}>
              {isOverdue ? <Clock size={14} /> : <CalendarDays size={14} />}
              <span>{format(new Date(task.due_date), "MMM d")}</span>
            </div>
          )}
        </div>
        
        {task.assignee_id ? (
          <div title="Assigned" className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-secondary-foreground border border-border">
            <User size={12} />
          </div>
        ) : (
          <div className="h-6 w-6 border-transparent"></div>
        )}
      </div>
    </div>
  );
}
