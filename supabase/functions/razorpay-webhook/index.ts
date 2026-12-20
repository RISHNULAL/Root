import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') || '';
  const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') || '';
  const expected = await hmacSha256Hex(webhookSecret, rawBody);

  if (!webhookSecret || expected !== signature) {
    return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), { status: 401 });
  }

  const event = JSON.parse(rawBody);
  const payment = event?.payload?.payment?.entity;
  if (!payment?.order_id) return new Response(JSON.stringify({ ok: true }), { status: 200 });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const { data: payRow } = await admin
      .from('payments')
      .select('order_id, status')
      .eq('razorpay_order_id', payment.order_id)
      .single();

    if (payRow && payRow.status !== 'captured') {
      await admin.from('payments').update({ status: 'captured', razorpay_payment_id: payment.id }).eq('order_id', payRow.order_id);
      await admin.from('orders').update({ status: 'paid_escrow' }).eq('id', payRow.order_id);
    }
  }

  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
});
