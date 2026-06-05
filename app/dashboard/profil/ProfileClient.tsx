"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface Props {
  userId: string;
  email: string;
  nomRestaurant: string;
  subscriptionStatus: string;
  trialEndsAt: string | null;
  subscriptionEndsAt: string | null;
  hasStripeCustomer: boolean;
  paymentSuccessParam: boolean;
}

function StatusBadge({ status, trialEndsAt }: { status: string; trialEndsAt: string | null }) {
  const now = new Date();
  const trialEnd = trialEndsAt ? new Date(trialEndsAt) : null;
  const trialExpired = trialEnd ? trialEnd < now : false;

  if (status === "active") {
    return (
      <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Actif
      </span>
    );
  }
  if (status === "past_due") {
    return (
      <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-700 border border-red-200 text-xs font-semibold px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
        Paiement échoué
      </span>
    );
  }
  if (status === "canceled") {
    return (
      <span className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-600 border border-gray-200 text-xs font-semibold px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
        Annulé
      </span>
    );
  }
  // trial
  if (trialExpired) {
    return (
      <span className="inline-flex items-center gap-1.5 bg-orange-50 text-orange-700 border border-orange-200 text-xs font-semibold px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
        Essai expiré
      </span>
    );
  }
  const daysLeft = trialEnd ? Math.max(0, Math.ceil((trialEnd.getTime() - now.getTime()) / 86400000)) : 14;
  return (
    <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold px-2.5 py-1 rounded-full">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
      Essai gratuit · {daysLeft}j restant{daysLeft !== 1 ? "s" : ""}
    </span>
  );
}

export default function ProfileClient({
  userId,
  email,
  nomRestaurant: initialNom,
  subscriptionStatus,
  trialEndsAt,
  subscriptionEndsAt,
  hasStripeCustomer,
  paymentSuccessParam,
}: Props) {
  const router = useRouter();
  const supabase = createClient();

  // ── Info restaurateur ──────────────────────────────────────
  const [nom, setNom] = useState(initialNom);
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [successInfo, setSuccessInfo] = useState(false);
  const [erreurInfo, setErreurInfo] = useState<string | null>(null);

  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setLoadingInfo(true);
    setSuccessInfo(false);
    setErreurInfo(null);

    const { error } = await supabase
      .from("users")
      .update({ nom_restaurant: nom })
      .eq("id", userId);

    if (error) {
      setErreurInfo("Impossible de mettre à jour. Réessayez.");
    } else {
      setSuccessInfo(true);
      router.refresh();
    }
    setLoadingInfo(false);
  }

  // ── Mot de passe ───────────────────────────────────────────
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [loadingPwd, setLoadingPwd] = useState(false);
  const [successPwd, setSuccessPwd] = useState(false);
  const [erreurPwd, setErreurPwd] = useState<string | null>(null);

  async function handleChangePwd(e: React.FormEvent) {
    e.preventDefault();
    if (newPwd !== confirmPwd) {
      setErreurPwd("Les mots de passe ne correspondent pas.");
      return;
    }
    if (newPwd.length < 6) {
      setErreurPwd("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    setLoadingPwd(true);
    setErreurPwd(null);
    setSuccessPwd(false);

    const { error } = await supabase.auth.updateUser({ password: newPwd });

    if (error) {
      setErreurPwd("Impossible de modifier le mot de passe. Réessayez.");
    } else {
      setSuccessPwd(true);
      setNewPwd("");
      setConfirmPwd("");
    }
    setLoadingPwd(false);
  }

  // ── Stripe ─────────────────────────────────────────────────
  const [loadingStripe, setLoadingStripe] = useState(false);

  async function handleSubscribe() {
    setLoadingStripe(true);
    const res = await fetch("/api/stripe/checkout", { method: "POST" });
    const json = await res.json();
    if (json.url) window.location.href = json.url;
    else setLoadingStripe(false);
  }

  async function handleManage() {
    setLoadingStripe(true);
    const res = await fetch("/api/stripe/portal", { method: "POST" });
    const json = await res.json();
    if (json.url) window.location.href = json.url;
    else setLoadingStripe(false);
  }

  // ── Suppression compte ─────────────────────────────────────
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  async function handleDeleteAccount() {
    setLoadingDelete(true);
    const res = await fetch("/api/account/delete", { method: "DELETE" });
    if (res.ok) {
      await supabase.auth.signOut();
      router.push("/");
    } else {
      setLoadingDelete(false);
    }
  }

  // ── Render helpers ─────────────────────────────────────────
  const isActive = subscriptionStatus === "active";
  const isPastDue = subscriptionStatus === "past_due";
  const isCanceled = subscriptionStatus === "canceled";
  const isTrial = !isActive && !isPastDue && !isCanceled;
  const trialEnd = trialEndsAt ? new Date(trialEndsAt) : null;
  const trialExpired = trialEnd ? trialEnd < new Date() : false;
  const renewalDate = subscriptionEndsAt
    ? new Date(subscriptionEndsAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <div className="space-y-6">

      {/* ── Bandeau succès paiement ── */}
      {paymentSuccessParam && (
        <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-4">
          <svg className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          <div>
            <p className="text-emerald-700 font-semibold text-sm">Abonnement activé avec succès !</p>
            <p className="text-emerald-600 text-xs mt-0.5">Bienvenue dans la Formule Pro. Toutes les fonctionnalités sont maintenant disponibles.</p>
          </div>
        </div>
      )}

      {/* ── Section 1 : Informations ── */}
      <div className="bg-white rounded-2xl border border-night/10 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-gold/10 text-gold flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <div>
            <h2 className="font-bold text-night">Informations du restaurant</h2>
            <p className="text-night/40 text-xs mt-0.5">Nom affiché dans votre dashboard et vos emails</p>
          </div>
        </div>

        <form onSubmit={handleSaveInfo} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-night mb-1.5">Nom du restaurant</label>
            <input
              type="text"
              value={nom}
              onChange={(e) => { setNom(e.target.value); setSuccessInfo(false); }}
              required
              className="w-full px-4 py-3 rounded-xl border border-night/15 text-night focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-night mb-1.5">Adresse email</label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full px-4 py-3 rounded-xl border border-night/10 text-night/40 bg-night/[0.02] text-sm cursor-not-allowed"
            />
            <p className="text-night/30 text-xs mt-1.5">L&apos;email ne peut pas être modifié depuis cette page.</p>
          </div>

          {erreurInfo && (
            <p className="text-red-600 text-sm flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              {erreurInfo}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loadingInfo}
              className="btn-primary text-sm py-2.5 px-5 disabled:opacity-60"
            >
              {loadingInfo ? "Enregistrement…" : "Enregistrer"}
            </button>
            {successInfo && (
              <span className="flex items-center gap-1.5 text-emerald-600 text-sm font-medium">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Modifications sauvegardées
              </span>
            )}
          </div>
        </form>
      </div>

      {/* ── Section 2 : Mot de passe ── */}
      <div className="bg-white rounded-2xl border border-night/10 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-gold/10 text-gold flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div>
            <h2 className="font-bold text-night">Sécurité</h2>
            <p className="text-night/40 text-xs mt-0.5">Modifiez votre mot de passe</p>
          </div>
        </div>

        <form onSubmit={handleChangePwd} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-night mb-1.5">Nouveau mot de passe</label>
            <input
              type="password"
              value={newPwd}
              onChange={(e) => { setNewPwd(e.target.value); setErreurPwd(null); setSuccessPwd(false); }}
              minLength={6}
              placeholder="Au moins 6 caractères"
              className="w-full px-4 py-3 rounded-xl border border-night/15 text-night focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-night mb-1.5">Confirmer le mot de passe</label>
            <input
              type="password"
              value={confirmPwd}
              onChange={(e) => { setConfirmPwd(e.target.value); setErreurPwd(null); setSuccessPwd(false); }}
              placeholder="Répétez le mot de passe"
              className="w-full px-4 py-3 rounded-xl border border-night/15 text-night focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all text-sm"
            />
          </div>

          {erreurPwd && <p className="text-red-600 text-sm">{erreurPwd}</p>}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loadingPwd || !newPwd}
              className="btn-primary text-sm py-2.5 px-5 disabled:opacity-60"
            >
              {loadingPwd ? "Modification…" : "Modifier le mot de passe"}
            </button>
            {successPwd && (
              <span className="flex items-center gap-1.5 text-emerald-600 text-sm font-medium">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Mot de passe mis à jour
              </span>
            )}
          </div>
        </form>
      </div>

      {/* ── Section 3 : Abonnement ── */}
      <div className="bg-white rounded-2xl border border-night/10 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-gold/10 text-gold flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <div>
            <h2 className="font-bold text-night">Mon abonnement</h2>
            <p className="text-night/40 text-xs mt-0.5">Formule Pro · 29€ / mois</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-night/[0.025] rounded-xl border border-night/8">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-semibold text-night text-sm">
                {isActive ? "Formule Pro" : isTrial ? "Essai gratuit" : isCanceled ? "Abonnement annulé" : "Formule Pro"}
              </span>
              <StatusBadge status={subscriptionStatus} trialEndsAt={trialEndsAt} />
            </div>
            <p className="text-night/45 text-xs">
              {isActive && renewalDate && `Prochain renouvellement le ${renewalDate}`}
              {isPastDue && "Mettez à jour votre moyen de paiement pour continuer."}
              {isCanceled && "Votre abonnement est terminé. Réactivez-le pour retrouver l'accès."}
              {isTrial && !trialExpired && trialEnd && `Votre essai gratuit se termine le ${trialEnd.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.`}
              {isTrial && trialExpired && "Votre essai a expiré. Abonnez-vous pour continuer à utiliser ChefBoard."}
            </p>
          </div>

          <div className="shrink-0">
            {(isTrial || isCanceled) && (
              <button
                onClick={handleSubscribe}
                disabled={loadingStripe}
                className="btn-primary text-sm py-2.5 px-5 disabled:opacity-60 flex items-center gap-2"
              >
                {loadingStripe ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Redirection…
                  </>
                ) : isCanceled ? "Réactiver l'abonnement" : "S'abonner — 29€/mois"}
              </button>
            )}
            {(isActive || isPastDue) && hasStripeCustomer && (
              <button
                onClick={handleManage}
                disabled={loadingStripe}
                className="flex items-center gap-2 text-sm font-semibold text-night border-2 border-night/15 hover:border-gold hover:text-gold px-5 py-2.5 rounded-xl transition-all disabled:opacity-60"
              >
                {loadingStripe ? "Redirection…" : isPastDue ? "Mettre à jour le paiement" : "Gérer mon abonnement →"}
              </button>
            )}
          </div>
        </div>

        {isTrial && !trialExpired && (
          <div className="mt-4 flex items-start gap-2.5 text-xs text-night/40">
            <svg className="w-4 h-4 shrink-0 mt-0.5 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            L&apos;essai donne accès à toutes les fonctionnalités. Aucune carte bancaire requise.
          </div>
        )}
      </div>

      {/* ── Section 4 : Zone de danger ── */}
      <div className="bg-white rounded-2xl border border-red-200 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-red-50 text-red-500 flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <h2 className="font-bold text-night">Zone de danger</h2>
            <p className="text-night/40 text-xs mt-0.5">Action irréversible</p>
          </div>
        </div>

        {!showDeleteConfirm ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-night/60 text-sm">
              Supprime définitivement votre compte et toutes vos données (factures, lignes, images).
            </p>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="shrink-0 text-sm font-semibold text-red-500 border-2 border-red-200 hover:bg-red-50 px-5 py-2.5 rounded-xl transition-all"
            >
              Supprimer mon compte
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-night/70">
              Tapez <strong className="text-night">SUPPRIMER</strong> pour confirmer la suppression définitive.
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="SUPPRIMER"
              className="w-full px-4 py-3 rounded-xl border border-red-200 text-night focus:outline-none focus:ring-2 focus:ring-red-300 text-sm"
            />
            <div className="flex gap-3">
              <button
                onClick={handleDeleteAccount}
                disabled={confirmText !== "SUPPRIMER" || loadingDelete}
                className="text-sm font-semibold bg-red-500 text-white px-5 py-2.5 rounded-xl hover:bg-red-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {loadingDelete ? "Suppression…" : "Confirmer la suppression"}
              </button>
              <button
                onClick={() => { setShowDeleteConfirm(false); setConfirmText(""); }}
                className="text-sm font-medium text-night/50 hover:text-night px-5 py-2.5 rounded-xl border border-night/10 hover:border-night/25 transition-all"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
