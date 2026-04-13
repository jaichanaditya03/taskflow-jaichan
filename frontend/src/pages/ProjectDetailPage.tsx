import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronLeft } from "lucide-react";
import {
  DndContext,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { getProjectDetail } from "../api/projects";
import { updateTask } from "../api/tasks";
import { StatusColumn } from "../components/tasks/StatusColumn";
import { TaskModal } from "../components/tasks/TaskModal";
import { Task, TaskStatus, ProjectDetail } from "../types";
import { FullPageLoader } from "../components/ui/LoadingSpinner";
import { Navbar } from "../components/layout/Navbar";

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>("todo");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  const queryClient = useQueryClient();

  const { data: project, isLoading, isError, error } = useQuery({
    queryKey: ["project", id],
    queryFn: () => getProjectDetail(id!),
    enabled: !!id,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      updateTask(taskId, { status }),
    onMutate: async ({ taskId, status }) => {

      await queryClient.cancelQueries({ queryKey: ["project", id] });

      const previousProject = queryClient.getQueryData<ProjectDetail>(["project", id]);

      if (previousProject) {
        queryClient.setQueryData<ProjectDetail>(["project", id], {
          ...previousProject,
          tasks: previousProject.tasks.map((t) =>
            t.id === taskId ? { ...t, status } : t
          ),
        });
      }
      return { previousProject };
    },
    onError: (_err, _newVal, context) => {

      if (context?.previousProject) {
        queryClient.setQueryData(["project", id], context.previousProject);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["project", id] });
    },
  });


  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, // 5px distance before acting as drag to allow valid clicks on tasks
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || !project) return;

    const activeId = active.id;
    const overId = over.id;


    const activeTask = project.tasks.find((t) => t.id === activeId);
    if (!activeTask) return;

    let newStatus = activeTask.status;


    if (["todo", "in_progress", "done"].includes(overId as string)) {
      newStatus = overId as TaskStatus;
    } else {

      const overTask = project.tasks.find((t) => t.id === overId);
      if (overTask) {
        newStatus = overTask.status;
      }
    }

    if (newStatus !== activeTask.status) {
      updateStatusMutation.mutate({ taskId: activeTask.id, status: newStatus });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <FullPageLoader />
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="min-h-screen bg-background p-8 text-center">
        <div className="text-destructive mb-4">Error loading project: {error?.message}</div>
        <Link to="/projects" className="text-primary hover:underline flex items-center justify-center gap-2">
          <ArrowLeft size={16} /> Back to Projects
        </Link>
      </div>
    );
  }

  const handleOpenModal = (status: TaskStatus = "todo", task: Task | null = null) => {
    setSelectedTask(task);
    setDefaultStatus(status);
    setIsModalOpen(true);
  };

  const filteredTasks = project.tasks.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    return true;
  });

  const todoTasks = filteredTasks.filter((t) => t.status === "todo");
  const inProgressTasks = filteredTasks.filter((t) => t.status === "in_progress");
  const doneTasks = filteredTasks.filter((t) => t.status === "done");

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 overflow-x-hidden pt-6 pb-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <Link to="/projects" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-4">
              <ChevronLeft size={16} className="mr-1" />
              Back to Projects
            </Link>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">{project.name}</h1>
                {project.description && (
                  <p className="text-muted-foreground mt-1 max-w-2xl">{project.description}</p>
                )}
              </div>
              
              <div className="flex items-center gap-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="all">All Status</option>
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
                <button
                  onClick={() => handleOpenModal("todo")}
                  className="h-9 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm whitespace-nowrap"
                >
                  Add Task
                </button>
              </div>
            </div>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-max items-start">
              <StatusColumn
                status="todo"
                title="To Do"
                tasks={todoTasks}
                onTaskClick={(t) => handleOpenModal("todo", t)}
                onAddTask={handleOpenModal}
              />
              <StatusColumn
                status="in_progress"
                title="In Progress"
                tasks={inProgressTasks}
                onTaskClick={(t) => handleOpenModal("in_progress", t)}
                onAddTask={handleOpenModal}
              />
              <StatusColumn
                status="done"
                title="Done"
                tasks={doneTasks}
                onTaskClick={(t) => handleOpenModal("done", t)}
                onAddTask={handleOpenModal}
              />
            </div>
          </DndContext>
        </div>
      </main>

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        projectId={project.id}
        task={selectedTask}
      />
    </div>
  );
}
