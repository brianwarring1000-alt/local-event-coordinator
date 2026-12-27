import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BillingClient } from "@/components/billing/BillingClient";
import type { Profile } from "@/types/database";

interface BillingPageProps {
  searchParams: Promise<{ checkout?: string }>;
}

export default async function BillingPage({ searchParams }: BillingPageProps) {
  const { checkout } = await searchParams;
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirect=/settings/billing");
  }

  const [{ data: profileData }, { count: eventsCount }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("is_archived", false),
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

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar profile={profile} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <BillingClient
          initialProfile={profile}
          activeEventsCount={eventsCount ?? 0}
          checkoutStatus={checkout || null}
        />
      </main>
      <Footer compact />
    </div>
  );
}
