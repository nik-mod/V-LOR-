import { createClient } from 'npm:@supabase/supabase-js@2.120.0'
import { config, cors, field, isUuid, json, mailingEnabled, readObject, sendTestEmail, serviceClient, useSlot } from '../_shared/service.ts'

Deno.serve(async (request) => {
  const headers = cors(request)
  if (!headers) return json({ error: 'Origin is not allowed.' }, 403)
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, headers)
  const authorization = request.headers.get('authorization') ?? ''
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!token) return json({ error: 'Sign in to continue.' }, 401, headers)

  try {
    const db = serviceClient()
    const identity = await db.auth.getUser(token)
    if (identity.error || !identity.data.user) return json({ error: 'Sign in to continue.' }, 401, headers)
    const userDb = createClient(config('SUPABASE_URL'), config('SUPABASE_ANON_KEY'), {
      global: { headers: { Authorization: authorization } },
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const role = await userDb.rpc('is_admin')
    if (role.error || role.data !== true) return json({ error: 'Administrator access is required.' }, 403, headers)
    if (!mailingEnabled()) return json({ error: 'Test delivery is unavailable.' }, 503, headers)
    const input = await readObject(request)
    const campaignId = field(input?.campaignId, 36)
    const requestId = field(input?.requestId, 36)
    if (!isUuid(campaignId) || !isUuid(requestId)) return json({ error: 'Invalid campaign.' }, 400, headers)
    if (!await useSlot(db, 'campaign-test', identity.data.user.id, 10)) return json({ error: 'Please try again later.' }, 429, headers)

    const { data: campaign, error } = await userDb.from('email_campaigns').select('id, subject, body').eq('id', campaignId).maybeSingle()
    if (error || !campaign) return json({ error: 'Campaign could not be found.' }, 404, headers)
    const emailId = await sendTestEmail(campaign.subject, [campaign.body], `velor-campaign-${campaign.id}-${requestId}`)
    if (!emailId) return json({ error: 'Test delivery is unavailable.' }, 503, headers)
    const delivery = await db.from('email_dispatches').upsert({ email_id: emailId, campaign_id: campaign.id }, { onConflict: 'email_id', ignoreDuplicates: true })
    if (delivery.error) throw delivery.error
    const event = await db.from('email_events').upsert({
      event_id: `request:${emailId}`,
      email_id: emailId,
      campaign_id: campaign.id,
      kind: 'request.accepted',
      occurred_at: new Date().toISOString(),
      test_mode: true,
    }, { onConflict: 'event_id', ignoreDuplicates: true })
    if (event.error) throw event.error
    return json({ success: true }, 200, headers)
  } catch (error) {
    console.error('VÉLOR campaign test failed', error instanceof Error ? error.message : 'database failure')
    return json({ error: 'Test email could not be sent. Try again later.' }, 500, headers)
  }
})
