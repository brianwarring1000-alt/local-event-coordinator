import { NextResponse } from "next/server";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      { ok: false, error: "Supabase env vars not configured" },
      { status: 500 }
    );
  }

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: supabaseAnonKey,
    };

    // Only attach Authorization Bearer header for legacy JWT anon keys;
    // newer Supabase `sb_publishable_...` keys fail with 401 if sent as a Bearer JWT.
    if (supabaseAnonKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${supabaseAnonKey}`;
    }

    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/get_vendor_view`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        token: "00000000-0000-0000-0000-000000000000",
      }),
      cache: "no-store",
    });

    return NextResponse.json({
      ok: res.ok,
      status: res.status,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Ping failed",
      },
      { status: 502 }
    );
  }
}
