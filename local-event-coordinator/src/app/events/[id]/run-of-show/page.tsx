import { notFound, redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { RunOfShowPrintView } from "@/components/print/RunOfShowPrintView";
import { Footer } from "@/components/Footer";
import type {
  EventRecord,
  EventVendor,
  Profile,
  TimelineItem,
} from "@/types/database";

interface RunOfShowPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ autoprint?: string }>;
}

export default async function RunOfShowPage({
  params,
  searchParams,
}: RunOfShowPageProps) {
  const { id } = await params;
  const { autoprint } = await searchParams;
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?redirect=/events/${id}/run-of-show`);
  }

  const [
    { data: profileData },
    { data: eventData },
    { data: vendorsData },
    { data: timelineData },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("events")
      .select("*")
      .eq("id", id)
      .eq("owner_id", user.id)
      .maybeSingle(),
    supabase
      .from("event_vendors")
      .select("*")
      .eq("event_id", id)
      .order("arrival_window_start", { ascending: true }),
    supabase
      .from("timeline_items")
      .select("*")
      .eq("event_id", id)
      .order("start_time", { ascending: true }),
  ]);

  if (!eventData) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6">
        <RunOfShowPrintView
          event={eventData as EventRecord}
          vendors={(vendorsData as EventVendor[] | null) ?? []}
          timeline={(timelineData as TimelineItem[] | null) ?? []}
          profile={(profileData as Profile | null) ?? null}
          autoPrint={autoprint === "1"}
        />
      </main>
      <Footer compact />
    </div>
  );
}
