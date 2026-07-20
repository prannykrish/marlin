import { photoSrc } from './demo-photos';
import { COMPANY, READING_SPECS, readingInRange, type Customer, type Issue, type JobDetails } from './types';

// The report IS the product. Customers never see the app — they see this
// email. Built email-safe (tables + inline styles) so the exact same HTML
// renders in the in-app preview today and goes out through Resend later.

export function fmtTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function fmtDuration(startIso: string | null, endIso: string | null): string {
  if (!startIso || !endIso) return '—';
  const mins = Math.max(1, Math.round((+new Date(endIso) - +new Date(startIso)) / 60000));
  return `${mins} min`;
}

function fmtLongDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], {
    weekday: 'long', month: 'long', day: 'numeric',
  });
}

function nextVisitDate(iso: string): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + 7);
  return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export interface ReportOptions {
  /** Maps a stored photo uri to what the <img src> should be. Defaults to
   * photoSrc (inline data URIs — right for the in-app WebView preview).
   * Real emails must pass a resolver returning hosted URLs: Gmail strips
   * data: URI images. */
  resolvePhoto?: (uri: string) => string;
}

export function buildReportHtml(details: JobDetails, opts: ReportOptions = {}): string {
  const src = opts.resolvePhoto ?? photoSrc;
  const { job, customer, tech, tasks, readings, photos, issues } = details;
  const before = photos.find((p) => p.kind === 'before');
  const after = photos.find((p) => p.kind === 'after');
  const finished = job.finishedAt ?? new Date().toISOString();
  const openIssues = issues.filter((i) => i.status === 'open');
  const firstName = customer.name.split(' ')[0];

  const checklistRows = tasks
    .filter((t) => t.done)
    .map(
      (t) => `
      <tr>
        <td style="padding:7px 0;width:24px;vertical-align:top;">
          <span style="color:#0E5B6A;font-size:14px;font-weight:700;">✓</span>
        </td>
        <td style="padding:7px 0;font-size:15px;color:#10262B;">${esc(t.label)}</td>
      </tr>`
    )
    .join('');

  const chemRows = READING_SPECS.map((spec) => {
    const r = readings.find((x) => x.kind === spec.kind);
    if (!r || r.value == null) return '';
    const ok = readingInRange(spec.kind, r.value);
    const badge = ok
      ? `<span style="font-size:13px;color:#587178;">In range</span>`
      : `<span style="font-size:13px;color:#10262B;font-weight:600;">Adjusted</span>`;
    const target = spec.unit
      ? `${spec.min}–${spec.max} ${spec.unit}`
      : `${spec.min}–${spec.max}`;
    return `
      <tr>
        <td style="padding:9px 0;font-size:15px;color:#10262B;border-bottom:1px solid #ECF2F3;">${spec.label}</td>
        <td style="padding:9px 0;font-size:15px;font-weight:700;color:#10262B;border-bottom:1px solid #ECF2F3;">${r.value.toFixed(spec.decimals)}${spec.unit ? ' ' + spec.unit : ''}</td>
        <td style="padding:9px 0;font-size:13px;color:#587178;border-bottom:1px solid #ECF2F3;">${target}</td>
        <td style="padding:9px 0;text-align:right;border-bottom:1px solid #ECF2F3;">${badge}</td>
      </tr>`;
  }).join('');

  const photoCell = (label: string, uri?: string) => `
    <td style="width:50%;padding:0 4px;">
      <div style="font-size:13px;font-weight:600;color:#587178;padding:0 0 6px 2px;">${label}</div>
      ${
        uri
          ? `<img src="${src(uri)}" width="272" style="width:100%;border-radius:10px;display:block;" alt="${label} photo" />`
          : `<div style="height:120px;border-radius:10px;background:#ECF2F3;"></div>`
      }
    </td>`;

  const issueBlock = openIssues.length
    ? `
    <tr><td style="padding:0 28px 24px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F8F8F6;border:1px solid #E9E7E1;border-left:3px solid #0E5B6A;border-radius:12px;">
        <tr><td style="padding:18px 20px;">
          <div style="font-size:13px;font-weight:600;color:#0E5B6A;">One thing we noticed</div>
          ${openIssues
            .map(
              (i) => `
            <div style="padding-top:10px;">
              <div style="font-size:15px;font-weight:700;color:#10262B;">${esc(i.tag)}</div>
              <div style="font-size:14px;color:#3D5359;line-height:1.5;padding-top:4px;">${esc(i.note)}</div>
              ${i.photoUri ? `<img src="${src(i.photoUri)}" width="240" style="width:60%;border-radius:8px;display:block;margin-top:10px;" alt="issue photo" />` : ''}
            </div>`
            )
            .join('')}
          <div style="font-size:13px;color:#587178;padding-top:12px;">No action needed from you. We'll follow up with options and pricing.</div>
        </td></tr>
      </table>
    </td></tr>`
    : '';

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Your pool service report</title>
</head>
<body style="margin:0;padding:0;background:#EDF3F4;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;">Your pool was serviced today. Photos and water chemistry inside.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;">

      <!-- company header -->
      <tr><td style="background:#0E5B6A;padding:22px 28px;">
        <table role="presentation" width="100%"><tr>
          <td style="font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#ffffff;">${COMPANY.name}</td>
          <td style="text-align:right;font-size:13px;color:#B7D6DD;">${COMPANY.city}</td>
        </tr></table>
      </td></tr>

      <!-- hero -->
      <tr><td style="padding:30px 28px 8px;">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:27px;font-weight:700;color:#10262B;">Your pool was serviced today</div>
        <div style="font-size:15px;color:#587178;padding-top:8px;line-height:1.5;">
          Hi ${esc(firstName)}. ${esc(tech.name.split(' ')[0])} finished at
          <b style="color:#10262B;">${fmtTime(finished)}</b> on ${fmtLongDate(finished)}
          (${fmtDuration(job.startedAt, finished)} on site).
        </div>
      </td></tr>

      <!-- photos -->
      <tr><td style="padding:22px 24px 6px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          ${photoCell('Before', before?.uri)}
          ${photoCell('After', after?.uri)}
        </tr></table>
      </td></tr>

      <!-- checklist -->
      <tr><td style="padding:20px 28px 6px;">
        <div style="font-size:13px;font-weight:600;color:#587178;padding-bottom:6px;">What we did</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${checklistRows}</table>
      </td></tr>

      <!-- chemistry -->
      <tr><td style="padding:18px 28px 22px;">
        <div style="font-size:13px;font-weight:600;color:#587178;padding-bottom:4px;">Water chemistry</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${chemRows}
        </table>
      </td></tr>

      ${issueBlock}

      <!-- next visit -->
      <tr><td style="padding:0 28px 26px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF6F8;border-radius:12px;">
          <tr><td style="padding:16px 20px;">
            <span style="font-size:14px;color:#587178;">Next scheduled visit</span><br/>
            <span style="font-size:16px;font-weight:700;color:#10262B;">${nextVisitDate(finished)}</span>
          </td></tr>
        </table>
      </td></tr>

      <!-- footer -->
      <tr><td style="background:#F6FAFA;border-top:1px solid #ECF2F3;padding:18px 28px;">
        <div style="font-size:13px;color:#587178;line-height:1.6;">
          Questions? Reply to this email or call <b>${COMPANY.phone}</b>.<br/>
          ${COMPANY.name}, ${esc(customer.address)}
        </div>
        <div style="font-size:11px;color:#A3B4B9;padding-top:10px;">Powered by <b>PoolProof</b>. Proof of service, delivered.</div>
      </td></tr>

    </table>
  </td></tr></table>
</body>
</html>`;
}

// ---------- the quote email ----------

export interface QuoteItem {
  description: string;
  price: number;
}

export function buildQuoteHtml(opts: {
  customer: Customer;
  issue: Issue;
  items: QuoteItem[];
  note: string;
  resolvePhoto?: (uri: string) => string;
}): string {
  const { customer, issue, items, note } = opts;
  const src = opts.resolvePhoto ?? photoSrc;
  const firstName = customer.name.split(' ')[0];
  const total = items.reduce((sum, i) => sum + i.price, 0);

  const itemRows = items
    .map(
      (i) => `
      <tr>
        <td style="padding:10px 0;font-size:15px;color:#10262B;border-bottom:1px solid #ECF2F3;">${esc(i.description)}</td>
        <td style="padding:10px 0;font-size:15px;font-weight:700;color:#10262B;text-align:right;border-bottom:1px solid #ECF2F3;">$${i.price.toFixed(0)}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Your quote</title>
</head>
<body style="margin:0;padding:0;background:#EDF3F4;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;">A quote from ${COMPANY.name}. No action needed until you approve.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;">

      <tr><td style="background:#0E5B6A;padding:22px 28px;">
        <table role="presentation" width="100%"><tr>
          <td style="font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#ffffff;">${COMPANY.name}</td>
          <td style="text-align:right;font-size:13px;color:#B7D6DD;">${COMPANY.city}</td>
        </tr></table>
      </td></tr>

      <tr><td style="padding:30px 28px 8px;">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:27px;font-weight:700;color:#10262B;">Something we noticed at your pool</div>
        <div style="font-size:15px;color:#587178;padding-top:8px;line-height:1.5;">${esc(note)}</div>
      </td></tr>

      <tr><td style="padding:22px 28px 6px;">
        <div style="font-size:13px;font-weight:600;color:#587178;padding-bottom:6px;">What we found</div>
        <div style="font-size:15px;font-weight:700;color:#10262B;">${esc(issue.tag)}</div>
        <div style="font-size:14px;color:#3D5359;line-height:1.5;padding-top:4px;">${esc(issue.note)}</div>
        ${issue.photoUri ? `<img src="${src(issue.photoUri)}" width="280" style="width:60%;border-radius:10px;display:block;margin-top:12px;" alt="issue photo" />` : ''}
      </td></tr>

      <tr><td style="padding:22px 28px 6px;">
        <div style="font-size:13px;font-weight:600;color:#587178;padding-bottom:4px;">The fix</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${itemRows}
          <tr>
            <td style="padding:12px 0;font-size:16px;font-weight:800;color:#10262B;">Total</td>
            <td style="padding:12px 0;font-size:18px;font-weight:800;color:#10262B;text-align:right;">$${total.toFixed(0)}</td>
          </tr>
        </table>
      </td></tr>

      <tr><td style="padding:8px 28px 26px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF6F8;border-radius:12px;">
          <tr><td style="padding:16px 20px;font-size:14px;color:#10262B;line-height:1.5;">
            Reply "approve" to this email, or call us, and we'll schedule the repair
            with your next visit. Nothing is charged until the work is done.
          </td></tr>
        </table>
      </td></tr>

      <tr><td style="background:#F6FAFA;border-top:1px solid #ECF2F3;padding:18px 28px;">
        <div style="font-size:13px;color:#587178;line-height:1.6;">
          Questions? Reply to this email or call <b>${COMPANY.phone}</b>.<br/>
          ${COMPANY.name}, ${esc(customer.address)}
        </div>
        <div style="font-size:11px;color:#A3B4B9;padding-top:10px;">Powered by <b>PoolProof</b>. Proof of service, delivered.</div>
      </td></tr>

    </table>
  </td></tr></table>
</body>
</html>`;
}
