import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { canUseAiParser } from "@/lib/features";
import type { ParsedNotesResult, Profile } from "@/types/database";

interface ParseNotesRequestBody {
  event_date?: string;
  raw_notes?: string;
  existing_vendors?: Array<{ name: string; role?: string }>;
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profileData } = await supabase
      .from("profiles")
      .select("plan_tier, subscription_status")
      .eq("id", user.id)
      .maybeSingle();

    if (!canUseAiParser(profileData as Profile | null)) {
      return NextResponse.json(
        {
          error:
            "AI Notes Parser is a Pro feature. Please upgrade your plan to unlock it.",
          upgrade_required: true,
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as ParseNotesRequestBody;
    const rawNotes = (body.raw_notes || "").trim();
    const eventDate = body.event_date || "Unknown date";
    const existingVendors = Array.isArray(body.existing_vendors)
      ? body.existing_vendors
      : [];

    if (!rawNotes || rawNotes.length < 10) {
      return NextResponse.json(
        { error: "Please paste event notes, emails, or SMS threads to parse." },
        { status: 400 }
      );
    }

    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    const systemPrompt = `You are an expert event logistics coordinator AI.
Parse messy raw event notes, emails, or SMS threads into a strict JSON object with the exact structure below.

Event Date: ${eventDate}
Existing Vendors already in the event: ${JSON.stringify(existingVendors)}

Return ONLY valid JSON matching this schema:
{
  "vendors_detected": [
    {
      "name": "string",
      "role": "string",
      "arrival_window_start": "string (e.g. 09:00 AM)",
      "arrival_window_end": "string (e.g. 09:30 AM)",
      "power_needed": boolean
    }
  ],
  "timeline_items": [
    {
      "title": "string",
      "start_time": "string (e.g. 09:30 AM)",
      "end_time": "string (e.g. 10:30 AM or empty string)",
      "vendor_name": "string (matching a vendor name or empty string)",
      "notes": "string"
    }
  ],
  "checklist_items": [
    {
      "label": "string",
      "vendor_name": "string (matching a vendor name or empty string)"
    }
  ],
  "conflicts": [
    {
      "severity": "high" | "medium" | "low",
      "message": "string"
    }
  ]
}

CRITICAL LOGISTICS CONFLICT CHECKS:
1. Flag overlapping vendor arrival windows at the loading dock/entrance.
2. Flag setup tasks scheduled BEFORE the venue opens or BEFORE rental tables/chairs arrive (e.g., florist/caterer/dessert setup before tables are delivered).
3. Flag missing power requirements for vendors that typically need electrical power (DJs, bands, photo booths, lighting, hot catering warmers, espresso carts) if power was not explicitly mentioned.
4. Keep vendor_name consistent across vendors_detected, timeline_items, and checklist_items.`;

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiApiKey
      )}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: systemPrompt },
                { text: `RAW EVENT NOTES:\n${rawNotes}` },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      return NextResponse.json(
        { error: `Gemini API error (${geminiResponse.status}): ${errText}` },
        { status: 502 }
      );
    }

    const geminiJson = await geminiResponse.json();
    const textContent: string | undefined =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!textContent) {
      return NextResponse.json(
        { error: "Gemini returned an empty response." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(textContent) as Partial<ParsedNotesResult>;

    const result: ParsedNotesResult = {
      vendors_detected: Array.isArray(parsed.vendors_detected)
        ? parsed.vendors_detected
        : [],
      timeline_items: Array.isArray(parsed.timeline_items)
        ? parsed.timeline_items
        : [],
      checklist_items: Array.isArray(parsed.checklist_items)
        ? parsed.checklist_items
        : [],
      conflicts: Array.isArray(parsed.conflicts) ? parsed.conflicts : [],
    };

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error while parsing notes.",
      },
      { status: 500 }
    );
  }
}
