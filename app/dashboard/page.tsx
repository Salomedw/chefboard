import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const MOIS_FR = [
  "Janvier","Février","Mars","Avril","Mai","Juin",
  "Juillet","Août","Septembre","Octobre","Novembre","Décembre",
];

function formatEuros(amount: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/connexion");

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  // Fetch profile
  const { data: profile } = await supabase
    .from("users")
    .select("nom_restaurant")
    .eq("id", user.id)
    .single();

  const nomRestaurant = profile?.nom_restaurant ?? "Mon restaurant";

  // Fetch factures du mois
  const { data: facturesMois = [] } = await supabase
    .from("factures")
    .select("id, fournisseur, date_livraison, total_ttc, created_at")
    .eq("user_id", user.id)
    .gte("created_at", startOfMonth)
    .order("created_at", { ascending: false });

  // Fetch factures récentes (toutes)
  const { data: recentFactures = [] } = await supabase
    .from("factures")
    .select("id, fournisseur, date_livraison, total_ttc")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const factures = facturesMois ?? [];
  const recentes = recentFactures ?? [];

  // Calculs stats
  const totalMois = factures.reduce((sum: number, f: { total_ttc: number }) => sum + (f.total_ttc || 0), 0);
  const nbFactures = factures.length;
  const fournisseursSet = new Set(factures.map((f: { fournisseur: string }) => f.fournisseur));
  const nbFournisseurs = fournisseursSet.size;
  const tempsEconomise = Math.max(recentes.length * 10, 0); // 10 min par facture

  // Dépenses par fournisseur (pour le bar chart)
  const parFournisseur = factures.reduce((acc: Record<string, number>, f: { fournisseur: string; total_ttc: number }) => {
    const key = f.fournisseur || "Inconnu";
    acc[key] = (acc[key] || 0) + (f.total_ttc || 0);
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.entries(parFournisseur)
    .sort(([, a], [, b]) => (b as number) - (a as number))
    .slice(0, 5);

  const maxVal = chartData[0]?.[1] || 1;

  const hasFactures = recentes.length > 0;

  const jourSemaine = now.toLocaleDateString("fr-FR", { weekday: "long" });
  const jolie_date = `${jourSemaine.charAt(0).toUpperCase() + jourSemaine.slice(1)} ${now.getDate()} ${MOIS_FR[now.getMonth()]} ${now.getFullYear()}`;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">

      {/* ─── HEADER ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-night/40 text-sm mb-1">{jolie_date}</p>
          <h1 className="text-2xl font-bold text-night">
            Bonjour, <span className="text-gold">{nomRestaurant}</span> 👋
          </h1>
        </div>
        <Link
          href="/dashboard/scan"
          className="btn-primary flex items-center gap-2 w-fit text-sm py-2.5 px-5"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Scanner une facture
        </Link>
      </div>

      {/* ─── STAT CARDS ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          {
            label: `Dépenses — ${MOIS_FR[now.getMonth()]}`,
            value: formatEuros(totalMois),
            sub: nbFactures === 0 ? "Aucune facture ce mois" : `sur ${nbFactures} facture${nbFactures > 1 ? "s" : ""}`,
            icon: (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ),
            accent: true,
          },
          {
            label: "Factures scannées",
            value: String(nbFactures),
            sub: "ce mois-ci",
            icon: (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            ),
          },
          {
            label: "Fournisseurs actifs",
            value: String(nbFournisseurs),
            sub: "ce mois-ci",
            icon: (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            ),
          },
          {
            label: "Temps économisé",
            value: tempsEconomise >= 60
              ? `${Math.round(tempsEconomise / 60)}h${tempsEconomise % 60 > 0 ? (tempsEconomise % 60) + "m" : ""}`
              : recentes.length === 0 ? "~2h/jour" : `${tempsEconomise} min`,
            sub: "en saisie manuelle",
            icon: (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ),
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`rounded-2xl p-5 border ${
              stat.accent
                ? "bg-night border-night text-white"
                : "bg-white border-night/10 text-night"
            }`}
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${
              stat.accent ? "bg-white/10 text-gold" : "bg-gold/10 text-gold"
            }`}>
              {stat.icon}
            </div>
            <div className={`text-2xl font-bold mb-0.5 ${stat.accent ? "text-white" : "text-night"}`}>
              {stat.value}
            </div>
            <div className={`text-xs ${stat.accent ? "text-white/50" : "text-night/45"}`}>
              {stat.label}
            </div>
            <div className={`text-xs mt-0.5 ${stat.accent ? "text-white/30" : "text-night/30"}`}>
              {stat.sub}
            </div>
          </div>
        ))}
      </div>

      {!hasFactures ? (
        /* ─── ONBOARDING — Aucune facture ─── */
        <div className="bg-white rounded-2xl border border-night/10 p-10 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gold/10 text-gold flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-night mb-2">Scannez votre première facture</h2>
          <p className="text-night/50 text-sm mb-6 max-w-sm mx-auto">
            Prenez une photo d&apos;un bon de livraison fournisseur. Notre IA extrait toutes les informations automatiquement en 10 secondes.
          </p>
          <Link href="/dashboard/scan" className="btn-primary inline-flex items-center gap-2 text-sm py-3 px-6">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Scanner ma première facture
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-5 gap-6">
          {/* ─── DÉPENSES PAR FOURNISSEUR ─── */}
          {chartData.length > 0 && (
            <div className="lg:col-span-2 bg-white rounded-2xl border border-night/10 p-6">
              <h2 className="font-bold text-night text-base mb-1">Par fournisseur</h2>
              <p className="text-night/40 text-xs mb-5">{MOIS_FR[now.getMonth()]} {now.getFullYear()}</p>
              <div className="space-y-3">
                {chartData.map(([fournisseur, total]) => (
                  <div key={fournisseur}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-night text-xs font-medium truncate max-w-[140px]">{fournisseur}</span>
                      <span className="text-night/60 text-xs ml-2 shrink-0">{formatEuros(total as number)}</span>
                    </div>
                    <div className="h-2 bg-night/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold rounded-full transition-all duration-500"
                        style={{ width: `${Math.round(((total as number) / (maxVal as number)) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── FACTURES RÉCENTES ─── */}
          <div className={`${chartData.length > 0 ? "lg:col-span-3" : "lg:col-span-5"} bg-white rounded-2xl border border-night/10 p-6`}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-bold text-night text-base mb-0.5">Factures récentes</h2>
                <p className="text-night/40 text-xs">Les 5 derniers bons de livraison</p>
              </div>
              <Link href="/dashboard/factures" className="text-gold text-xs font-medium hover:underline">
                Tout voir →
              </Link>
            </div>

            <div className="overflow-x-auto -mx-6 px-6">
              <table className="w-full text-sm min-w-[400px]">
                <thead>
                  <tr className="border-b border-night/8">
                    <th className="text-left text-xs font-medium text-night/40 pb-3">Fournisseur</th>
                    <th className="text-left text-xs font-medium text-night/40 pb-3">Date</th>
                    <th className="text-right text-xs font-medium text-night/40 pb-3">Total TTC</th>
                  </tr>
                </thead>
                <tbody>
                  {recentes.map((facture: { id: string; fournisseur: string; date_livraison: string; total_ttc: number }) => (
                    <tr key={facture.id} className="border-b border-night/5 last:border-0 hover:bg-night/[0.02] transition-colors">
                      <td className="py-3 font-medium text-night truncate max-w-[150px]">
                        {facture.fournisseur || "—"}
                      </td>
                      <td className="py-3 text-night/50">
                        {facture.date_livraison ? formatDate(facture.date_livraison) : "—"}
                      </td>
                      <td className="py-3 text-right font-semibold text-night">
                        {facture.total_ttc ? formatEuros(facture.total_ttc) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
