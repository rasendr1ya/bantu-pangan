import type { ClaimStatus } from "@/lib/types";
import { CLAIM_STATUS_LABEL } from "@/lib/constants";
import { StatusPill } from "./ui";

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  const tone =
    status === "accepted"
      ? "green"
      : status === "pending"
        ? "amber"
        : status === "rejected"
          ? "red"
          : status === "completed"
            ? "blue"
            : "neutral";
  return <StatusPill tone={tone}>{CLAIM_STATUS_LABEL[status]}</StatusPill>;
}
