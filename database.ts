export type PlanTier = "free" | "pro";
export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled"
  | "none";

export type TimelineStatus = "pending" | "in_progress" | "done";

export type FloorplanItemType =
  | "round_table"
  | "rect_table"
  | "dessert_table"
  | "backdrop_arch"
  | "buffet"
  | "dj_booth"
  | "gift_table"
  | "power_outlet"
  | "entry_door"
  | "custom_polygon"
  | "custom_freehand"
  | "custom_circle"
  | "custom_arc";

export interface FloorplanPoint {
  x: number;
  y: number;
}

export interface FloorplanCanvasConfig {
  width: number;
  height: number;
  grid_size: number;
  unit_label: string;
}

export interface FloorplanItem {
  id: string;
  type: FloorplanItemType;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // 0, 90, 180, 270
  vendor_id: string | null;
  notes: string;
  points?: FloorplanPoint[]; // Relative to (x, y) for custom_polygon / custom_freehand
  color?: string; // Optional custom accent color
  closed?: boolean; // Whether freehand/arc path is closed & filled
  arc_bulge?: number; // Curve depth ratio (-1.5 to 1.5) for custom_arc
}

export interface FloorplanJson {
  canvas: FloorplanCanvasConfig;
  items: FloorplanItem[];
}

export const DEFAULT_FLOORPLAN: FloorplanJson = {
  canvas: {
    width: 1200,
    height: 800,
    grid_size: 20,
    unit_label: "ft",
  },
  items: [],
};

export interface Profile {
  id: string;
  email: string;
  business_name: string;
  stripe_customer_id: string | null;
  plan_tier: PlanTier;
  subscription_status: SubscriptionStatus;
  updated_at: string;
}

export interface EventRecord {
  id: string;
  owner_id: string;
  title: string;
  event_date: string;
  venue_name: string;
  venue_address: string;
  host_phone: string;
  is_archived: boolean;
  floorplan_json: FloorplanJson;
  created_at: string;
}

export interface EventVendor {
  id: string;
  event_id: string;
  name: string;
  role: string;
  contact_phone: string;
  arrival_window_start: string;
  arrival_window_end: string;
  power_needed: boolean;
  checked_in: boolean;
  checked_in_at: string | null;
  share_token: string;
  created_at?: string;
}

export interface TimelineItem {
  id: string;
  event_id: string;
  vendor_id: string | null;
  title: string;
  start_time: string;
  end_time: string;
  status: TimelineStatus;
  notes: string;
  created_at?: string;
}

export interface ChecklistItem {
  id: string;
  event_id: string;
  vendor_id: string | null;
  label: string;
  is_completed: boolean;
  sort_order: number;
  created_at?: string;
}

export interface VendorMagicViewData {
  vendor: {
    id: string;
    name: string;
    role: string;
    contact_phone: string;
    arrival_window_start: string;
    arrival_window_end: string;
    power_needed: boolean;
    checked_in: boolean;
    checked_in_at: string | null;
    share_token: string;
  };
  event: {
    id: string;
    title: string;
    event_date: string;
    venue_name: string;
    venue_address: string;
    host_phone: string;
  };
  host_branding: {
    business_name: string | null;
  };
  checklist_items: Array<{
    id: string;
    label: string;
    is_completed: boolean;
    sort_order: number;
  }>;
  timeline_items: Array<{
    id: string;
    title: string;
    start_time: string;
    end_time: string;
    status: TimelineStatus;
    notes: string;
  }>;
}

export interface ParsedVendor {
  name: string;
  role: string;
  arrival_window_start: string;
  arrival_window_end: string;
  power_needed: boolean;
}

export interface ParsedTimelineItem {
  title: string;
  start_time: string;
  end_time: string;
  vendor_name: string;
  notes: string;
}

export interface ParsedChecklistItem {
  label: string;
  vendor_name: string;
}

export interface ParsedConflict {
  severity: "high" | "medium" | "low";
  message: string;
}

export interface ParsedNotesResult {
  vendors_detected: ParsedVendor[];
  timeline_items: ParsedTimelineItem[];
  checklist_items: ParsedChecklistItem[];
  conflicts: ParsedConflict[];
}
