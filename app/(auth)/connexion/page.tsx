"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const ERREURS: Record<string, string> = {
  "Invalid login credentials": "Email ou mot de passe incorrect.",
  "Email not confirmed": "Confirmez d'abord votre email avant de vous connecter.",
  "Too many requests": "Trop de tentatives. Attendez quelques minutes.",
};

function traduireErreur(msg: string): string {
  return ERREURS[msg] ?? "Une erreur est survenue. Réessayez.";
}

export default function ConnexionPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErreur(null);

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    });

    if (error) {
      setErreur(traduireErreur(error.message));
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex">
      {/* ─── COLONNE GAUCHE — Branding ─── */}
      <div className="hidden lg:flex lg:w-[46%] bg-gradient-hero flex-col justify-between p-12 relative overflow-hidden">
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

        {/* Quote restaurateur */}
        <div className="relative">
          <blockquote className="border-l-2 border-gold pl-6 mb-8">
            <p className="text-white/80 text-lg leading-relaxed italic mb-4">
              &ldquo;Avant ChefBoard, je passais mes dimanches soir à rentrer des chiffres dans Excel.
              Maintenant je prends une photo et c&apos;est fait.&rdquo;
            </p>
            <footer className="text-white/40 text-sm not-italic">
              — Thomas, Restaurant La Table Ronde, Lyon
            </footer>
          </blockquote>

          {/* Stats rapides */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { value: "2h/jour", label: "récupérées" },
              { value: "10 sec", label: "par scan" },
            ].map(({ value, label }) => (
              <div key={label} className="bg-white/5 rounded-2xl p-4 border border-white/10">
                <div className="text-2xl font-bold text-gold">{value}</div>
                <div className="text-white/40 text-sm mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </div>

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

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-night mb-2">Bon retour parmi nous</h1>
            <p className="text-night/50 text-sm">Connectez-vous à votre espace ChefBoard</p>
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
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-sm font-medium text-night">
                  Mot de passe
                </label>
                <a href="#" className="text-xs text-gold hover:underline">
                  Mot de passe oublié ?
                </a>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="••••••••"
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
                  Connexion en cours…
                </>
              ) : (
                "Se connecter"
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-night/50">
            Pas encore de compte ?{" "}
            <Link href="/inscription" className="text-gold font-medium hover:underline">
              14 jours gratuits →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
