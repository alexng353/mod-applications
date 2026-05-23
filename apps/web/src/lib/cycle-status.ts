export type CycleStatusTone = "green" | "red" | "gray";

export function getCycleStatus(
  cycle: { isActive: boolean; submissionDeadline: string | Date | null },
  now = new Date(),
): { label: string; tone: CycleStatusTone } {
  if (cycle.submissionDeadline && new Date(cycle.submissionDeadline) < now) {
    return { label: "Closed", tone: "red" };
  }

  if (cycle.isActive) {
    return { label: "Active", tone: "green" };
  }

  return { label: "Inactive", tone: "gray" };
}
