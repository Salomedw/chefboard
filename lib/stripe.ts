import Stripe from "stripe";
import type { Stripe as StripeType } from "stripe";

let _stripe: StripeType | null = null;

// Initialisation paresseuse — évite l'erreur au build sans STRIPE_SECRET_KEY
export function getStripe(): StripeType {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      apiVersion: "2026-05-27.dahlia" as any,
      typescript: true,
    });
  }
  return _stripe;
}

export function stripeStatusToDb(status: StripeType.Subscription.Status): string {
  const map: Record<string, string> = {
    trialing: "trial",
    active: "active",
    past_due: "past_due",
    canceled: "canceled",
    unpaid: "past_due",
    incomplete: "trial",
    incomplete_expired: "canceled",
    paused: "canceled",
  };
  return map[status] ?? "trial";
}
