import { notFound, redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { EventWorkspace } from "@/components/dashboard/EventWorkspace";
import type {
  ChecklistItem,
  EventRecord,
  EventVendor,
  Profile,
  TimelineItem,
} from "@/types/database";

interface EventPageProps {
  params: Promise<{ id: string }>;
}

export default async function EventDashboardPage({ params }: EventPageProps) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: profileData },
    { data: eventData },
    { data: vendorsData },
    { data: timelineData },
    { data: checklistData },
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
    supabase
      .from("checklist_items")
      .select("*")
      .eq("event_id", id)
      .order("sort_order", { ascending: true }),
  ]);

  if (!eventData) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar profile={(profileData as Profile | null) ?? null} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <EventWorkspace
          initialEvent={eventData as EventRecord}
          initialVendors={(vendorsData as EventVendor[] | null) ?? []}
          initialTimeline={(timelineData as TimelineItem[] | null) ?? []}
          initialChecklist={(checklistData as ChecklistItem[] | null) ?? []}
          profile={(profileData as Profile | null) ?? null}
        />
      </main>
      <Footer compact />
    </div>
  );
}
