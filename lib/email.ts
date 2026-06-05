import { Resend } from "resend";

let _resend: Resend | null = null;
function getResend(): Resend {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY ?? "");
  return _resend;
}

export interface RecapData {
  nomRestaurant: string;
  email: string;
  semaineDu: Date;
  semaineFin: Date;
  totalTTC: number;
  nbFactures: number;
  topFournisseur: string | null;
  factures: Array<{
    fournisseur: string;
    date_livraison: string | null;
    total_ttc: number;
  }>;
}

function euros(n: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(n);
}

function dateLabel(d: Date): string {
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
}

function dateRow(s: string | null): string {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
  });
}

export function generateRecapHtml(data: RecapData): { subject: string; html: string } {
  const { nomRestaurant, semaineDu, semaineFin, totalTTC, nbFactures, topFournisseur, factures } = data;

  const subject = `📊 Récap ChefBoard — semaine du ${dateLabel(semaineDu)}`;

  const facturesRows = factures
    .map(
      (f) => `
      <tr>
        <td style="padding:12px 16px;border-bottom:1px solid #f1f1f1;font-size:14px;color:#1A1A2E;">
          ${f.fournisseur || "—"}
        </td>
        <td style="padding:12px 16px;border-bottom:1px solid #f1f1f1;font-size:14px;color:#666;text-align:center;">
          ${dateRow(f.date_livraison)}
        </td>
        <td style="padding:12px 16px;border-bottom:1px solid #f1f1f1;font-size:14px;font-weight:700;color:#1A1A2E;text-align:right;">
          ${f.total_ttc ? euros(f.total_ttc) : "—"}
        </td>
      </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
  <div style="max-width:600px;margin:40px auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">

    <!-- ── HEADER ── -->
    <div style="background:#1A1A2E;padding:28px 40px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td>
            <table cellpadding="0" cellspacing="0">
              <tr>
                <td style="width:36px;height:36px;background:#C8973A;border-radius:8px;text-align:center;vertical-align:middle;">
                  <span style="color:white;font-size:18px;font-weight:900;line-height:36px;">C</span>
                </td>
                <td style="padding-left:10px;vertical-align:middle;">
                  <span style="color:white;font-size:20px;font-weight:700;letter-spacing:-0.3px;">ChefBoard</span>
                </td>
              </tr>
            </table>
          </td>
          <td style="text-align:right;vertical-align:middle;">
            <span style="color:rgba(255,255,255,0.4);font-size:12px;">Récap hebdomadaire</span>
          </td>
        </tr>
      </table>
    </div>

    <!-- ── INTRO ── -->
    <div style="padding:32px 40px 24px;">
      <p style="margin:0 0 6px;font-size:22px;font-weight:700;color:#1A1A2E;">
        Bonjour, ${nomRestaurant} 👋
      </p>
      <p style="margin:0;font-size:15px;color:#888;">
        Voici votre bilan de la semaine du <strong style="color:#1A1A2E;">${dateLabel(semaineDu)}</strong>
        au <strong style="color:#1A1A2E;">${dateLabel(semaineFin)}</strong>.
      </p>
    </div>

    <!-- ── STATS ── -->
    <div style="padding:0 40px 32px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="width:33.3%;padding-right:8px;">
            <div style="background:#1A1A2E;border-radius:12px;padding:16px 18px;">
              <div style="font-size:22px;font-weight:800;color:#C8973A;margin-bottom:4px;">${euros(totalTTC)}</div>
              <div style="font-size:11px;color:rgba(255,255,255,0.45);text-transform:uppercase;letter-spacing:0.5px;">Dépenses totales</div>
            </div>
          </td>
          <td style="width:33.3%;padding:0 4px;">
            <div style="background:#f9f9fb;border:1px solid #ebebf0;border-radius:12px;padding:16px 18px;">
              <div style="font-size:22px;font-weight:800;color:#1A1A2E;margin-bottom:4px;">${nbFactures}</div>
              <div style="font-size:11px;color:#999;text-transform:uppercase;letter-spacing:0.5px;">
                Facture${nbFactures !== 1 ? "s" : ""} scannée${nbFactures !== 1 ? "s" : ""}
              </div>
            </div>
          </td>
          <td style="width:33.3%;padding-left:8px;">
            <div style="background:#f9f9fb;border:1px solid #ebebf0;border-radius:12px;padding:16px 18px;">
              <div style="font-size:14px;font-weight:700;color:#1A1A2E;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${topFournisseur ?? "—"}
              </div>
              <div style="font-size:11px;color:#999;text-transform:uppercase;letter-spacing:0.5px;">Top fournisseur</div>
            </div>
          </td>
        </tr>
      </table>
    </div>

    <!-- ── TABLE FACTURES ── -->
    ${
      factures.length > 0
        ? `
    <div style="padding:0 40px 32px;">
      <p style="margin:0 0 12px;font-size:13px;font-weight:600;color:#999;text-transform:uppercase;letter-spacing:0.5px;">
        Détail des factures
      </p>
      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #ebebf0;border-radius:12px;overflow:hidden;">
        <thead>
          <tr style="background:#f9f9fb;">
            <th style="padding:10px 16px;text-align:left;font-size:11px;font-weight:600;color:#999;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #ebebf0;">Fournisseur</th>
            <th style="padding:10px 16px;text-align:center;font-size:11px;font-weight:600;color:#999;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #ebebf0;">Date</th>
            <th style="padding:10px 16px;text-align:right;font-size:11px;font-weight:600;color:#999;text-transform:uppercase;letter-spacing:0.5px;border-bottom:1px solid #ebebf0;">Total TTC</th>
          </tr>
        </thead>
        <tbody>
          ${facturesRows}
          <tr style="background:#f9f9fb;">
            <td colspan="2" style="padding:12px 16px;font-size:13px;font-weight:600;color:#666;">Total de la semaine</td>
            <td style="padding:12px 16px;font-size:15px;font-weight:800;color:#1A1A2E;text-align:right;">${euros(totalTTC)}</td>
          </tr>
        </tbody>
      </table>
    </div>`
        : ""
    }

    <!-- ── CTA ── -->
    <div style="padding:0 40px 40px;text-align:center;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL ?? "https://chefboard.fr"}/dashboard"
         style="display:inline-block;background:#C8973A;color:white;text-decoration:none;font-weight:700;font-size:15px;padding:14px 32px;border-radius:10px;letter-spacing:-0.2px;">
        Voir mon dashboard →
      </a>
    </div>

    <!-- ── FOOTER ── -->
    <div style="background:#f9f9fb;border-top:1px solid #ebebf0;padding:20px 40px;text-align:center;">
      <p style="margin:0;font-size:12px;color:#bbb;line-height:1.6;">
        ChefBoard · Fait en France 🇫🇷<br>
        Vous recevez cet email car vous êtes abonné à ChefBoard.<br>
        <a href="${process.env.NEXT_PUBLIC_APP_URL ?? "https://chefboard.fr"}/dashboard/profil"
           style="color:#C8973A;text-decoration:none;">Gérer mes préférences email</a>
      </p>
    </div>

  </div>
</body>
</html>`;

  return { subject, html };
}

export async function sendRecapHebdo(data: RecapData): Promise<void> {
  const { subject, html } = generateRecapHtml(data);

  await getResend().emails.send({
    from: "ChefBoard <recap@chefboard.fr>",
    to: data.email,
    subject,
    html,
  });
}
