// Supabase Edge Function: send-report
// Receives { to, subject, html } from the device (html is built on-device by
// src/lib/report-html.ts) and delivers it through Resend.
//
// Deploy:  supabase functions deploy send-report
// Secret:  supabase secrets set RESEND_API_KEY=re_xxx REPORT_FROM="Bluewater Pool Care <reports@yourdomain.com>"
//
// Note: Resend requires a verified sending domain (or use their
// onboarding@resend.dev sender while testing).

Deno.serve(async (req) => {
  try {
    const { to, subject, html } = await req.json();
    if (!to || !subject || !html) {
      return Response.json({ error: 'to, subject, html are required' }, { status: 400 });
    }

    const apiKey = Deno.env.get('RESEND_API_KEY');
    if (!apiKey) {
      return Response.json({ error: 'RESEND_API_KEY secret not set' }, { status: 500 });
    }
    const from = Deno.env.get('REPORT_FROM') ?? 'onboarding@resend.dev';

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, subject, html }),
    });

    const body = await res.json();
    if (!res.ok) {
      return Response.json({ error: body }, { status: res.status });
    }
    return Response.json({ id: body.id });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
});
