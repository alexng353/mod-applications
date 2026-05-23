import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "@/api";
import { getCycleStatus, type CycleStatusTone } from "@/lib/cycle-status";

export const Route = createFileRoute("/admin/settings")({
  component: CyclesPage,
});

type CycleForm = {
  year: number;
  eventName: string;
  description: string;
  submissionDeadline: string;
  formSlug: string;
  tosText: string;
  emailDomainRestriction: string;
};

type Cycle = NonNullable<
  Awaited<ReturnType<typeof api.settings.years.get>>["data"]
>[number];

const DEFAULT_FORM: CycleForm = {
  year: new Date().getFullYear(),
  eventName: "Discord Moderator Applications",
  description: "Apply to help moderate the community Discord server.",
  submissionDeadline: "",
  formSlug: "discord-mods",
  tosText:
    "Moderators are expected to act fairly, protect private information, de-escalate conflict, and follow staff direction.",
  emailDomainRestriction: "",
};

const inputClass =
  "mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

function CyclesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CycleForm>(DEFAULT_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);

  const yearsQuery = useQuery({
    queryKey: ["years"],
    queryFn: async () => {
      const res = await api.settings.years.get();
      if (res.error) throw new Error("Failed to load application cycles");
      return res.data;
    },
  });

  const cycles = yearsQuery.data ?? [];
  const selectedCycle = editingId
    ? cycles.find((cycle) => cycle.id === editingId)
    : null;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        description: form.description,
        submissionDeadline: form.submissionDeadline || null,
        formSlug: form.formSlug || null,
        emailDomainRestriction: form.emailDomainRestriction || null,
      };
      const res = editingId
        ? await api.settings.years({ id: editingId }).patch(payload)
        : await api.settings.years.post(payload);
      if (res.error) throw new Error("Failed to save application cycle");
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["years"] }),
  });

  const activateMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.settings.years({ id }).activate.post();
      if (res.error) throw new Error("Failed to activate cycle");
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["years"] }),
  });

  function editCycle(cycle: Cycle) {
    setEditingId(cycle.id);
    setForm({
      year: cycle.year,
      eventName: cycle.eventName,
      description: cycle.description ?? "",
      submissionDeadline: cycle.submissionDeadline
        ? new Date(cycle.submissionDeadline).toISOString().slice(0, 16)
        : "",
      formSlug: cycle.formSlug ?? "",
      tosText: cycle.tosText,
      emailDomainRestriction: cycle.emailDomainRestriction ?? "",
    });
  }

  function startNewCycle() {
    setEditingId(null);
    setForm(DEFAULT_FORM);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Cycles</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage Discord moderator application cycles, deadlines, and
          applicant-facing copy.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-200 p-4">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                Existing Cycles
              </h2>
              <p className="text-xs text-gray-500">Select a cycle to edit.</p>
            </div>
            <button
              type="button"
              onClick={startNewCycle}
              className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
            >
              New
            </button>
          </div>

          <div className="divide-y divide-gray-100">
            {cycles.map((cycle) => {
              const status = getCycleStatus(cycle);
              const selected = cycle.id === editingId;
              return (
                <button
                  key={cycle.id}
                  type="button"
                  onClick={() => editCycle(cycle)}
                  className={`block w-full p-4 text-left transition hover:bg-gray-50 ${
                    selected ? "bg-indigo-50" : "bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-gray-900">
                        {cycle.eventName}
                      </p>
                      <p className="mt-0.5 text-sm text-gray-500">
                        {cycle.year}
                      </p>
                    </div>
                    <StatusBadge status={status} />
                  </div>
                  {cycle.submissionDeadline && (
                    <p className="mt-2 text-xs text-gray-500">
                      Closes {formatDate(cycle.submissionDeadline)}
                    </p>
                  )}
                </button>
              );
            })}
            {cycles.length === 0 && (
              <p className="p-4 text-sm text-gray-500">No cycles yet.</p>
            )}
          </div>
        </aside>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="rounded-xl border border-gray-200 bg-white shadow-sm"
        >
          <div className="border-b border-gray-200 p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {editingId ? "Edit Cycle" : "Create Cycle"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Fields below are editable inputs. Public copy appears on the
                  applicant form.
                </p>
              </div>
              {selectedCycle && (
                <StatusBadge status={getCycleStatus(selectedCycle)} />
              )}
            </div>
          </div>

          <div className="space-y-6 p-6">
            {saveMutation.isError && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {saveMutation.error.message}
              </p>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field
                label="Cycle year"
                hint="Used in admin lists and generated application references."
              >
                <input
                  type="number"
                  value={form.year}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, year: Number(e.target.value) }))
                  }
                  className={inputClass}
                  placeholder="2026"
                  required
                />
              </Field>
              <Field
                label="Form slug"
                hint="Public URL segment, e.g. /discord-mods/register."
              >
                <input
                  value={form.formSlug}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, formSlug: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="discord-mods"
                />
              </Field>
            </div>

            <Field
              label="Application title"
              hint="Shown at the top of the applicant form."
            >
              <input
                value={form.eventName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, eventName: e.target.value }))
                }
                className={inputClass}
                placeholder="Discord Moderator Applications 2026"
                required
              />
            </Field>

            <Field
              label="Description"
              hint="Short intro shown before the application steps."
            >
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                className={`${inputClass} min-h-28 resize-y`}
                placeholder="Apply to help moderate the community Discord server."
              />
            </Field>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field
                label="Submission deadline"
                hint="After this date, applicants cannot request codes or submit changes."
              >
                <input
                  type="datetime-local"
                  value={form.submissionDeadline}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      submissionDeadline: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field
                label="Allowed email domain"
                hint="Optional. Use sfu.ca to restrict applicants to @sfu.ca emails."
              >
                <input
                  value={form.emailDomainRestriction}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      emailDomainRestriction: e.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="sfu.ca"
                />
              </Field>
            </div>

            <Field
              label="Community standards"
              hint="Applicants must accept this text on the final step."
            >
              <textarea
                value={form.tosText}
                onChange={(e) =>
                  setForm((f) => ({ ...f, tosText: e.target.value }))
                }
                className={`${inputClass} min-h-40 resize-y`}
                placeholder="Moderators are expected to act fairly..."
                required
              />
            </Field>
          </div>

          <div className="flex flex-col gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-gray-500">
              {editingId
                ? "Changes apply immediately after saving."
                : "Create the cycle, then activate it from the sidebar if needed."}
            </p>
            <div className="flex gap-2">
              {editingId && selectedCycle && !selectedCycle.isActive && (
                <button
                  type="button"
                  onClick={() => activateMutation.mutate(selectedCycle.id)}
                  disabled={activateMutation.isPending}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Activate
                </button>
              )}
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
              >
                {saveMutation.isPending
                  ? "Saving..."
                  : editingId
                    ? "Update Cycle"
                    : "Create Cycle"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: { label: string; tone: CycleStatusTone };
}) {
  const colors: Record<CycleStatusTone, string> = {
    green: "bg-green-50 text-green-700 ring-green-200",
    red: "bg-red-50 text-red-700 ring-red-200",
    gray: "bg-gray-50 text-gray-600 ring-gray-200",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ${colors[status.tone]}`}
    >
      {status.label}
    </span>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </span>
      <span className="mt-0.5 block text-xs text-gray-500">{hint}</span>
      {children}
    </label>
  );
}

function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
