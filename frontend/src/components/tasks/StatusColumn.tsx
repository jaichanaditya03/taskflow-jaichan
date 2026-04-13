import { Plus } from "lucide-react";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import clsx from "clsx";
import { Task, TaskStatus } from "../../types";
import { TaskCard } from "./TaskCard";

interface StatusColumnProps {
  status: TaskStatus;
  title: string;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (status: TaskStatus) => void;
}

export function StatusColumn({ status, title, tasks, onTaskClick, onAddTask }: StatusColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: {
      type: "Column",
      status,
    },
  });

  return (
    <div
      className={clsx(
        "flex flex-col rounded-xl border p-4 transition-colors",
        isOver
          ? "bg-muted/50 border-primary/50 ring-1 ring-primary/20"
          : "bg-muted/30 border-border"
      )}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-sm tracking-tight flex items-center gap-2">
          {title}
          <span className="flex h-5 items-center justify-center rounded-full bg-muted px-2 text-xs text-muted-foreground font-medium">
            {tasks.length}
          </span>
        </h3>
        <button
          onClick={() => onAddTask(status)}
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <Plus size={18} />
        </button>
      </div>

      <div ref={setNodeRef} className="flex flex-col gap-3 flex-1 min-h-[150px]">
        <SortableContext
          items={tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.length === 0 ? (
            <div className="flex h-full min-h-[120px] flex-col items-center justify-center rounded-lg border border-dashed border-border border-opacity-50 text-center p-4 opacity-50">
              <p className="text-xs text-muted-foreground pointer-events-none">Drop tasks here</p>
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard key={task.id} task={task} onClick={onTaskClick} />
            ))
          )}
        </SortableContext>
      </div>
    </div>
  );
}
