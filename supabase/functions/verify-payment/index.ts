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
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });

  const authHeader = req.headers.get('Authorization') || '';
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

  const { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
  const secret = Deno.env.get('RAZORPAY_KEY_SECRET') || '';
  const expected = await hmacSha256Hex(secret, `${razorpay_order_id}|${razorpay_payment_id}`);

  if (!secret || expected !== razorpay_signature) {
    return new Response(JSON.stringify({ error: 'Invalid payment signature' }), { status: 400 });
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  await admin.from('payments').update({
    razorpay_payment_id,
    razorpay_signature,
    status: 'captured',
    updated_at: new Date().toISOString(),
  }).eq('order_id', order_id).eq('razorpay_order_id', razorpay_order_id);

  await admin.from('orders').update({ status: 'paid_escrow', updated_at: new Date().toISOString() }).eq('id', order_id);
  await admin.from('order_status_history').insert({ order_id, status: 'paid_escrow', changed_by: user.id });

  return new Response(JSON.stringify({ ok: true, status: 'paid_escrow' }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
