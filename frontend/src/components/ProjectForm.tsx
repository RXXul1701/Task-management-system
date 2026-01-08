import { gql, useMutation } from "@apollo/client";
import { FormEvent, useState } from "react";
import { ProjectStatus } from "../types";

const CREATE_PROJECT = gql`
  mutation CreateProject(
    $organizationSlug: String!
    $name: String!
    $description: String
    $status: String!
    $dueDate: Date
  ) {
    createProject(
      organizationSlug: $organizationSlug
      name: $name
      description: $description
      status: $status
      dueDate: $dueDate
    ) {
      project {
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
`;

type Props = { organizationSlug: string };

export default function ProjectForm({ organizationSlug }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("ACTIVE");
  const [dueDate, setDueDate] = useState<string>("");

  const [createProject, { loading, error }] = useMutation(CREATE_PROJECT, {
    optimisticResponse: {
      createProject: {
        __typename: "CreateProject",
        project: {
          __typename: "ProjectNode",
          id: crypto.randomUUID(),
          name,
          description,
          status,
          dueDate: dueDate || null,
          taskCount: 0,
          completedTasks: 0,
        },
      },
    },
    update(cache, { data }) {
      const newProject = data?.createProject?.project;
      if (!newProject) return;
      cache.modify({
        fields: {
          projects(existing = { edges: [] }) {
            const newEdge = { __typename: "ProjectNodeEdge", node: newProject };
            return {
              ...existing,
              edges: [newEdge, ...existing.edges],
            };
          },
        },
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createProject({
      variables: {
        organizationSlug,
        name,
        description,
        status,
        dueDate: dueDate || null,
      },
    });
    setName("");
    setDescription("");
    setDueDate("");
    setStatus("ACTIVE");
  };

  return (
    <div className="card">
      <h2 className="text-lg font-semibold text-slate-900">Create project</h2>
      <form className="mt-3 flex flex-col gap-3" onSubmit={handleSubmit}>
        <label className="text-sm font-medium text-slate-700">
          Name
          <input
            required
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Website redesign"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Description
          <textarea
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Goals, constraints, success criteria..."
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-medium text-slate-700">
            Status
            <select
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            >
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
              <option value="ON_HOLD">On hold</option>
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Due date
            <input
              type="date"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </label>
        </div>
        {error && <p className="text-sm text-red-600">Error: {error.message}</p>}
        <button
          type="submit"
          disabled={loading}
          className="mt-1 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? "Saving..." : "Create project"}
        </button>
      </form>
    </div>
  );
}
