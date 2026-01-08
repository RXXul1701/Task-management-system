import { gql, useQuery } from "@apollo/client";
import { useMemo, useState } from "react";
import ProjectDashboard from "./components/ProjectDashboard";
import ProjectForm from "./components/ProjectForm";
import TaskBoard from "./components/TaskBoard";
import { Project } from "./types";

const ORGANIZATION_SLUG = import.meta.env.VITE_ORG_SLUG || "demo-org";

const PROJECTS_QUERY = gql`
  query Projects($slug: String!) {
    projects(organizationSlug: $slug) {
      edges {
        node {
          id
          name
          description
          status
          dueDate
          taskCount
          completedTasks
        }
      }
    }
    projectStats(organizationSlug: $slug) {
      taskCount
      completedTasks
      completionRate
    }
  }
`;

export default function App() {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const { data, loading, error } = useQuery(PROJECTS_QUERY, {
    variables: { slug: ORGANIZATION_SLUG },
    fetchPolicy: "cache-and-network",
  });

  const projects: Project[] = useMemo(
    () =>
      data?.projects?.edges?.map((edge: any) => ({
        ...edge.node,
      })) ?? [],
    [data],
  );

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Project Management</p>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-3xl font-bold text-slate-900">Multi Tenant Project Management System</h1>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Org: {ORGANIZATION_SLUG}
          </span>
        </div>
        <p className="text-sm text-slate-600">
          Manage projects, tasks, and comments with GraphQL + React + Apollo.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProjectDashboard
            loading={loading}
            error={error?.message}
            projects={projects}
            stats={data?.projectStats}
            onSelectProject={(id) => setSelectedProjectId(id)}
            selectedProjectId={selectedProjectId}
          />
        </div>
        <div className="lg:col-span-1">
          <ProjectForm organizationSlug={ORGANIZATION_SLUG} />
        </div>
      </section>

      <TaskBoard organizationSlug={ORGANIZATION_SLUG} project={selectedProject} />
    </div>
  );
}
