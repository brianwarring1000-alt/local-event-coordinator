import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripeClient } from "@/lib/stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { PlanTier, SubscriptionStatus } from "@/types/database";

function mapStripeStatus(status: string): SubscriptionStatus {
  switch (status) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
    case "unpaid":
    case "incomplete":
      return "past_due";
    case "canceled":
    case "incomplete_expired":
      return "canceled";
    default:
      return "none";
  }
}

function tierForStatus(status: SubscriptionStatus): PlanTier {
  return status === "active" || status === "trialing" ? "pro" : "free";
}

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "STRIPE_WEBHOOK_SECRET is not configured." },
      { status: 500 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 }
    );
  }

  const rawBody = await request.text();
  const stripe = getStripeClient();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      rawBody,
      signature,
      webhookSecret
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: `Webhook signature verification failed: ${
          err instanceof Error ? err.message : "unknown error"
        }`,
      },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const customerId =
        typeof session.customer === "string"
          ? session.customer
          : session.customer?.id || null;
      const userId = session.client_reference_id || null;

      let subStatus: SubscriptionStatus = "active";
      if (typeof session.subscription === "string") {
        const sub = await stripe.subscriptions.retrieve(session.subscription);
        subStatus = mapStripeStatus(sub.status);
      }

      const updatePayload = {
        stripe_customer_id: customerId,
        plan_tier: tierForStatus(subStatus),
        subscription_status: subStatus,
        updated_at: new Date().toISOString(),
      };

      if (userId) {
        await supabaseAdmin
          .from("profiles")
          .update(updatePayload)
          .eq("id", userId);
      } else if (customerId) {
        await supabaseAdmin
          .from("profiles")
          .update(updatePayload)
          .eq("stripe_customer_id", customerId);
      }
    } else if (event.type === "customer.subscription.updated") {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer?.id;
      const userId = subscription.metadata?.supabase_user_id || null;
      const mappedStatus = mapStripeStatus(subscription.status);

      const updatePayload = {
        stripe_customer_id: customerId,
        plan_tier: tierForStatus(mappedStatus),
        subscription_status: mappedStatus,
        updated_at: new Date().toISOString(),
      };

      if (userId) {
        await supabaseAdmin
          .from("profiles")
          .update(updatePayload)
          .eq("id", userId);
      } else if (customerId) {
        await supabaseAdmin
          .from("profiles")
          .update(updatePayload)
          .eq("stripe_customer_id", customerId);
      }
    } else if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer?.id;
      const userId = subscription.metadata?.supabase_user_id || null;

      const updatePayload = {
        plan_tier: "free" as PlanTier,
        subscription_status: "canceled" as SubscriptionStatus,
        updated_at: new Date().toISOString(),
      };

      if (userId) {
        await supabaseAdmin
          .from("profiles")
          .update(updatePayload)
          .eq("id", userId);
      } else if (customerId) {
        await supabaseAdmin
          .from("profiles")
          .update(updatePayload)
          .eq("stripe_customer_id", customerId);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Webhook processing failed.",
      },
      { status: 500 }
    );
  }
}
