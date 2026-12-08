import { config, cors, field, isUuid, json, mailingEnabled, readObject, sendTestEmail, serviceClient, useSlot } from '../_shared/service.ts'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function newsletterLink(action: 'confirm' | 'unsubscribe', token: string) {
  const url = new URL('/newsletter', config('VELOR_SITE_URL'))
  url.searchParams.set('action', action)
  url.searchParams.set('token', token)
  return url.toString()
}

Deno.serve(async (request) => {
  const headers = cors(request)
  if (!headers) return json({ error: 'Origin is not allowed.' }, 403)
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, headers)
  const input = await readObject(request)
  if (!input) return json({ error: 'Invalid submission.' }, 400, headers)

  try {
    const db = serviceClient()
    const action = input.action
    if (action === 'confirm' || action === 'unsubscribe') {
      const token = field(input.token, 36)
      if (!isUuid(token)) return json({ error: 'This link is invalid.' }, 400, headers)
      if (!await useSlot(db, action, token, 12)) return json({ error: 'Please try again later.' }, 429, headers)
      const now = new Date().toISOString()

      if (action === 'unsubscribe') {
        const { error } = await db.from('newsletter_subscribers')
          .update({ status: 'unsubscribed', unsubscribed_at: now })
          .eq('token', token).in('status', ['pending', 'confirmed'])
        if (error) throw error
        return json({ success: true }, 200, headers)
      }

      const cutoff = new Date(Date.now() - 7 * 86400000).toISOString()
      const { data, error } = await db.from('newsletter_subscribers')
        .update({ status: 'confirmed', confirmed_at: now })
        .eq('token', token).eq('status', 'pending').gte('consent_at', cutoff)
        .select('id').maybeSingle()
      if (error) throw error
      if (data) {
        try {
          await sendTestEmail('Welcome to VÉLOR', [
            'Your subscription to private correspondence has been confirmed.',
            `Manage your subscription: ${newsletterLink('unsubscribe', token)}`,
          ], `velor-welcome-${data.id}-${token}`)
        } catch (error) {
          console.error('VÉLOR test welcome delivery failed', error instanceof Error ? error.message : 'unknown failure')
        }
      } else {
        const existing = await db.from('newsletter_subscribers').select('id').eq('token', token).eq('status', 'confirmed').maybeSingle()
        if (existing.error) throw existing.error
        if (!existing.data) return json({ error: 'This link has expired. Subscribe again to request another.' }, 404, headers)
      }
      return json({ success: true }, 200, headers)
    }

    if (config('VELOR_PUBLIC_SUBMISSIONS') !== 'enabled') {
      return json({ error: 'Public submissions are disabled.' }, 503, headers)
    }
    if (action !== 'subscribe' && action !== 'contact') return json({ error: 'Invalid submission.' }, 400, headers)
    const email = field(input.email, 254).toLowerCase()
    if (!emailPattern.test(email)) return json({ error: 'Enter a valid email address.' }, 400, headers)
    const originIp = request.headers.get('cf-connecting-ip') ?? 'all-origins'
    if (!await useSlot(db, `${action}-hourly`, originIp, 50) || !await useSlot(db, action, email, 3)) {
      return json({ error: 'Too many submissions. Please try again later.' }, 429, headers)
    }

    if (action === 'contact') {
      const name = field(input.name, 100)
      const subject = field(input.subject, 160)
      const message = field(input.message, 2000)
      if (!name || !subject || !message) return json({ error: 'Complete the contact fields.' }, 400, headers)
      const { data, error } = await db.from('contact_messages').insert({ name, email, subject, message }).select('id').single()
      if (error) throw error
      try {
        await sendTestEmail('Correspondence received', ['VÉLOR has received a contact request.'], `velor-contact-${data.id}`)
      } catch (error) {
        console.error('VÉLOR test contact delivery failed', error instanceof Error ? error.message : 'unknown failure')
      }
      return json({ success: true }, 200, headers)
    }

    if (input.consent !== true) return json({ error: 'Consent is required.' }, 400, headers)
    if (!mailingEnabled()) return json({ error: 'Email delivery is unavailable.' }, 503, headers)
    const now = new Date().toISOString()
    const initial = await db.from('newsletter_subscribers')
      .upsert({ email, consent_at: now }, { onConflict: 'email', ignoreDuplicates: true })
    if (initial.error) throw initial.error
    const existing = await db.from('newsletter_subscribers').select('id, token, status, consent_at').eq('email', email).single()
    if (existing.error) throw existing.error
    if (['confirmed', 'suppressed'].includes(existing.data.status)) return json({ success: true }, 200, headers)

    const isExpired = Date.now() - new Date(existing.data.consent_at).getTime() > 7 * 86400000
    let subscriber = existing.data
    if (existing.data.status === 'unsubscribed' || isExpired) {
      const { data, error } = await db.from('newsletter_subscribers')
        .update({ status: 'pending', token: crypto.randomUUID(), consent_at: now, confirmed_at: null, unsubscribed_at: null })
        .eq('id', existing.data.id).eq('token', existing.data.token).eq('status', existing.data.status)
        .select('id, token, status, consent_at').maybeSingle()
      if (error) throw error
      if (!data) return json({ success: true }, 200, headers)
      subscriber = data
    }
    const emailId = await sendTestEmail('Confirm private correspondence', [
      'Confirm your request to receive private correspondence from VÉLOR.',
      newsletterLink('confirm', subscriber.token),
      `Unsubscribe: ${newsletterLink('unsubscribe', subscriber.token)}`,
    ], `velor-consent-${subscriber.id}-${subscriber.token}`)
    if (emailId) {
      const delivery = await db.from('email_dispatches').upsert({
        email_id: emailId,
        subscriber_id: subscriber.id,
      }, { onConflict: 'email_id', ignoreDuplicates: true })
      if (delivery.error) throw delivery.error
    }
    return json({ success: true }, 200, headers)
  } catch (error) {
    console.error('VÉLOR correspondence failed', error instanceof Error ? error.message : 'database failure')
    return json({ error: 'We could not process this request. Try again later.' }, 500, headers)
  }
})
