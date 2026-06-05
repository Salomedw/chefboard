import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

interface Facture {
  id: string;
  fournisseur: string;
  date_livraison: string | null;
  total_ttc: number;
  image_url: string | null;
  created_at: string;
  lignes_count: number;
}

function formatEuros(amount: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function initiales(nom: string): string {
  return nom
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

// Couleurs déterministes par fournisseur
const COULEURS = [
  "bg-blue-100 text-blue-700",
  "bg-purple-100 text-purple-700",
  "bg-emerald-100 text-emerald-700",
  "bg-orange-100 text-orange-700",
  "bg-pink-100 text-pink-700",
  "bg-teal-100 text-teal-700",
];
function couleurFournisseur(nom: string): string {
  let hash = 0;
  for (let i = 0; i < nom.length; i++) hash = nom.charCodeAt(i) + ((hash << 5) - hash);
  return COULEURS[Math.abs(hash) % COULEURS.length];
}

export default async function FacturesPage({
  searchParams,
}: {
  searchParams: { fournisseur?: string; mois?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  // ─── Fetch toutes les factures avec le nombre de lignes ───────
  let query = supabase
    .from("factures")
    .select(`
      id,
      fournisseur,
      date_livraison,
      total_ttc,
      image_url,
      created_at,
      lignes_facture(count)
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  // Filtre fournisseur
  if (searchParams.fournisseur) {
    query = query.ilike("fournisseur", `%${searchParams.fournisseur}%`);
  }

  // Filtre mois (format YYYY-MM)
  if (searchParams.mois) {
    const [annee, mois] = searchParams.mois.split("-");
    const debut = new Date(Number(annee), Number(mois) - 1, 1).toISOString();
    const fin = new Date(Number(annee), Number(mois), 0, 23, 59, 59).toISOString();
    query = query.gte("created_at", debut).lte("created_at", fin);
  }

  const { data: rows } = await query;

  const factures: Facture[] = (rows ?? []).map((r) => ({
    ...r,
    lignes_count: Array.isArray(r.lignes_facture)
      ? (r.lignes_facture[0] as { count: number })?.count ?? 0
      : 0,
  }));

  // ─── Stats rapides ────────────────────────────────────────────
  const totalGlobal = factures.reduce((s, f) => s + (f.total_ttc || 0), 0);
  const fournisseursUniques = Array.from(new Set(factures.map((f) => f.fournisseur).filter(Boolean)));

  // Mois disponibles pour le filtre
  const { data: allDates } = await supabase
    .from("factures")
    .select("created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const moisDisponibles = Array.from(
    new Set(
      (allDates ?? []).map((r) =>
        new Date(r.created_at).toISOString().slice(0, 7)
      )
    )
  ).slice(0, 12);

  const MOIS_FR = [
    "Jan","Fév","Mar","Avr","Mai","Jun",
    "Jul","Aoû","Sep","Oct","Nov","Déc",
  ];
  function labelMois(ym: string): string {
    const [y, m] = ym.split("-");
    return `${MOIS_FR[Number(m) - 1]} ${y}`;
  }

  const filtreFournisseur = searchParams.fournisseur ?? "";
  const filtreMois = searchParams.mois ?? "";

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      {/* ─── HEADER ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-night">Mes factures</h1>
          <p className="text-night/45 text-sm mt-1">
            {factures.length} bon{factures.length !== 1 ? "s" : ""} de livraison
            {filtreFournisseur || filtreMois ? " (filtrés)" : ""}
          </p>
        </div>
        <Link
          href="/dashboard/scan"
          className="btn-primary flex items-center gap-2 w-fit text-sm py-2.5 px-5"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Scanner une facture
        </Link>
      </div>

      {/* ─── STATS RAPIDES ─── */}
      {factures.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-night rounded-2xl p-4">
            <div className="text-gold font-bold text-xl mb-0.5">{formatEuros(totalGlobal)}</div>
            <div className="text-white/40 text-xs">
              Total {filtreMois ? labelMois(filtreMois) : "affiché"}
            </div>
          </div>
          <div className="bg-white border border-night/10 rounded-2xl p-4">
            <div className="text-night font-bold text-xl mb-0.5">{factures.length}</div>
            <div className="text-night/40 text-xs">Bons de livraison</div>
          </div>
          <div className="bg-white border border-night/10 rounded-2xl p-4 hidden sm:block">
            <div className="text-night font-bold text-xl mb-0.5">{fournisseursUniques.length}</div>
            <div className="text-night/40 text-xs">Fournisseurs</div>
          </div>
        </div>
      )}

      {/* ─── FILTRES ─── */}
      <form method="GET" className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Recherche fournisseur */}
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-night/35" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            name="fournisseur"
            type="text"
            placeholder="Rechercher un fournisseur…"
            defaultValue={filtreFournisseur}
            className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-night/15 bg-white text-night placeholder:text-night/35 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all"
          />
        </div>

        {/* Filtre mois */}
        {moisDisponibles.length > 0 && (
          <select
            name="mois"
            defaultValue={filtreMois}
            className="px-4 py-2.5 text-sm rounded-xl border border-night/15 bg-white text-night focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all"
          >
            <option value="">Tous les mois</option>
            {moisDisponibles.map((m) => (
              <option key={m} value={m}>{labelMois(m)}</option>
            ))}
          </select>
        )}

        <button
          type="submit"
          className="px-5 py-2.5 text-sm font-medium rounded-xl bg-night/[0.06] text-night/70 hover:bg-night/[0.1] transition-colors"
        >
          Filtrer
        </button>

        {(filtreFournisseur || filtreMois) && (
          <Link
            href="/dashboard/factures"
            className="px-5 py-2.5 text-sm font-medium rounded-xl border border-night/15 text-night/50 hover:text-night hover:border-night/30 transition-colors"
          >
            Effacer
          </Link>
        )}
      </form>

      {/* ─── LISTE ─── */}
      {factures.length === 0 ? (
        <div className="bg-white rounded-2xl border border-night/10 p-14 text-center">
          <div className="w-14 h-14 rounded-2xl bg-night/[0.04] text-night/25 flex items-center justify-center mx-auto mb-5">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          {filtreFournisseur || filtreMois ? (
            <>
              <p className="font-semibold text-night mb-1">Aucun résultat</p>
              <p className="text-night/40 text-sm mb-5">Aucune facture ne correspond à vos filtres.</p>
              <Link href="/dashboard/factures" className="text-gold text-sm font-medium hover:underline">
                Voir toutes les factures
              </Link>
            </>
          ) : (
            <>
              <p className="font-semibold text-night mb-1">Aucune facture pour l&apos;instant</p>
              <p className="text-night/40 text-sm mb-6">
                Scannez votre premier bon de livraison pour commencer.
              </p>
              <Link href="/dashboard/scan" className="btn-primary inline-flex items-center gap-2 text-sm py-3 px-6">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Scanner ma première facture
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Desktop : table */}
          <div className="hidden sm:block bg-white rounded-2xl border border-night/10 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-night/8 bg-night/[0.02]">
                <tr>
                  <th className="text-left text-xs font-medium text-night/40 px-6 py-3.5 uppercase tracking-wide">Fournisseur</th>
                  <th className="text-left text-xs font-medium text-night/40 px-4 py-3.5 uppercase tracking-wide">Date</th>
                  <th className="text-center text-xs font-medium text-night/40 px-4 py-3.5 uppercase tracking-wide">Produits</th>
                  <th className="text-right text-xs font-medium text-night/40 px-6 py-3.5 uppercase tracking-wide">Total TTC</th>
                </tr>
              </thead>
              <tbody>
                {factures.map((facture) => (
                  <tr
                    key={facture.id}
                    className="border-b border-night/5 last:border-0 hover:bg-night/[0.015] transition-colors group"
                  >
                    {/* Fournisseur */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${couleurFournisseur(facture.fournisseur || "?")}`}
                        >
                          {initiales(facture.fournisseur || "?")}
                        </div>
                        <div>
                          <div className="font-medium text-night">
                            {facture.fournisseur || <span className="text-night/30 italic">Non renseigné</span>}
                          </div>
                          <div className="text-night/35 text-xs mt-0.5">
                            Scanné le {formatDate(facture.created_at)}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Date livraison */}
                    <td className="px-4 py-4 text-night/60">
                      {formatDate(facture.date_livraison)}
                    </td>

                    {/* Nb produits */}
                    <td className="px-4 py-4 text-center">
                      <span className="inline-block bg-night/5 text-night/50 text-xs font-medium px-2.5 py-1 rounded-full">
                        {facture.lignes_count} ligne{facture.lignes_count !== 1 ? "s" : ""}
                      </span>
                    </td>

                    {/* Total */}
                    <td className="px-6 py-4 text-right font-bold text-night text-base">
                      {facture.total_ttc ? formatEuros(facture.total_ttc) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>

              {/* Pied de tableau : total global */}
              <tfoot className="border-t-2 border-night/10 bg-night/[0.02]">
                <tr>
                  <td colSpan={3} className="px-6 py-4 text-sm font-semibold text-night/60">
                    Total ({factures.length} facture{factures.length !== 1 ? "s" : ""})
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-night text-base">
                    {formatEuros(totalGlobal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Mobile : cards */}
          <div className="sm:hidden space-y-3">
            {factures.map((facture) => (
              <div
                key={facture.id}
                className="bg-white rounded-2xl border border-night/10 p-4"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${couleurFournisseur(facture.fournisseur || "?")}`}
                    >
                      {initiales(facture.fournisseur || "?")}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-night text-sm truncate">
                        {facture.fournisseur || "Non renseigné"}
                      </div>
                      <div className="text-night/40 text-xs mt-0.5">{formatDate(facture.date_livraison)}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-night">{facture.total_ttc ? formatEuros(facture.total_ttc) : "—"}</div>
                    <div className="text-night/35 text-xs mt-0.5">
                      {facture.lignes_count} ligne{facture.lignes_count !== 1 ? "s" : ""}
                    </div>
                  </div>
                </div>
                <div className="text-night/30 text-xs border-t border-night/8 pt-2.5 mt-2.5">
                  Scanné le {formatDate(facture.created_at)}
                </div>
              </div>
            ))}

            {/* Total mobile */}
            <div className="bg-night rounded-2xl p-4 flex justify-between items-center">
              <span className="text-white/60 text-sm font-medium">Total</span>
              <span className="text-gold font-bold text-lg">{formatEuros(totalGlobal)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
