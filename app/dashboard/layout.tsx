import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "./Sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/connexion");

  const { data: profile } = await supabase
    .from("users")
    .select("nom_restaurant")
    .eq("id", user.id)
    .single();

  const nomRestaurant = profile?.nom_restaurant ?? "Mon restaurant";

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar nomRestaurant={nomRestaurant} email={user.email ?? ""} />
      <main className="flex-1 min-w-0 lg:ml-0 pt-14 lg:pt-0 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
