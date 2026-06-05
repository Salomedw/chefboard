"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Step = "upload" | "analyzing" | "review" | "saving" | "success";

interface Ligne {
  produit: string;
  quantite: string;
  prix_unitaire: string;
  montant: string;
}

interface ExtractedData {
  fournisseur: string;
  date_livraison: string;
  total_ttc: string;
  lignes: Ligne[];
}

function formatEuros(val: string | number): string {
  const n = Number(val);
  if (isNaN(n)) return "—";
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n);
}

export default function ScanPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("upload");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedData | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // ─── File handling ───────────────────────────────────────────

  function processFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setErreur("Seules les images sont acceptées (JPG, PNG, WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErreur("L'image ne doit pas dépasser 5 Mo.");
      return;
    }
    setErreur(null);
    setImageFile(file);

    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);

    analyzeImage(file);
  }

  async function analyzeImage(file: File) {
    setStep("analyzing");
    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/scan", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur d'analyse");

      const d = json.data;
      setExtracted({
        fournisseur: d.fournisseur ?? "",
        date_livraison: d.date_livraison ?? new Date().toISOString().split("T")[0],
        total_ttc: d.total_ttc != null ? String(d.total_ttc) : "",
        lignes: (d.lignes ?? []).map((l: Partial<Ligne>) => ({
          produit: l.produit ?? "",
          quantite: l.quantite != null ? String(l.quantite) : "",
          prix_unitaire: l.prix_unitaire != null ? String(l.prix_unitaire) : "",
          montant: l.montant != null ? String(l.montant) : "",
        })),
      });
      setStep("review");
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Erreur inconnue.");
      setStep("upload");
    }
  }

  // ─── Review form handlers ─────────────────────────────────────

  function updateField(field: keyof Omit<ExtractedData, "lignes">, value: string) {
    setExtracted((prev) => prev ? { ...prev, [field]: value } : prev);
  }

  function updateLigne(idx: number, field: keyof Ligne, value: string) {
    setExtracted((prev) => {
      if (!prev) return prev;
      const lignes = prev.lignes.map((l, i) => {
        if (i !== idx) return l;
        const updated = { ...l, [field]: value };
        // Auto-calcul du montant si quantité ou prix change
        if (field === "quantite" || field === "prix_unitaire") {
          const q = parseFloat(field === "quantite" ? value : l.quantite);
          const p = parseFloat(field === "prix_unitaire" ? value : l.prix_unitaire);
          if (!isNaN(q) && !isNaN(p)) updated.montant = (q * p).toFixed(2);
        }
        return updated;
      });
      return { ...prev, lignes };
    });
  }

  function addLigne() {
    setExtracted((prev) =>
      prev
        ? {
            ...prev,
            lignes: [...prev.lignes, { produit: "", quantite: "", prix_unitaire: "", montant: "" }],
          }
        : prev
    );
  }

  function removeLigne(idx: number) {
    setExtracted((prev) =>
      prev ? { ...prev, lignes: prev.lignes.filter((_, i) => i !== idx) } : prev
    );
  }

  // ─── Save to Supabase ─────────────────────────────────────────

  async function handleSave() {
    if (!extracted || !imageFile) return;
    setStep("saving");

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/connexion");
      return;
    }

    // Upload image (silencieux si le bucket n'existe pas encore)
    let image_url: string | null = null;
    try {
      const ext = imageFile.name.split(".").pop() ?? "jpg";
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("factures-images")
        .upload(path, imageFile);
      if (!uploadErr) {
        const { data: urlData } = supabase.storage
          .from("factures-images")
          .getPublicUrl(path);
        image_url = urlData.publicUrl;
      }
    } catch {
      // Bucket non configuré — on continue sans URL
    }

    // Insert facture
    const { data: facture, error: factureErr } = await supabase
      .from("factures")
      .insert({
        user_id: user.id,
        fournisseur: extracted.fournisseur,
        date_livraison: extracted.date_livraison || null,
        total_ttc: parseFloat(extracted.total_ttc) || 0,
        image_url,
      })
      .select("id")
      .single();

    if (factureErr || !facture) {
      setErreur("Erreur lors de l'enregistrement. Réessayez.");
      setStep("review");
      return;
    }

    // Insert lignes
    const lignesValides = extracted.lignes.filter((l) => l.produit.trim());
    if (lignesValides.length > 0) {
      await supabase.from("lignes_facture").insert(
        lignesValides.map((l) => ({
          facture_id: facture.id,
          produit: l.produit,
          quantite: parseFloat(l.quantite) || 0,
          prix_unitaire: parseFloat(l.prix_unitaire) || 0,
          montant: parseFloat(l.montant) || 0,
        }))
      );
    }

    setStep("success");
  }

  function reset() {
    setStep("upload");
    setImageFile(null);
    setImagePreview(null);
    setExtracted(null);
    setErreur(null);
  }

  // ─── Drag & drop ──────────────────────────────────────────────

  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(true);
  }
  function onDragLeave() {
    setIsDragging(false);
  }
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  // ─── Render ───────────────────────────────────────────────────

  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-night">Scanner une facture</h1>
        <p className="text-night/50 text-sm mt-1">
          Prenez une photo ou importez un bon de livraison — l&apos;IA extrait tout en 10 secondes.
        </p>
      </div>

      {/* ─── STEP: UPLOAD ─── */}
      {step === "upload" && (
        <div className="bg-white rounded-2xl border border-night/10 p-8">
          {erreur && (
            <div className="mb-6 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
              <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              {erreur}
            </div>
          )}

          {/* Drag & drop zone */}
          <div
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200
              ${isDragging
                ? "border-gold bg-gold/5 scale-[1.01]"
                : "border-night/15 hover:border-gold/50 hover:bg-night/[0.02]"
              }`}
          >
            <div className="w-16 h-16 rounded-2xl bg-gold/10 text-gold flex items-center justify-center mx-auto mb-5">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <p className="text-night font-semibold text-base mb-1">
              {isDragging ? "Déposez l'image ici" : "Glissez une photo ici"}
            </p>
            <p className="text-night/40 text-sm">ou cliquez pour choisir un fichier</p>
            <p className="text-night/25 text-xs mt-3">JPG, PNG, WebP · 5 Mo max</p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file);
                e.target.value = "";
              }}
            />
          </div>

          {/* Séparateur */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-night/10" />
            <span className="text-night/30 text-xs font-medium">ou</span>
            <div className="flex-1 h-px bg-night/10" />
          </div>

          {/* Bouton appareil photo (mobile) */}
          <button
            onClick={() => cameraInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-3 py-4 px-6 rounded-xl border-2 border-night/10 hover:border-gold/40 hover:bg-gold/[0.03] transition-all text-night font-medium text-sm group"
          >
            <svg className="w-5 h-5 text-night/50 group-hover:text-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Prendre une photo avec l&apos;appareil
          </button>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processFile(file);
              e.target.value = "";
            }}
          />

          {/* Astuce */}
          <p className="mt-6 text-center text-xs text-night/30">
            Conseil : photo nette, bien éclairée, tout le document visible
          </p>
        </div>
      )}

      {/* ─── STEP: ANALYZING ─── */}
      {step === "analyzing" && (
        <div className="bg-white rounded-2xl border border-night/10 overflow-hidden">
          <div className="grid sm:grid-cols-2">
            {/* Preview image */}
            {imagePreview && (
              <div className="bg-night/[0.03] flex items-center justify-center p-4 min-h-[220px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="Aperçu du bon de livraison"
                  className="max-h-64 max-w-full rounded-xl object-contain shadow-sm"
                />
              </div>
            )}

            {/* Analyse en cours */}
            <div className="flex flex-col items-center justify-center p-10 text-center">
              <div className="relative mb-6">
                <div className="w-16 h-16 rounded-2xl bg-gold/10 flex items-center justify-center">
                  <svg className="w-8 h-8 text-gold animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                {/* Spinner anneau */}
                <div className="absolute inset-0 rounded-2xl border-2 border-gold/30 border-t-gold animate-spin" style={{ borderRadius: "1rem" }} />
              </div>
              <p className="font-semibold text-night mb-2">Analyse en cours…</p>
              <p className="text-night/45 text-sm">
                L&apos;IA lit votre bon de livraison<br />et extrait les données
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ─── STEP: REVIEW ─── */}
      {step === "review" && extracted && (
        <div className="space-y-5">
          {/* Bannière succès extraction */}
          <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
            <svg className="w-5 h-5 text-emerald-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-emerald-700 text-sm font-medium">
              Extraction réussie — vérifiez et corrigez si nécessaire avant d&apos;enregistrer.
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-night/10 p-6">
            <div className="grid sm:grid-cols-2 gap-5 mb-6">
              {/* Aperçu image (miniature) */}
              {imagePreview && (
                <div className="sm:col-span-2 flex items-start gap-4 pb-5 border-b border-night/8">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreview}
                    alt="Bon de livraison"
                    className="w-20 h-20 rounded-xl object-cover border border-night/10 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-night/40 mb-1">Image scannée</p>
                    <p className="text-sm text-night/70 truncate">{imageFile?.name}</p>
                    <p className="text-xs text-night/30 mt-0.5">
                      {imageFile ? (imageFile.size / 1024 / 1024).toFixed(2) + " Mo" : ""}
                    </p>
                  </div>
                </div>
              )}

              {/* Fournisseur */}
              <div>
                <label className="block text-xs font-medium text-night/50 mb-1.5 uppercase tracking-wide">
                  Fournisseur
                </label>
                <input
                  type="text"
                  value={extracted.fournisseur}
                  onChange={(e) => updateField("fournisseur", e.target.value)}
                  placeholder="Nom du fournisseur"
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-night/15 text-night focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all"
                />
              </div>

              {/* Date de livraison */}
              <div>
                <label className="block text-xs font-medium text-night/50 mb-1.5 uppercase tracking-wide">
                  Date de livraison
                </label>
                <input
                  type="date"
                  value={extracted.date_livraison}
                  onChange={(e) => updateField("date_livraison", e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-night/15 text-night focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all"
                />
              </div>
            </div>

            {/* Lignes */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-medium text-night/50 uppercase tracking-wide">
                  Produits ({extracted.lignes.length})
                </label>
                <button
                  onClick={addLigne}
                  className="flex items-center gap-1.5 text-xs text-gold hover:text-gold-500 font-medium transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Ajouter une ligne
                </button>
              </div>

              {extracted.lignes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-night/15 py-6 text-center text-sm text-night/35">
                  Aucun produit extrait — ajoutez une ligne manuellement.
                </div>
              ) : (
                <div className="overflow-x-auto -mx-6 px-6">
                  <table className="w-full text-sm min-w-[520px]">
                    <thead>
                      <tr className="border-b border-night/8">
                        <th className="text-left text-xs font-medium text-night/40 pb-2 pr-3 w-[40%]">Produit</th>
                        <th className="text-right text-xs font-medium text-night/40 pb-2 px-3 w-[15%]">Qté</th>
                        <th className="text-right text-xs font-medium text-night/40 pb-2 px-3 w-[17%]">P.U. €</th>
                        <th className="text-right text-xs font-medium text-night/40 pb-2 px-3 w-[17%]">Montant €</th>
                        <th className="w-[11%]" />
                      </tr>
                    </thead>
                    <tbody>
                      {extracted.lignes.map((ligne, idx) => (
                        <tr key={idx} className="border-b border-night/5 last:border-0 group">
                          <td className="py-2 pr-3">
                            <input
                              type="text"
                              value={ligne.produit}
                              onChange={(e) => updateLigne(idx, "produit", e.target.value)}
                              placeholder="Désignation"
                              className="w-full px-2 py-1.5 text-sm rounded-lg border border-transparent bg-night/[0.02] text-night focus:outline-none focus:border-gold/50 focus:bg-white transition-all"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={ligne.quantite}
                              onChange={(e) => updateLigne(idx, "quantite", e.target.value)}
                              placeholder="0"
                              step="any"
                              className="w-full px-2 py-1.5 text-sm text-right rounded-lg border border-transparent bg-night/[0.02] text-night focus:outline-none focus:border-gold/50 focus:bg-white transition-all"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={ligne.prix_unitaire}
                              onChange={(e) => updateLigne(idx, "prix_unitaire", e.target.value)}
                              placeholder="0.00"
                              step="0.01"
                              className="w-full px-2 py-1.5 text-sm text-right rounded-lg border border-transparent bg-night/[0.02] text-night focus:outline-none focus:border-gold/50 focus:bg-white transition-all"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={ligne.montant}
                              onChange={(e) => updateLigne(idx, "montant", e.target.value)}
                              placeholder="0.00"
                              step="0.01"
                              className="w-full px-2 py-1.5 text-sm text-right rounded-lg border border-transparent bg-night/[0.02] text-night focus:outline-none focus:border-gold/50 focus:bg-white transition-all"
                            />
                          </td>
                          <td className="py-2 text-right">
                            <button
                              onClick={() => removeLigne(idx)}
                              className="p-1.5 rounded-lg text-night/20 hover:text-red-400 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Total TTC */}
            <div className="flex items-center justify-between pt-4 border-t border-night/10">
              <span className="font-bold text-night">Total TTC</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={extracted.total_ttc}
                  onChange={(e) => updateField("total_ttc", e.target.value)}
                  step="0.01"
                  placeholder="0.00"
                  className="w-32 px-3 py-2 text-right font-bold text-night rounded-xl border border-night/15 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition-all text-base"
                />
                <span className="text-night/50 font-medium">€</span>
              </div>
            </div>

            {erreur && (
              <div className="mt-4 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
                <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                {erreur}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="flex-1 btn-primary flex items-center justify-center gap-2 py-3.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
              Enregistrer la facture
            </button>
            <button
              onClick={reset}
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl border-2 border-night/15 text-night/60 hover:border-night/30 hover:text-night font-medium transition-all text-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Recommencer
            </button>
          </div>
        </div>
      )}

      {/* ─── STEP: SAVING ─── */}
      {step === "saving" && (
        <div className="bg-white rounded-2xl border border-night/10 p-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gold/10 flex items-center justify-center mx-auto mb-6 relative">
            <svg className="w-8 h-8 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            <div className="absolute inset-0 rounded-2xl border-2 border-gold/30 border-t-gold animate-spin" style={{ borderRadius: "1rem" }} />
          </div>
          <p className="font-semibold text-night mb-1">Enregistrement…</p>
          <p className="text-night/40 text-sm">Sauvegarde en cours dans votre espace</p>
        </div>
      )}

      {/* ─── STEP: SUCCESS ─── */}
      {step === "success" && (
        <div className="bg-white rounded-2xl border border-night/10 p-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-6">
            <svg className="w-9 h-9 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-night mb-2">Facture enregistrée !</h2>
          <p className="text-night/50 text-sm mb-8 max-w-xs mx-auto">
            Le bon de livraison a bien été extrait et sauvegardé dans votre espace.
          </p>

          {/* Récap rapide */}
          {extracted && (
            <div className="inline-flex items-center gap-3 bg-night/[0.03] border border-night/10 rounded-xl px-5 py-3 mb-8">
              <div className="text-left">
                <div className="text-sm font-semibold text-night">{extracted.fournisseur || "Fournisseur"}</div>
                <div className="text-xs text-night/40">
                  {extracted.date_livraison} · {formatEuros(extracted.total_ttc)}
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/dashboard" className="btn-primary flex items-center justify-center gap-2 py-3 px-6 text-sm">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Voir le dashboard
            </Link>
            <button
              onClick={reset}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 border-night/15 text-night/60 hover:border-night/30 hover:text-night font-medium transition-all text-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Scanner une autre facture
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
