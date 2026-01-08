import { gql, useMutation, useQuery } from "@apollo/client";
import { FormEvent, useMemo, useState } from "react";
import TaskComments from "./TaskComments";
import { Project, Task, TaskStatus } from "../types";

const TASKS_QUERY = gql`
  query Tasks($slug: String!, $projectId: ID) {
    tasks(organizationSlug: $slug, projectId: $projectId) {
      edges {
        node {
          id
          title
          description
          status
          assigneeEmail
          dueDate
        }
      }
    }
  }
`;

const CREATE_TASK = gql`
  mutation CreateTask(
    $projectId: ID!
    $organizationSlug: String!
    $title: String!
    $description: String
    $status: String
    $assigneeEmail: String
    $dueDate: Date
  ) {
    createTask(
      projectId: $projectId
      organizationSlug: $organizationSlug
      title: $title
      description: $description
      status: $status
      assigneeEmail: $assigneeEmail
      dueDate: $dueDate
    ) {
      task {
        id
        title
        description
        status
        assigneeEmail
        dueDate
      }
    }
  }
`;

const UPDATE_TASK = gql`
  mutation UpdateTask(
    $taskId: ID!
    $organizationSlug: String!
    $title: String
    $description: String
    $status: String
    $assigneeEmail: String
    $dueDate: Date
  ) {
    updateTask(
      taskId: $taskId
      organizationSlug: $organizationSlug
      title: $title
      description: $description
      status: $status
      assigneeEmail: $assigneeEmail
      dueDate: $dueDate
    ) {
      task {
        id
        title
        description
        status
        assigneeEmail
        dueDate
      }
    }
  }
`;

type Props = { organizationSlug: string; project: Project | null };

const statusCopy: Record<TaskStatus, string> = {
  TODO: "Todo",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};

export default function TaskBoard({ organizationSlug, project }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeEmail, setAssigneeEmail] = useState("");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const { data, loading, error } = useQuery(TASKS_QUERY, {
    skip: !project,
    variables: { slug: organizationSlug, projectId: project?.id },
  });

  const [createTask] = useMutation(CREATE_TASK, {
    update(cache, { data: mutationData }) {
      const newTask = mutationData?.createTask?.task;
      if (!newTask) return;
      cache.modify({
        fields: {
          tasks(existing = { edges: [] }) {
            const newEdge = { __typename: "TaskNodeEdge", node: newTask };
            return { ...existing, edges: [newEdge, ...existing.edges] };
          },
        },
      });
    },
  });

  const [updateTask] = useMutation(UPDATE_TASK);

  const tasks: Task[] = useMemo(
    () => data?.tasks?.edges?.map((edge: any) => ({ ...edge.node })) ?? [],
    [data],
  );

  const handleCreateTask = (e: FormEvent) => {
    e.preventDefault();
    if (!project || !title.trim()) return;
    createTask({
      variables: {
        projectId: project.id,
        organizationSlug,
        title,
        description,
        status,
        assigneeEmail,
        dueDate: null,
      },
      optimisticResponse: {
        createTask: {
          __typename: "CreateTask",
          task: {
            __typename: "TaskNode",
            id: crypto.randomUUID(),
            title,
            description,
            status,
            assigneeEmail,
            dueDate: null,
          },
        },
      },
    });
    setTitle("");
    setDescription("");
    setAssigneeEmail("");
    setStatus("TODO");
  };

  const handleStatusChange = (taskId: string, nextStatus: TaskStatus) => {
    updateTask({
      variables: { taskId, organizationSlug, status: nextStatus },
      optimisticResponse: {
        updateTask: {
          __typename: "UpdateTask",
          task: { __typename: "TaskNode", id: taskId, status: nextStatus },
        },
      },
      update(cache) {
        cache.modify({
          id: cache.identify({ __typename: "TaskNode", id: taskId }),
          fields: {
            status: () => nextStatus,
          },
        });
      },
    });
  };

  if (!project) {
    return (
      <div className="card">
        <p className="text-sm text-slate-600">Select a project to see its tasks.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-900">Tasks for {project.name}</h2>
        {loading && <p className="text-xs text-slate-500">Loading tasks...</p>}
        {error && <p className="text-xs text-red-600">Error: {error.message}</p>}
      </div>

      <form className="mt-3 grid gap-3 md:grid-cols-4" onSubmit={handleCreateTask}>
        <input
          required
          className="md:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          placeholder="Task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          placeholder="Assignee email"
          type="email"
          value={assigneeEmail}
          onChange={(e) => setAssigneeEmail(e.target.value)}
        />
        <select
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          value={status}
          onChange={(e) => setStatus(e.target.value as TaskStatus)}
        >
          <option value="TODO">Todo</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="DONE">Done</option>
        </select>
        <button
          type="submit"
          className="md:col-span-4 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Add task
        </button>
      </form>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {tasks.map((task) => (
          <div
            key={task.id}
            className={`rounded-xl border bg-white p-3 shadow-sm ring-1 ring-slate-200 ${
              selectedTaskId === task.id ? "border-indigo-300 ring-indigo-300" : ""
            }`}
            onClick={() => setSelectedTaskId(task.id)}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">{task.title}</h3>
              <select
                value={task.status}
                onChange={(e) => handleStatusChange(task.id, e.target.value as TaskStatus)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium"
              >
                <option value="TODO">{statusCopy.TODO}</option>
                <option value="IN_PROGRESS">{statusCopy.IN_PROGRESS}</option>
                <option value="DONE">{statusCopy.DONE}</option>
              </select>
            </div>
            <p className="mt-1 text-sm text-slate-600">{task.description || "No description"}</p>
            <p className="mt-1 text-xs text-slate-500">
              {task.assigneeEmail ? `Assignee: ${task.assigneeEmail}` : "Unassigned"}
            </p>
            <p className="text-xs text-slate-500">Due: {task.dueDate ? task.dueDate : "TBD"}</p>
            {selectedTaskId === task.id && <TaskComments taskId={task.id} organizationSlug={organizationSlug} />}
          </div>
        ))}
      </div>
      {tasks.length === 0 && !loading && <p className="text-sm text-slate-500">No tasks yet.</p>}
    </div>
  );
}
