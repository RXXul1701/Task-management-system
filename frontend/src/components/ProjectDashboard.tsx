import { InformationCircleIcon } from "@heroicons/react/24/outline";
import { Project } from "../types";

type Props = {
  loading: boolean;
  error?: string;
  projects: Project[];
  stats?: { taskCount: number; completedTasks: number; completionRate: number };
  selectedProjectId: string | null;
  onSelectProject: (id: string) => void;
};

const statusColors: Record<Project["status"], string> = {
  ACTIVE: "bg-emerald-100 text-emerald-700",
  COMPLETED: "bg-indigo-100 text-indigo-700",
  ON_HOLD: "bg-amber-100 text-amber-800",
};

export default function ProjectDashboard({ loading, error, projects, stats, selectedProjectId, onSelectProject }: Props) {
  return (
    <div className="card flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Projects</h2>
          <p className="text-sm text-slate-600">Select a project to view its tasks.</p>
        </div>
        {stats && (
          <div className="rounded-lg bg-slate-100 px-4 py-2 text-right">
            <p className="text-xs uppercase tracking-wide text-slate-500">Task completion</p>
            <p className="text-lg font-bold text-slate-900">
              {stats.completedTasks}/{stats.taskCount} ({Math.round(stats.completionRate)}%)
            </p>
          </div>
        )}
      </div>

      {loading && <p className="text-sm text-slate-500">Loading projects...</p>}
      {error && (
        <p className="text-sm text-red-600">
          <InformationCircleIcon className="mr-1 inline h-4 w-4" />
          {error}
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {projects.map((project) => (
          <button
            key={project.id}
            onClick={() => onSelectProject(project.id)}
            className={`card flex flex-col items-start gap-2 border transition hover:-translate-y-0.5 hover:shadow-md ${
              selectedProjectId === project.id ? "border-indigo-300 ring-1 ring-indigo-300" : "border-transparent"
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">{project.name}</h3>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusColors[project.status]}`}>
                {project.status}
              </span>
            </div>
            <p className="line-clamp-2 text-left text-sm text-slate-600">{project.description || "No description"}</p>
            <div className="flex w-full items-center justify-between text-xs text-slate-500">
              <span>Due: {project.dueDate ? new Date(project.dueDate).toLocaleDateString() : "TBD"}</span>
              <span>
                {project.completedTasks}/{project.taskCount} done
              </span>
            </div>
          </button>
        ))}
        {projects.length === 0 && !loading && <p className="text-sm text-slate-500">No projects yet.</p>}
      </div>
    </div>
  );
}
