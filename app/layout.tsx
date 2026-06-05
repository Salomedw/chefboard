import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "ChefBoard — Gérez vos factures fournisseurs sans effort",
  description:
    "ChefBoard scanne vos bons de livraison en une photo et vous donne une vision claire de toutes vos dépenses en temps réel. Sans saisie manuelle.",
  keywords: ["restaurant", "factures", "fournisseurs", "gestion", "saas", "restaurateur"],
  authors: [{ name: "ChefBoard" }],
  openGraph: {
    title: "ChefBoard — Gérez vos factures fournisseurs sans effort",
    description:
      "Arrêtez de perdre 2h par jour sur vos factures fournisseurs. ChefBoard automatise tout.",
    type: "website",
    locale: "fr_FR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
