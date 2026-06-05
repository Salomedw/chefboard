import { NextRequest, NextResponse } from "next/server";

// Prompt système identique à l'ancienne version Anthropic
const SYSTEM_PROMPT = `Tu es un expert en comptabilité et en lecture de documents commerciaux français.
Ton rôle est d'analyser des photos de bons de livraison fournisseurs pour des restaurateurs.

Tu dois extraire les informations avec une précision maximale.
Si une information est illisible ou absente, utilise null.
Pour les dates, infère l'année depuis le contexte si elle est absente (année en cours : ${new Date().getFullYear()}).
Pour les montants, utilise toujours des nombres (pas de chaînes de caractères).

Réponds UNIQUEMENT avec un objet JSON valide. Aucun texte avant ou après. Aucun bloc markdown.`;

const USER_PROMPT = `Analyse ce bon de livraison et retourne exactement ce JSON :

{
  "fournisseur": "nom complet du fournisseur ou livreur",
  "date_livraison": "YYYY-MM-DD",
  "lignes": [
    {
      "produit": "désignation exacte du produit",
      "quantite": 0,
      "prix_unitaire": 0.00,
      "montant": 0.00
    }
  ],
  "total_ttc": 0.00
}`;

export async function POST(request: NextRequest) {
  if (!process.env.MISTRAL_API_KEY) {
    return NextResponse.json(
      { error: "Clé API Mistral non configurée. Ajoutez MISTRAL_API_KEY dans .env.local." },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("image") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Aucune image fournie." }, { status: 400 });
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Format non supporté. Utilisez JPG, PNG ou WebP." },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Image trop volumineuse (max 5 Mo)." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;

    const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.MISTRAL_API_KEY}`,
      },
      body: JSON.stringify({
        model: "pixtral-12b-2409",
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT,
          },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: dataUrl },
              },
              {
                type: "text",
                text: USER_PROMPT,
              },
            ],
          },
        ],
        max_tokens: 1024,
        temperature: 0,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error("[/api/scan] Mistral HTTP error:", response.status, errBody);
      throw new Error(`Mistral API error ${response.status}`);
    }

    const json = await response.json();
    const rawText: string = json.choices?.[0]?.message?.content ?? "";

    // Retrait des blocs markdown si présents
    const cleaned = rawText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const data = JSON.parse(cleaned);

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error("[/api/scan] Erreur:", err);

    if (err instanceof SyntaxError) {
      return NextResponse.json(
        { error: "L'IA n'a pas pu analyser ce document. Vérifiez la qualité de la photo." },
        { status: 422 }
      );
    }

    return NextResponse.json(
      { error: "Erreur lors de l'analyse. Réessayez avec une photo plus nette." },
      { status: 500 }
    );
  }
}
