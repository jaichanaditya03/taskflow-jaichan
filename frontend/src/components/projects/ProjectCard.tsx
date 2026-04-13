import { Folder } from "lucide-react";
import { Link } from "react-router-dom";
import { Project } from "../../types";

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
    >
      <div>
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Folder size={20} />
        </div>
        <h3 className="font-semibold text-lg tracking-tight text-foreground mb-1">
          {project.name}
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {project.description || "No description provided."}
        </p>
      </div>
    </Link>
  );
}
