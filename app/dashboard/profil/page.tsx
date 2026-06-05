import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfileClient from "./ProfileClient";

export default async function ProfilPage({
  searchParams,
}: {
  searchParams: { payment?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/connexion");

  const { data: profile } = await supabase
    .from("users")
    .select("nom_restaurant, stripe_customer_id, subscription_status, trial_ends_at, subscription_ends_at")
    .eq("id", user.id)
    .single();

  return (
    <div className="p-6 lg:p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-night">Mon profil</h1>
        <p className="text-night/45 text-sm mt-1">Gérez vos informations, votre sécurité et votre abonnement</p>
      </div>

      <ProfileClient
        userId={user.id}
        email={user.email ?? ""}
        nomRestaurant={profile?.nom_restaurant ?? ""}
        subscriptionStatus={profile?.subscription_status ?? "trial"}
        trialEndsAt={profile?.trial_ends_at ?? null}
        subscriptionEndsAt={profile?.subscription_ends_at ?? null}
        hasStripeCustomer={!!profile?.stripe_customer_id}
        paymentSuccessParam={searchParams.payment === "success"}
      />
    </div>
  );
}
