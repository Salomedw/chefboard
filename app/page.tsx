import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-white font-sans">
      {/* ─── NAVIGATION ─── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-night/95 backdrop-blur-sm border-b border-white/10">
        <div className="section-container">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gold flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <span className="text-white font-bold text-xl tracking-tight">ChefBoard</span>
            </div>

            {/* Nav links — masqués sur mobile */}
            <div className="hidden md:flex items-center gap-8">
              <a href="#fonctionnalites" className="text-white/70 hover:text-white text-sm transition-colors">Fonctionnalités</a>
              <a href="#comment-ca-marche" className="text-white/70 hover:text-white text-sm transition-colors">Comment ça marche</a>
              <a href="#tarifs" className="text-white/70 hover:text-white text-sm transition-colors">Tarifs</a>
            </div>

            {/* CTAs */}
            <div className="flex items-center gap-3">
              <Link href="/connexion" className="hidden md:block text-white/80 hover:text-white text-sm font-medium transition-colors">
                Connexion
              </Link>
              <Link href="/inscription" className="btn-primary text-sm py-2 px-4">
                Démo gratuite
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* ─── HERO ─── */}
      <section className="bg-gradient-hero pt-32 pb-24 px-4 text-center relative overflow-hidden">
        {/* Glow décoratif */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gold/5 blur-3xl pointer-events-none" />

        <div className="section-container relative">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-gold/10 border border-gold/30 text-gold text-sm font-medium px-4 py-1.5 rounded-full mb-8">
            <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
            Nouveau · Extraction IA en 10 secondes
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white text-balance leading-tight mb-6">
            Arrêtez de perdre{" "}
            <span className="text-gold">2h par jour</span>
            <br className="hidden sm:block" />
            {" "}sur vos factures fournisseurs
          </h1>

          {/* Sous-titre */}
          <p className="text-lg sm:text-xl text-white/70 max-w-2xl mx-auto leading-relaxed mb-10 text-balance">
            ChefBoard scanne vos bons de livraison en une photo et vous donne une vision claire
            de toutes vos dépenses en temps réel.{" "}
            <span className="text-white/90 font-medium">Sans saisie manuelle.</span>
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/inscription" className="btn-primary text-base py-3.5 px-8 w-full sm:w-auto">
              Demander une démo gratuite
            </Link>
            <a href="#comment-ca-marche" className="flex items-center gap-2 text-white/70 hover:text-white font-medium transition-colors text-base">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Voir comment ça marche
            </a>
          </div>

          {/* Social proof */}
          <p className="mt-10 text-white/40 text-sm">
            Déjà utilisé par des restaurateurs indépendants partout en France · Sans carte bancaire requise
          </p>
        </div>
      </section>

      {/* ─── BANDE STATS ─── */}
      <section className="bg-night border-y border-white/10 py-10">
        <div className="section-container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: "12–15h", label: "économisées par semaine" },
              { value: "10 sec", label: "pour scanner une facture" },
              { value: "100%", label: "précision de l'extraction IA" },
              { value: "0€", label: "pour démarrer" },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-3xl font-bold text-gold mb-1">{stat.value}</div>
                <div className="text-white/50 text-sm">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PROBLÈME ─── */}
      <section className="py-24 bg-white">
        <div className="section-container">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <span className="text-gold font-semibold text-sm uppercase tracking-widest">Le problème</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-night leading-tight">
              Vous gérez un restaurant,<br />pas un cabinet comptable
            </h2>
            <p className="mt-4 text-night/60 text-lg">
              Pourtant, chaque semaine vous perdez des heures précieuses sur des tâches administratives sans valeur ajoutée.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: (
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
                title: "Des heures perdues chaque semaine",
                body: "Ressaisir manuellement chaque bon de livraison dans Excel prend en moyenne 2h par jour — du temps volé à votre cuisine.",
              },
              {
                icon: (
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
                title: "Erreurs et oublis fréquents",
                body: "La saisie manuelle génère des erreurs. Des factures oubliées. Des écarts que vous découvrez trop tard, en fin de mois.",
              },
              {
                icon: (
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                ),
                title: "Aucune visibilité sur vos coûts",
                body: "Impossible de piloter vos marges si vous ne savez pas en temps réel combien vous dépensez chez chaque fournisseur.",
              },
            ].map((card) => (
              <div key={card.title} className="bg-night/[0.03] border border-night/10 rounded-2xl p-6 hover:border-gold/30 hover:shadow-lg transition-all duration-300">
                <div className="w-12 h-12 rounded-xl bg-gold/10 text-gold flex items-center justify-center mb-4">
                  {card.icon}
                </div>
                <h3 className="font-bold text-night text-lg mb-2">{card.title}</h3>
                <p className="text-night/60 leading-relaxed text-sm">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── COMMENT ÇA MARCHE ─── */}
      <section id="comment-ca-marche" className="py-24 bg-night/[0.02]">
        <div className="section-container">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <span className="text-gold font-semibold text-sm uppercase tracking-widest">La solution</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-night leading-tight">
              3 étapes, zéro prise de tête
            </h2>
            <p className="mt-4 text-night/60 text-lg">
              ChefBoard s&apos;intègre dans votre quotidien sans changer vos habitudes.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: "Prenez une photo",
                body: "Depuis votre smartphone, photographiez le bon de livraison dès que le livreur repart. En cuisine, en salle, n'importe où.",
                icon: (
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                ),
              },
              {
                title: "L'IA extrait tout",
                body: "Notre IA analyse l'image et extrait automatiquement le fournisseur, la date, chaque produit, les quantités et les prix. En 10 secondes.",
                icon: (
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                ),
              },
              {
                title: "Pilotez vos dépenses",
                body: "Accédez à un dashboard clair avec vos dépenses par fournisseur, semaine après semaine. Et recevez un récap chaque lundi matin.",
                icon: (
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                ),
              },
            ].map((item, i) => (
              <div key={item.title} className="relative flex flex-col items-center text-center">
                <div className="relative mb-6">
                  <div className="w-20 h-20 rounded-2xl bg-night flex items-center justify-center text-gold shadow-lg shadow-night/20">
                    {item.icon}
                  </div>
                  <span className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-gold text-white text-xs font-bold flex items-center justify-center shadow">
                    {i + 1}
                  </span>
                </div>
                <h3 className="font-bold text-night text-xl mb-3">{item.title}</h3>
                <p className="text-night/60 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FONCTIONNALITÉS ─── */}
      <section id="fonctionnalites" className="py-24 bg-white">
        <div className="section-container">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <span className="text-gold font-semibold text-sm uppercase tracking-widest">Fonctionnalités</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-night leading-tight">
              Tout ce dont un restaurateur a besoin
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                title: "Scan IA instantané",
                body: "Photo → données structurées en 10 secondes. Fournisseur, produits, quantités, prix : tout est extrait automatiquement.",
                badge: "IA",
              },
              {
                title: "Dashboard en temps réel",
                body: "Visualisez vos dépenses par fournisseur, par semaine, par mois. Des graphiques clairs, sans jargon.",
                badge: null,
              },
              {
                title: "Récap hebdomadaire",
                body: "Chaque lundi matin, recevez un email résumant vos dépenses de la semaine. Commencez la semaine informé.",
                badge: "Auto",
              },
              {
                title: "Historique complet",
                body: "Retrouvez n'importe quelle facture, n'importe quand. Filtrez par fournisseur, par date, par montant.",
                badge: null,
              },
              {
                title: "100% mobile-first",
                body: "Conçu pour votre smartphone. Scannez depuis votre cuisine sans jamais ouvrir un ordinateur.",
                badge: null,
              },
              {
                title: "Données sécurisées",
                body: "Vos données sont hébergées en Europe, chiffrées, et vous appartiennent. Aucune revente, aucun partage.",
                badge: null,
              },
            ].map((feature) => (
              <div key={feature.title} className="border border-night/10 rounded-2xl p-6 hover:border-gold/40 hover:shadow-md transition-all duration-300 group">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-bold text-night text-base group-hover:text-gold transition-colors">{feature.title}</h3>
                  {feature.badge && (
                    <span className="ml-2 shrink-0 text-xs font-semibold bg-gold/10 text-gold px-2 py-0.5 rounded-full border border-gold/20">
                      {feature.badge}
                    </span>
                  )}
                </div>
                <p className="text-night/55 text-sm leading-relaxed">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── TARIFS ─── */}
      <section id="tarifs" className="py-24 bg-night">
        <div className="section-container">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <span className="text-gold font-semibold text-sm uppercase tracking-widest">Tarifs</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-white leading-tight">
              Simple et transparent
            </h2>
            <p className="mt-4 text-white/50 text-lg">
              Un seul abonnement. Tout inclus. Sans surprise.
            </p>
          </div>

          <div className="max-w-md mx-auto">
            <div className="relative bg-white/5 border border-gold/30 rounded-3xl p-8 text-center backdrop-blur-sm">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gold text-white text-sm font-semibold px-5 py-1.5 rounded-full shadow-lg">
                Le plus populaire
              </div>

              <div className="mt-4">
                <h3 className="text-white font-bold text-2xl mb-2">Formule Pro</h3>
                <div className="flex items-end justify-center gap-1 my-6">
                  <span className="text-white/40 text-lg self-start mt-2">€</span>
                  <span className="text-white font-bold text-6xl leading-none">29</span>
                  <span className="text-white/40 self-end mb-1">/mois</span>
                </div>
                <p className="text-white/50 text-sm mb-8">Sans engagement · Annulez quand vous voulez</p>

                <ul className="text-left space-y-3 mb-8">
                  {[
                    "Scans illimités",
                    "Extraction IA automatique",
                    "Dashboard & statistiques",
                    "Récap email hebdomadaire",
                    "Historique illimité",
                    "Support prioritaire",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-3 text-white/70 text-sm">
                      <svg className="w-5 h-5 text-gold shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>

                <Link href="/inscription" className="block w-full btn-primary text-center text-base py-4">
                  Essayer gratuitement 14 jours
                </Link>
                <p className="mt-4 text-white/30 text-xs">Sans carte bancaire pour l&apos;essai</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA FINAL ─── */}
      <section className="py-24 bg-gradient-hero relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-gold/8 blur-3xl pointer-events-none" />
        <div className="section-container relative text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 text-balance">
            Prêt à récupérer vos{" "}
            <span className="text-gold">2h par jour</span>&nbsp;?
          </h2>
          <p className="text-white/60 text-lg mb-10 max-w-xl mx-auto">
            Rejoignez les restaurateurs qui ont déjà automatisé leur gestion des factures fournisseurs.
          </p>
          <Link href="/inscription" className="btn-primary text-base py-4 px-10 inline-block">
            Demander une démo gratuite
          </Link>
          <p className="mt-6 text-white/30 text-sm">14 jours d&apos;essai gratuit · Sans carte bancaire</p>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="bg-night border-t border-white/10 py-12">
        <div className="section-container">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gold flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <span className="text-white font-bold text-lg">ChefBoard</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-white/40">
              <a href="#" className="hover:text-white/70 transition-colors">Mentions légales</a>
              <a href="#" className="hover:text-white/70 transition-colors">Politique de confidentialité</a>
              <a href="#" className="hover:text-white/70 transition-colors">CGU</a>
              <a href="mailto:contact@chefboard.fr" className="hover:text-white/70 transition-colors">Contact</a>
            </div>

            <p className="text-white/25 text-sm">© 2024 ChefBoard · Fait en France 🇫🇷</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
