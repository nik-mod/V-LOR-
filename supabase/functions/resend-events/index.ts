import { Webhook } from 'npm:svix@2.11.2'
import { config, field, json, readText, serviceClient } from '../_shared/service.ts'

type ProviderEvent = { type?: unknown; created_at?: unknown; data?: { email_id?: unknown } }

const trackedKinds = new Set([
  'email.sent', 'email.delivered', 'email.delivery_delayed', 'email.complained',
  'email.bounced', 'email.opened', 'email.clicked', 'email.failed', 'email.suppressed',
])

Deno.serve(async (request) => {
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405)
  const secret = config('RESEND_WEBHOOK_SECRET')
  if (!secret) return json({ error: 'Webhook is unavailable.' }, 503)
  const eventId = field(request.headers.get('svix-id'), 255)
  const timestamp = request.headers.get('svix-timestamp') ?? ''
  const signature = request.headers.get('svix-signature') ?? ''
  if (!eventId || !timestamp || !signature) return json({ error: 'Invalid signature.' }, 400)

  let event: ProviderEvent
  try {
    const body = await readText(request, 65536)
    event = new Webhook(secret).verify(body, {
      'svix-id': eventId,
      'svix-timestamp': timestamp,
      'svix-signature': signature,
    }) as ProviderEvent
  } catch {
    return json({ error: 'Invalid signature.' }, 400)
  }

  const kind = field(event?.type, 80)
  const emailId = field(event?.data?.email_id, 255)
  const date = Date.parse(field(event?.created_at, 80))
  if (!trackedKinds.has(kind) || !emailId || !Number.isFinite(date)) return json({ success: true })

  try {
    const db = serviceClient()
    const { data, error } = await db.from('email_dispatches').select('campaign_id, subscriber_id, test_mode').eq('email_id', emailId).maybeSingle()
    if (error) throw error
    const stored = await db.from('email_events').upsert({
      event_id: eventId,
      email_id: emailId,
      campaign_id: data?.campaign_id ?? null,
      kind,
      occurred_at: new Date(date).toISOString(),
      test_mode: data?.test_mode ?? true,
    }, { onConflict: 'event_id', ignoreDuplicates: true })
    if (stored.error) throw stored.error
    if (data?.subscriber_id && !data.test_mode && ['email.complained', 'email.bounced', 'email.suppressed'].includes(kind)) {
      const suppression = await db.from('newsletter_subscribers').update({ status: 'suppressed' }).eq('id', data.subscriber_id)
      if (suppression.error) throw suppression.error
    }
    return json({ success: true })
  } catch {
    return json({ error: 'Event could not be stored.' }, 500)
  }
})
