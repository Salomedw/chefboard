"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const ERREURS: Record<string, string> = {
  "User already registered": "Un compte existe déjà avec cet email.",
  "Password should be at least 6 characters":
    "Le mot de passe doit contenir au moins 6 caractères.",
  "Invalid email": "Adresse email invalide.",
};

function traduireErreur(msg: string): string {
  return ERREURS[msg] ?? "Une erreur est survenue. Réessayez.";
}

export default function InscriptionPage() {
  const router = useRouter();
  const [form, setForm] = useState({ nomRestaurant: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErreur(null);

    const supabase = createClient();

    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: { nom_restaurant: form.nomRestaurant },
      },
    });

    if (error) {
      setErreur(traduireErreur(error.message));
      setLoading(false);
      return;
    }

    // Insérer dans la table users publique
    if (data.user) {
      await supabase.from("users").upsert({
        id: data.user.id,
        email: form.email,
        nom_restaurant: form.nomRestaurant,
      });
    }

    if (data.session) {
      // Email confirmation désactivé → connexion directe
      router.push("/dashboard");
    } else {
      // Email confirmation activé → afficher message
      setConfirmation(true);
    }

    setLoading(false);
  }

  return (
    <div className="min-h-screen flex">
      {/* ─── COLONNE GAUCHE — Branding ─── */}
      <div className="hidden lg:flex lg:w-[46%] bg-gradient-hero flex-col justify-between p-12 relative overflow-hidden">
        {/* Glow */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full bg-gold/8 blur-3xl pointer-events-none" />

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 relative">
          <div className="w-9 h-9 rounded-xl bg-gold flex items-center justify-center shadow-lg">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <span className="text-white font-bold text-2xl tracking-tight">ChefBoard</span>
        </Link>

        {/* Message central */}
        <div className="relative">
          <h2 className="text-3xl font-bold text-white leading-snug mb-6">
            Arrêtez de perdre du temps<br />sur vos bons de livraison
          </h2>
          <ul className="space-y-4">
            {[
              { icon: "📸", text: "Scannez en 10 secondes, l'IA fait le reste" },
              { icon: "📊", text: "Visualisez vos dépenses par fournisseur en temps réel" },
              { icon: "📧", text: "Récap automatique chaque lundi matin" },
            ].map(({ icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <span className="text-xl shrink-0 mt-0.5">{icon}</span>
                <span className="text-white/70 leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <p className="text-white/25 text-sm relative">© 2024 ChefBoard · Fait en France 🇫🇷</p>
      </div>

      {/* ─── COLONNE DROITE — Formulaire ─── */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-white">
        <div className="w-full max-w-md">
          {/* Logo mobile */}
          <Link href="/" className="flex lg:hidden items-center gap-2 mb-10">
            <div className="w-8 h-8 rounded-lg bg-night flex items-center justify-center">
              <svg className="w-4 h-4 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <span className="text-night font-bold text-xl">ChefBoard</span>
          </Link>

          {confirmation ? (
            /* ─── ÉTAT CONFIRMATION EMAIL ─── */
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-gold/10 flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-night mb-3">Vérifiez vos emails</h2>
              <p className="text-night/60 mb-6">
                Un lien de confirmation a été envoyé à{" "}
                <span className="font-medium text-night">{form.email}</span>.
                Cliquez dessus pour activer votre compte.
              </p>
              <Link href="/connexion" className="text-gold font-medium hover:underline text-sm">
                Retour à la connexion →
              </Link>
            </div>
          ) : (
            /* ─── FORMULAIRE ─── */
            <>
              <div className="mb-8">
                <h1 className="text-2xl font-bold text-night mb-2">Créer votre compte</h1>
                <p className="text-night/50 text-sm">14 jours gratuits · Sans carte bancaire</p>
              </div>

              {erreur && (
                <div className="mb-6 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
                  <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  {erreur}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Nom du restaurant */}
                <div>
                  <label htmlFor="nomRestaurant" className="block text-sm font-medium text-night mb-1.5">
                    Nom du restaurant
                  </label>
                  <input
                    id="nomRestaurant"
                    name="nomRestaurant"
                    type="text"
                    autoComplete="organization"
                    required
                    placeholder="Le Bistrot du Marché"
                    value={form.nomRestaurant}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-night/15 bg-night/[0.02] text-night placeholder:text-night/30 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all text-sm"
                  />
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-night mb-1.5">
                    Adresse email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="chef@monrestaurant.fr"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-night/15 bg-night/[0.02] text-night placeholder:text-night/30 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all text-sm"
                  />
                </div>

                {/* Mot de passe */}
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-night mb-1.5">
                    Mot de passe
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    placeholder="Au moins 6 caractères"
                    value={form.password}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-night/15 bg-night/[0.02] text-night placeholder:text-night/30 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Création en cours…
                    </>
                  ) : (
                    "Créer mon compte gratuitement"
                  )}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-night/50">
                Déjà un compte ?{" "}
                <Link href="/connexion" className="text-gold font-medium hover:underline">
                  Se connecter
                </Link>
              </p>

              <p className="mt-8 text-center text-xs text-night/30 leading-relaxed">
                En créant un compte, vous acceptez nos{" "}
                <a href="#" className="underline hover:text-night/50">CGU</a>{" "}
                et notre{" "}
                <a href="#" className="underline hover:text-night/50">politique de confidentialité</a>.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
