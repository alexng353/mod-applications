import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "@/api";

export const Route = createFileRoute("/reviewer/")({
  component: ReviewerPage,
});

type ApplicantStatus =
  | "pending"
  | "verified"
  | "needs_review"
  | "rejected"
  | "waitlisted"
  | "accepted";
const STATUSES: ApplicantStatus[] = [
  "needs_review",
  "waitlisted",
  "accepted",
  "rejected",
];

function ReviewerPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [status, setStatus] = useState<ApplicantStatus>("needs_review");

  const submissionsQuery = useQuery({
    queryKey: ["reviewer-submissions"],
    queryFn: async () => {
      const res = await api.reviewer.submissions.get({ query: {} });
      if (res.error) throw new Error("Failed to load submissions");
      return res.data;
    },
  });

  const selected =
    submissionsQuery.data?.find((item) => item.id === selectedId) ?? null;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selectedId) return null;
      const res = await api.reviewer.submissions({ id: selectedId }).patch({
        status,
        reviewNote: reviewNote || null,
      });
      if (res.error) throw new Error("Failed to save review");
      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["reviewer-submissions"] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Review Applications
        </h1>
        <p className="text-sm text-gray-600">
          Evaluate Discord moderator applications for the active cycle.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
          {submissionsQuery.data?.map((submission) => (
            <button
              key={submission.id}
              onClick={() => {
                setSelectedId(submission.id);
                setReviewNote(submission.reviewNote ?? "");
                setStatus(submission.status as ApplicantStatus);
              }}
              className="block w-full border-b border-gray-100 p-4 text-left hover:bg-gray-50"
            >
              <p className="font-medium text-gray-900">
                {submission.discordUsername || submission.email}
              </p>
              <p className="text-sm text-gray-500">
                {submission.status.replace("_", " ")}
              </p>
            </button>
          ))}
          {submissionsQuery.data?.length === 0 && (
            <p className="p-4 text-sm text-gray-500">
              No applications ready for review.
            </p>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          {!selected ? (
            <p className="text-sm text-gray-500">Select an application.</p>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {selected.discordUsername ?? selected.email}
                </h2>
                <p className="text-sm text-gray-500">
                  {[selected.firstName, selected.lastName]
                    .filter(Boolean)
                    .join(" ") || selected.email}
                </p>
              </div>
              <Detail label="Discord ID" value={selected.discordUserId} />
              <Detail
                label="Member duration"
                value={selected.serverMemberDuration}
              />
              <LongDetail
                label="Contact details"
                value={selected.contactDetails}
              />
              <LongDetail
                label="Experience"
                value={selected.moderationExperience}
              />
              <LongDetail
                label="Conflict response"
                value={selected.conflictResponse}
              />
              <LongDetail
                label="Rule response"
                value={selected.ruleBreakingResponse}
              />
              <LongDetail
                label="Course schedule"
                value={selected.availability}
              />
              {selected.courseScheduleImage && (
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Course schedule image
                  </p>
                  <img
                    src={selected.courseScheduleImage}
                    alt="Uploaded course schedule"
                    className="mt-1 max-h-96 rounded-lg border border-gray-200 object-contain"
                  />
                </div>
              )}
              <div className="space-y-3 border-t border-gray-200 pt-5">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ApplicantStatus)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {STATUSES.map((item) => (
                    <option key={item} value={item}>
                      {item.replace("_", " ")}
                    </option>
                  ))}
                </select>
                <textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  placeholder="Internal review note"
                />
                <button
                  onClick={() => mutation.mutate()}
                  disabled={mutation.isPending}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {mutation.isPending ? "Saving..." : "Save Review"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <p className="text-sm">
      <span className="font-medium text-gray-500">{label}: </span>
      {value || "—"}
    </p>
  );
}

function LongDetail({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-1 whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm text-gray-800">
        {value || "—"}
      </p>
    </div>
  );
}
