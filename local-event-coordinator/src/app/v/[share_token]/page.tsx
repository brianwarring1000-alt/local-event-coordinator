import { notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { VendorMagicView } from "@/components/vendor/VendorMagicView";
import { Footer } from "@/components/Footer";
import type { VendorMagicViewData } from "@/types/database";

interface VendorPageProps {
  params: Promise<{ share_token: string }>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function VendorMagicLinkPage({ params }: VendorPageProps) {
  const { share_token } = await params;

  if (!UUID_REGEX.test(share_token)) {
    notFound();
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc("get_vendor_view", {
    token: share_token,
  });

  if (error || !data) {
    notFound();
  }

  const vendorData = data as VendorMagicViewData;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:py-10">
        <VendorMagicView initialData={vendorData} shareToken={share_token} />
      </main>
      <Footer compact />
    </div>
  );
}
