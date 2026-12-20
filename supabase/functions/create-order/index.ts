import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });

  const authHeader = req.headers.get('Authorization') || '';
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: { user }, error: authErr } = await supabase.auth.getUser();
  if (authErr || !user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

  const { listing_id, quantity } = await req.json();
  if (!listing_id || !quantity || Number(quantity) <= 0) {
    return new Response(JSON.stringify({ error: 'Invalid listing_id or quantity' }), { status: 400 });
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: listing, error: listErr } = await admin
    .from('listings')
    .select('id, seller_id, price_inr, stock, active')
    .eq('id', listing_id)
    .single();

  if (listErr || !listing || !listing.active) {
    return new Response(JSON.stringify({ error: 'Listing not found' }), { status: 404 });
  }
  if (Number(listing.stock) < Number(quantity)) {
    return new Response(JSON.stringify({ error: 'Insufficient stock' }), { status: 400 });
  }

  const totalAmount = Number(listing.price_inr) * Number(quantity);
  const { data: order, error: orderErr } = await admin
    .from('orders')
    .insert({
      buyer_id: user.id,
      seller_id: listing.seller_id,
      total_amount_inr: totalAmount,
      status: 'pending_payment',
      expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    })
    .select()
    .single();

  if (orderErr) return new Response(JSON.stringify({ error: orderErr.message }), { status: 500 });

  await admin.from('order_items').insert({
    order_id: order.id,
    listing_id: listing.id,
    quantity: Number(quantity),
    unit_price_inr: listing.price_inr,
  });

  return new Response(JSON.stringify({ order }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  });
});
