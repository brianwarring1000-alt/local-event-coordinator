import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { EventsListClient } from "@/components/events/EventsListClient";
import type { EventRecord, Profile } from "@/types/database";

export default async function EventsPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profileData }, { data: eventsData }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("events")
      .select("*")
      .eq("owner_id", user.id)
      .order("event_date", { ascending: true }),
  ]);

  let profile = profileData as Profile | null;
  if (!profile) {
    const { data: created } = await supabase
      .from("profiles")
      .upsert({ id: user.id, email: user.email || "" })
      .select("*")
      .single();
    profile = (created as Profile | null) ?? null;
  }

  const events = (eventsData as EventRecord[] | null) ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar profile={profile} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <EventsListClient
          initialEvents={events}
          profile={profile}
          userId={user.id}
        />
      </main>
      <Footer compact />
    </div>
  );
}
