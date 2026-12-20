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

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: roleRow } = await admin
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'officer')
    .maybeSingle();

  if (!roleRow) return new Response(JSON.stringify({ error: 'Forbidden: officer role required' }), { status: 403 });

  const { verification_id, status, review_note = '' } = await req.json();
  if (!verification_id || !['approved', 'rejected'].includes(status)) {
    return new Response(JSON.stringify({ error: 'Invalid verification_id or status' }), { status: 400 });
  }

  const { data: ver, error } = await admin
    .from('farmer_verifications')
    .update({ status, review_note, reviewed_by: user.id, updated_at: new Date().toISOString() })
    .eq('id', verification_id)
    .select()
    .single();

  if (error || !ver) return new Response(JSON.stringify({ error: 'Verification not found' }), { status: 404 });

  if (status === 'approved') {
    await admin.from('farmer_profiles').update({
      is_verified: true,
      verified_at: new Date().toISOString(),
      verified_by: user.id,
    }).eq('user_id', ver.farmer_id);
  }

  return new Response(JSON.stringify({ verification: ver }), { headers: { 'Content-Type': 'application/json' } });
});
