import { gql, useMutation, useQuery } from "@apollo/client";
import { FormEvent, useState } from "react";
import { TaskComment } from "../types";

const COMMENTS_QUERY = gql`
  query Comments($taskId: ID!) {
    taskComments(taskId: $taskId) {
      edges {
        node {
          id
          content
          authorEmail
          createdAt
        }
      }
    }
  }
`;

const ADD_COMMENT = gql`
  mutation AddComment($taskId: ID!, $organizationSlug: String!, $content: String!, $authorEmail: String!) {
    addTaskComment(
      taskId: $taskId
      organizationSlug: $organizationSlug
      content: $content
      authorEmail: $authorEmail
    ) {
      comment {
        id
        content
        authorEmail
        createdAt
      }
    }
  }
`;

type Props = { taskId: string; organizationSlug: string };

export default function TaskComments({ taskId, organizationSlug }: Props) {
  const { data } = useQuery(COMMENTS_QUERY, { variables: { taskId } });
  const [content, setContent] = useState("");
  const [email, setEmail] = useState("");
  const [addComment, { loading }] = useMutation(ADD_COMMENT, {
    update(cache, { data: mutationData }) {
      const newComment = mutationData?.addTaskComment?.comment;
      if (!newComment) return;
      cache.modify({
        fields: {
          taskComments(existing = { edges: [] }) {
            const newEdge = { __typename: "TaskCommentNodeEdge", node: newComment };
            return { ...existing, edges: [newEdge, ...existing.edges] };
          },
        },
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !email.trim()) return;
    addComment({
      variables: {
        taskId,
        organizationSlug,
        content,
        authorEmail: email,
      },
      optimisticResponse: {
        addTaskComment: {
          __typename: "AddTaskComment",
          comment: {
            __typename: "TaskCommentNode",
            id: crypto.randomUUID(),
            content,
            authorEmail: email,
            createdAt: new Date().toISOString(),
          },
        },
      },
    });
    setContent("");
    setEmail("");
  };

  const comments: TaskComment[] =
    data?.taskComments?.edges?.map((edge: any) => ({
      ...edge.node,
    })) ?? [];

  return (
    <div className="mt-3 rounded-lg bg-slate-50 p-3 text-left">
      <p className="text-xs font-semibold uppercase text-slate-500">Comments</p>
      <div className="mt-2 flex flex-col gap-2">
        {comments.map((comment) => (
          <div key={comment.id} className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200">
            <p className="text-sm text-slate-900">{comment.content}</p>
            <p className="mt-1 text-xs text-slate-500">
              {comment.authorEmail} • {new Date(comment.createdAt).toLocaleString()}
            </p>
          </div>
        ))}
        {comments.length === 0 && <p className="text-xs text-slate-500">No comments yet.</p>}
      </div>

      <form className="mt-3 flex flex-col gap-2" onSubmit={handleSubmit}>
        <input
          required
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <textarea
          required
          placeholder="Add a comment"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-70"
        >
          {loading ? "Posting..." : "Post comment"}
        </button>
      </form>
    </div>
  );
}
