import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "@/api";

export const Route = createFileRoute("/admin/submissions")({
  component: SubmissionsPage,
});

type ApplicantStatus =
  | "pending"
  | "verified"
  | "needs_review"
  | "rejected"
  | "waitlisted"
  | "accepted";

const STATUSES: ApplicantStatus[] = [
  "pending",
  "verified",
  "needs_review",
  "waitlisted",
  "accepted",
  "rejected",
];

function SubmissionsPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ApplicantStatus | "">("");
  const [reviewNote, setReviewNote] = useState("");
  const [nextStatus, setNextStatus] = useState<ApplicantStatus>("needs_review");

  const submissionsQuery = useQuery({
    queryKey: ["admin-submissions", statusFilter],
    queryFn: async () => {
      const res = await api.admin.submissions.get({
        query: { status: statusFilter || undefined },
      });
      if (res.error) throw new Error("Failed to load submissions");
      return res.data;
    },
  });

  const selected =
    submissionsQuery.data?.find((item) => item.id === selectedId) ?? null;

  const statusMutation = useMutation({
    mutationFn: async () => {
      if (!selectedId) return null;
      const res = await api.admin.submissions({ id: selectedId }).status.patch({
        status: nextStatus,
        reviewNote: reviewNote || null,
      });
      if (res.error) throw new Error("Failed to update submission");
      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admin-submissions"] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Moderator Applications
          </h1>
          <p className="text-sm text-gray-600">
            Review submitted Discord moderator applications.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as ApplicantStatus | "")
          }
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          {submissionsQuery.data?.map((submission) => (
            <button
              key={submission.id}
              onClick={() => {
                setSelectedId(submission.id);
                setReviewNote(submission.reviewNote ?? "");
                setNextStatus(submission.status as ApplicantStatus);
              }}
              className="block w-full border-b border-gray-100 p-4 text-left hover:bg-gray-50"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium text-gray-900">
                  {submission.firstName ||
                    submission.discordUsername ||
                    submission.email}
                </p>
                <StatusBadge status={submission.status as ApplicantStatus} />
              </div>
              <p className="mt-1 text-sm text-gray-500">{submission.email}</p>
            </button>
          ))}
          {submissionsQuery.data?.length === 0 && (
            <p className="p-4 text-sm text-gray-500">No submissions found.</p>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          {!selected ? (
            <p className="text-sm text-gray-500">
              Select an application to review.
            </p>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {[selected.firstName, selected.lastName]
                    .filter(Boolean)
                    .join(" ") || selected.email}
                </h2>
                <p className="text-sm text-gray-500">{selected.email}</p>
              </div>
              <Detail
                label="Discord"
                value={`${selected.discordUsername ?? "—"} (${selected.discordUserId ?? "no ID"})`}
              />
              <Detail
                label="Member duration"
                value={selected.serverMemberDuration ?? "—"}
              />
              <LongDetail
                label="Contact details"
                value={selected.contactDetails}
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
              <LongDetail
                label="Experience"
                value={selected.moderationExperience}
              />
              <LongDetail
                label="Conflict scenario"
                value={selected.conflictResponse}
              />
              <LongDetail
                label="Rule-breaking scenario"
                value={selected.ruleBreakingResponse}
              />

              <div className="space-y-3 border-t border-gray-200 pt-5">
                <label className="block text-sm font-medium text-gray-700">
                  Status
                </label>
                <select
                  value={nextStatus}
                  onChange={(e) =>
                    setNextStatus(e.target.value as ApplicantStatus)
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.replace("_", " ")}
                    </option>
                  ))}
                </select>
                <label className="block text-sm font-medium text-gray-700">
                  Review note
                </label>
                <textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <button
                  onClick={() => statusMutation.mutate()}
                  disabled={statusMutation.isPending}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {statusMutation.isPending ? "Saving..." : "Save Review"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: ApplicantStatus }) {
  return (
    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium capitalize text-gray-700">
      {status.replace("_", " ")}
    </span>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm">
      <span className="font-medium text-gray-500">{label}: </span>
      <span className="text-gray-900">{value}</span>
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
