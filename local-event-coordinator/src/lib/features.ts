import type { Profile } from "@/types/database";

export const FREE_TIER_MAX_EVENTS = 1;

export function isProActive(profile: Pick<Profile, "plan_tier" | "subscription_status"> | null | undefined): boolean {
  if (!profile) return false;
  return (
    profile.plan_tier === "pro" &&
    (profile.subscription_status === "active" ||
      profile.subscription_status === "trialing")
  );
}

export function canCreateEvent(
  profile: Pick<Profile, "plan_tier" | "subscription_status"> | null | undefined,
  currentEventCount: number
): boolean {
  if (isProActive(profile)) return true;
  return currentEventCount < FREE_TIER_MAX_EVENTS;
}

export function canUseAiParser(
  profile: Pick<Profile, "plan_tier" | "subscription_status"> | null | undefined
): boolean {
  return isProActive(profile);
}

export function canExportPrintPacket(
  profile: Pick<Profile, "plan_tier" | "subscription_status"> | null | undefined
): boolean {
  return isProActive(profile);
}

export function canUseCustomBranding(
  profile: Pick<Profile, "plan_tier" | "subscription_status"> | null | undefined
): boolean {
  return isProActive(profile);
}

export function formatEventDate(dateStr: string): string {
  if (!dateStr) return "TBD";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function buildVendorSmsTemplate(params: {
  vendorName: string;
  eventTitle: string;
  eventDate: string;
  venueName: string;
  arrivalStart: string;
  arrivalEnd: string;
  magicUrl: string;
}): string {
  const windowStr = params.arrivalStart
    ? `${params.arrivalStart}${params.arrivalEnd ? `–${params.arrivalEnd}` : ""}`
    : "TBD";
  const venueStr = params.venueName ? ` at ${params.venueName}` : "";
  return `Hi ${params.vendorName}! Here is your day-of load-in pass for ${params.eventTitle} (${formatEventDate(
    params.eventDate
  )}${venueStr}). Arrival window: ${windowStr}. Tap your private link to view venue info, check in on arrival, and check off setup items (no login needed): ${params.magicUrl}`;
}
