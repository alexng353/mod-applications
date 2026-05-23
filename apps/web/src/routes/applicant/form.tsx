import {
  APPLICATION_FORM_STEPS,
  canAdvanceFromStep,
  getStepProgress,
  type ModeratorApplicationDraft,
} from "@mod-applications/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { api } from "@/api";
import { useFormStore } from "@/hooks/use-form-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/applicant/form")({
  validateSearch: (search: Record<string, unknown>) => ({
    step: Number(search.step) || 3,
  }),
  component: FormPage,
});

type FormState = Awaited<ReturnType<typeof api.form.state.get>>["data"];
type Applicant = NonNullable<FormState>["applicant"];
type YearConfig = NonNullable<FormState>["year"];

function Label({
  children,
  htmlFor,
}: {
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-sm font-medium text-gray-700 mb-1"
    >
      {children}
    </label>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition",
        props.className,
      )}
    />
  );
}

function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition",
        props.className,
      )}
    />
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      {message}
    </div>
  );
}

function SubmitButton({
  loading,
  children,
}: {
  loading: boolean;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full rounded-lg bg-indigo-600 px-6 py-2.5 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
    >
      {loading ? "Saving..." : (children ?? "Continue")}
    </button>
  );
}

function Stepper({
  currentStep,
  maxStep,
}: {
  currentStep: number;
  maxStep: number;
}) {
  const progress = getStepProgress(currentStep);

  return (
    <div className="mb-8">
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
          Moderator Application
        </h1>
        <span className="text-sm text-gray-500">
          Step {progress.current} of {progress.total}
        </span>
      </div>
      <div className="mb-4 h-2 w-full rounded-full bg-gray-200">
        <div
          className="h-2 rounded-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${progress.percent}%` }}
        />
      </div>
      <div className="hidden items-center gap-1 overflow-x-auto pb-2 sm:flex">
        {APPLICATION_FORM_STEPS.map((item) => {
          const accessible = item.step <= maxStep;
          const active = item.step === currentStep;
          return (
            <div
              key={item.step}
              className={cn(
                "whitespace-nowrap rounded-full px-3 py-1 text-xs",
                active && "bg-indigo-600 font-medium text-white",
                !active && accessible && "bg-indigo-100 text-indigo-700",
                !active && !accessible && "bg-gray-100 text-gray-400",
              )}
            >
              {item.label}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function useDraftField<T>(
  step: number,
  field: string,
  serverValue: T,
): [T, (v: T) => void] {
  const { getDraft, setDraft } = useFormStore();
  const draft = getDraft(step);
  const initial = field in draft ? (draft[field] as T) : serverValue;
  const [value, setValueRaw] = useState<T>(initial);

  const setValue = useCallback(
    (v: T) => {
      setValueRaw(v);
      setDraft(step, { ...useFormStore.getState().getDraft(step), [field]: v });
    },
    [step, field, setDraft],
  );

  return [value, setValue];
}

function useStepMutation(stepNumber: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const res = await api.form
        .step({ stepNumber: String(stepNumber) })
        .patch(body as never);
      if (res.error) {
        throw new Error(
          typeof res.error.value === "string"
            ? res.error.value
            : "Failed to save",
        );
      }
      return res.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["form-state"] }),
  });
}

function DiscordAccountStep({
  applicant,
  onSuccess,
}: {
  applicant: Applicant;
  onSuccess: () => void;
}) {
  const [discordUsername, setDiscordUsername] = useDraftField(
    3,
    "discordUsername",
    applicant.discordUsername ?? "",
  );
  const [discordUserId, setDiscordUserId] = useDraftField(
    3,
    "discordUserId",
    applicant.discordUserId ?? "",
  );
  const [error, setError] = useState("");
  const { clearStep } = useFormStore();
  const mutation = useStepMutation(3);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const draft: ModeratorApplicationDraft = { discordUsername, discordUserId };
    if (!canAdvanceFromStep(3, draft)) {
      setError("Discord username and user ID are required.");
      return;
    }
    mutation.mutate(
      { discordUsername, discordUserId },
      {
        onSuccess: () => {
          clearStep(3);
          onSuccess();
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Discord Account</h2>
      {error && <ErrorBanner message={error} />}
      {mutation.isError && <ErrorBanner message={mutation.error.message} />}
      <div>
        <Label htmlFor="discordUsername">Discord username</Label>
        <Input
          id="discordUsername"
          value={discordUsername}
          onChange={(e) => setDiscordUsername(e.target.value)}
          placeholder="username or username#1234"
          required
        />
      </div>
      <div>
        <Label htmlFor="discordUserId">Discord user ID</Label>
        <Input
          id="discordUserId"
          value={discordUserId}
          onChange={(e) => setDiscordUserId(e.target.value)}
          placeholder="123456789012345678"
          required
        />
      </div>
      <SubmitButton loading={mutation.isPending} />
    </form>
  );
}

function EligibilityStep({
  applicant,
  onSuccess,
}: {
  applicant: Applicant;
  onSuccess: () => void;
}) {
  const [firstName, setFirstName] = useDraftField(
    4,
    "firstName",
    applicant.firstName ?? "",
  );
  const [lastName, setLastName] = useDraftField(
    4,
    "lastName",
    applicant.lastName ?? "",
  );
  const [ageConfirmed, setAgeConfirmed] = useDraftField(
    4,
    "ageConfirmed",
    applicant.ageConfirmed,
  );
  const [contactDetails, setContactDetails] = useDraftField(
    4,
    "contactDetails",
    applicant.contactDetails ?? "",
  );
  const [serverMemberDuration, setServerMemberDuration] = useDraftField(
    4,
    "serverMemberDuration",
    applicant.serverMemberDuration ?? "",
  );
  const [error, setError] = useState("");
  const { clearStep } = useFormStore();
  const mutation = useStepMutation(4);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      setError("First and last name are required.");
      return;
    }
    if (
      !canAdvanceFromStep(4, {
        ageConfirmed,
        contactDetails,
        serverMemberDuration,
      })
    ) {
      setError(
        "Confirm you are at least 18 and provide contact details and Discord membership history.",
      );
      return;
    }
    mutation.mutate(
      {
        firstName,
        lastName,
        ageConfirmed,
        contactDetails,
        serverMemberDuration,
      },
      {
        onSuccess: () => {
          clearStep(4);
          onSuccess();
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Eligibility</h2>
      {error && <ErrorBanner message={error} />}
      {mutation.isError && <ErrorBanner message={mutation.error.message} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="firstName">First name</Label>
          <Input
            id="firstName"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="lastName">Last name</Label>
          <Input
            id="lastName"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </div>
      </div>
      <div>
        <Label htmlFor="contactDetails">Contact details</Label>
        <TextArea
          id="contactDetails"
          rows={3}
          value={contactDetails}
          onChange={(e) => setContactDetails(e.target.value)}
          placeholder="Best way to reach you outside Discord, such as phone number, alternate email, or Signal."
          required
        />
        <p className="mt-1 text-xs text-gray-500">
          Your login email is already recorded; add any other contact method
          staff should use for follow-up.
        </p>
      </div>
      <div>
        <Label htmlFor="serverMemberDuration">
          How long have you been in the Discord?
        </Label>
        <Input
          id="serverMemberDuration"
          value={serverMemberDuration}
          onChange={(e) => setServerMemberDuration(e.target.value)}
          placeholder="e.g. 2 years"
          required
        />
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-sm text-gray-800">
        <input
          type="checkbox"
          checked={ageConfirmed}
          onChange={(e) => setAgeConfirmed(e.target.checked)}
          className="mt-0.5 accent-indigo-600"
        />
        I confirm I am at least 18 years old and understand that moderators are
        expected to follow the community code of conduct.
      </label>
      <SubmitButton loading={mutation.isPending} />
    </form>
  );
}

function ExperienceStep({
  applicant,
  onSuccess,
}: {
  applicant: Applicant;
  onSuccess: () => void;
}) {
  const [moderationExperience, setModerationExperience] = useDraftField(
    5,
    "moderationExperience",
    applicant.moderationExperience ?? "",
  );
  const [error, setError] = useState("");
  const { clearStep } = useFormStore();
  const mutation = useStepMutation(5);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canAdvanceFromStep(5, { moderationExperience })) {
      setError("Tell us about your moderation or community experience.");
      return;
    }
    mutation.mutate(
      { moderationExperience },
      {
        onSuccess: () => {
          clearStep(5);
          onSuccess();
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">
        Moderation Experience
      </h2>
      {error && <ErrorBanner message={error} />}
      {mutation.isError && <ErrorBanner message={mutation.error.message} />}
      <div>
        <Label htmlFor="moderationExperience">Relevant experience</Label>
        <TextArea
          id="moderationExperience"
          rows={7}
          value={moderationExperience}
          onChange={(e) => setModerationExperience(e.target.value)}
          required
        />
      </div>
      <SubmitButton loading={mutation.isPending} />
    </form>
  );
}

function ScenarioStep({
  applicant,
  onSuccess,
}: {
  applicant: Applicant;
  onSuccess: () => void;
}) {
  const [conflictResponse, setConflictResponse] = useDraftField(
    6,
    "conflictResponse",
    applicant.conflictResponse ?? "",
  );
  const [ruleBreakingResponse, setRuleBreakingResponse] = useDraftField(
    6,
    "ruleBreakingResponse",
    applicant.ruleBreakingResponse ?? "",
  );
  const [error, setError] = useState("");
  const { clearStep } = useFormStore();
  const mutation = useStepMutation(6);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canAdvanceFromStep(6, { conflictResponse, ruleBreakingResponse })) {
      setError("Both scenario responses are required.");
      return;
    }
    mutation.mutate(
      { conflictResponse, ruleBreakingResponse },
      {
        onSuccess: () => {
          clearStep(6);
          onSuccess();
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">
        Scenario Responses
      </h2>
      {error && <ErrorBanner message={error} />}
      {mutation.isError && <ErrorBanner message={mutation.error.message} />}
      <div>
        <Label htmlFor="conflictResponse">
          Two members start escalating a hostile argument. What do you do?
        </Label>
        <TextArea
          id="conflictResponse"
          rows={5}
          value={conflictResponse}
          onChange={(e) => setConflictResponse(e.target.value)}
          required
        />
      </div>
      <div>
        <Label htmlFor="ruleBreakingResponse">
          A friend breaks a server rule in public chat. How do you handle it?
        </Label>
        <TextArea
          id="ruleBreakingResponse"
          rows={5}
          value={ruleBreakingResponse}
          onChange={(e) => setRuleBreakingResponse(e.target.value)}
          required
        />
      </div>
      <SubmitButton loading={mutation.isPending} />
    </form>
  );
}

function CourseScheduleStep({
  applicant,
  onSuccess,
}: {
  applicant: Applicant;
  onSuccess: () => void;
}) {
  const [availability, setAvailability] = useDraftField(
    7,
    "availability",
    applicant.availability ?? "",
  );
  const [courseScheduleImage, setCourseScheduleImage] = useDraftField(
    7,
    "courseScheduleImage",
    applicant.courseScheduleImage ?? "",
  );
  const [error, setError] = useState("");
  const { clearStep } = useFormStore();
  const mutation = useStepMutation(7);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canAdvanceFromStep(7, { availability, courseScheduleImage })) {
      setError("Add your course schedule as text or upload an image.");
      return;
    }
    mutation.mutate(
      { availability, courseScheduleImage },
      {
        onSuccess: () => {
          clearStep(7);
          onSuccess();
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Course Schedule</h2>
      {error && <ErrorBanner message={error} />}
      {mutation.isError && <ErrorBanner message={mutation.error.message} />}
      <p className="text-sm text-gray-600">
        Paste your course schedule below or upload a screenshot. One of the two
        is required.
      </p>
      <div>
        <Label htmlFor="availability">Course schedule</Label>
        <TextArea
          id="availability"
          rows={7}
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          placeholder="List your current courses, lab/tutorial times, and any recurring commitments that affect when you can moderate."
        />
      </div>
      <div className="rounded-lg border border-dashed border-gray-300 p-4">
        <Label htmlFor="courseScheduleImage">Course schedule screenshot</Label>
        <Input
          id="courseScheduleImage"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) {
              setCourseScheduleImage("");
              return;
            }
            if (!file.type.startsWith("image/")) {
              setError("Upload a PNG, JPEG, or WebP image.");
              return;
            }
            const reader = new FileReader();
            reader.onload = () => setCourseScheduleImage(String(reader.result));
            reader.readAsDataURL(file);
          }}
        />
        {courseScheduleImage && (
          <div className="mt-3 space-y-2">
            <img
              src={courseScheduleImage}
              alt="Uploaded course schedule preview"
              className="max-h-64 rounded-lg border border-gray-200 object-contain"
            />
            <button
              type="button"
              onClick={() => setCourseScheduleImage("")}
              className="text-sm font-medium text-red-600 hover:text-red-700"
            >
              Remove image
            </button>
          </div>
        )}
      </div>
      <SubmitButton loading={mutation.isPending} />
    </form>
  );
}

function StandardsStep({
  year,
  onSuccess,
}: {
  year: NonNullable<YearConfig>;
  onSuccess: () => void;
}) {
  const [standardsAccepted, setStandardsAccepted] = useState(false);
  const [error, setError] = useState("");
  const mutation = useStepMutation(8);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canAdvanceFromStep(8, { standardsAccepted })) {
      setError("You must accept the community standards to submit.");
      return;
    }
    mutation.mutate({ standardsAccepted: true }, { onSuccess });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">
        Community Standards
      </h2>
      {error && <ErrorBanner message={error} />}
      {mutation.isError && <ErrorBanner message={mutation.error.message} />}
      <div className="max-h-80 overflow-y-auto rounded-lg border border-gray-200 bg-gray-50 p-4">
        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-700">
          {year.tosText}
        </pre>
      </div>
      <label className="flex items-start gap-3 text-sm text-gray-800">
        <input
          type="checkbox"
          checked={standardsAccepted}
          onChange={(e) => setStandardsAccepted(e.target.checked)}
          className="mt-0.5 accent-indigo-600"
        />
        I understand that moderators are expected to be fair, discreet, active,
        and accountable.
      </label>
      <SubmitButton loading={mutation.isPending}>
        Submit Application
      </SubmitButton>
    </form>
  );
}

function CompletionScreen() {
  return (
    <div className="space-y-6 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700">
        <svg
          className="h-8 w-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 13l4 4L19 7"
          />
        </svg>
      </div>
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Application Submitted
        </h2>
        <p className="mt-2 text-gray-600">
          Thanks for applying. Staff will review your responses and follow up by
          email.
        </p>
      </div>
    </div>
  );
}

function FormPage() {
  const { step } = Route.useSearch();
  const navigate = useNavigate();
  const {
    data: formState,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["form-state"],
    queryFn: async () => {
      const res = await api.form.state.get();
      if (res.error)
        throw new Error(
          typeof res.error.value === "string"
            ? res.error.value
            : "Failed to load form",
        );
      return res.data;
    },
  });

  if (isLoading)
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  if (isError)
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <ErrorBanner message={error.message} />
      </div>
    );
  if (!formState?.applicant || !formState.year)
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <ErrorBanner message="Application not found." />
      </div>
    );

  const { applicant, year } = formState;
  const currentStep = Math.min(Math.max(step, 3), applicant.currentStep);

  function goNext() {
    navigate({
      to: "/applicant/form",
      search: { step: Math.min(currentStep + 1, 8) },
    });
  }

  if (applicant.formCompleted) {
    return (
      <PageShell year={year}>
        <CompletionScreen />
      </PageShell>
    );
  }

  return (
    <PageShell year={year}>
      <Stepper currentStep={currentStep} maxStep={applicant.currentStep} />
      {currentStep === 3 && (
        <DiscordAccountStep applicant={applicant} onSuccess={goNext} />
      )}
      {currentStep === 4 && (
        <EligibilityStep applicant={applicant} onSuccess={goNext} />
      )}
      {currentStep === 5 && (
        <ExperienceStep applicant={applicant} onSuccess={goNext} />
      )}
      {currentStep === 6 && (
        <ScenarioStep applicant={applicant} onSuccess={goNext} />
      )}
      {currentStep === 7 && (
        <CourseScheduleStep applicant={applicant} onSuccess={goNext} />
      )}
      {currentStep === 8 && <StandardsStep year={year} onSuccess={goNext} />}
    </PageShell>
  );
}

function PageShell({
  year,
  children,
}: {
  year: NonNullable<YearConfig>;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-3xl px-4">
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900">{year.eventName}</h1>
          {year.description && (
            <p className="mt-2 text-sm text-gray-600">{year.description}</p>
          )}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
