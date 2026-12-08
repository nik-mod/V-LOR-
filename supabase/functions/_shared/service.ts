import { createClient } from 'npm:@supabase/supabase-js@2.120.0'

export const config = (key: string) => Deno.env.get(key)?.trim() || ''

export function serviceClient() {
  return createClient(config('SUPABASE_URL'), config('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export function cors(request: Request) {
  const origin = request.headers.get('origin')
  const allowed = config('VELOR_SITE_URL') ? new URL(config('VELOR_SITE_URL')).origin : ''
  if (origin && origin !== allowed) return null
  return {
    ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }
}

export function json(body: object, status = 200, headers: HeadersInit = {}) {
  const responseHeaders = new Headers(headers)
  responseHeaders.set('Content-Type', 'application/json; charset=utf-8')
  responseHeaders.set('Cache-Control', 'no-store')
  return new Response(JSON.stringify(body), { status, headers: responseHeaders })
}

export async function readText(request: Request, limit: number) {
  const stream = request.body?.getReader()
  if (!stream) return ''
  const decoder = new TextDecoder()
  let length = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await stream.read()
      if (done) break
      length += value.byteLength
      if (length > limit) {
        await stream.cancel()
        throw new Error('Request is too large')
      }
      text += decoder.decode(value, { stream: true })
    }
    return text + decoder.decode()
  } finally {
    stream.releaseLock()
  }
}

export async function readObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const decoded: unknown = JSON.parse(await readText(request, 16000))
    return typeof decoded === 'object' && decoded !== null && !Array.isArray(decoded)
      ? decoded as Record<string, unknown>
      : null
  } catch {
    return null
  }
}

export function field(value: unknown, max: number) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  return trimmed.length <= max && !trimmed.includes('\0') ? trimmed : ''
}

export function isUuid(value: string) {
  return /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)
}

async function hash(input: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function useSlot(client: ReturnType<typeof serviceClient>, action: string, identity: string, allowed: number) {
  const slot = await client.rpc('use_request_slot', {
    counter_key: `${action}:${await hash(`${config('SUPABASE_SERVICE_ROLE_KEY')}:${identity}`)}`,
    allowed,
  })
  if (slot.error) throw slot.error
  return slot.data === true
}

export function mailingEnabled() {
  return Boolean(config('RESEND_API_KEY') && config('VELOR_TEST_SENDER') && config('VELOR_TEST_RECIPIENT'))
}

export async function sendTestEmail(subject: string, lines: string[], idempotencyKey: string) {
  if (!mailingEnabled()) return null
  const plainText = lines.join('\n\n')
  const escaped = plainText.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      from: config('VELOR_TEST_SENDER'),
      to: [config('VELOR_TEST_RECIPIENT')],
      subject: `[VÉLOR test] ${subject}`,
      text: `VÉLOR\n\n${plainText}`,
      html: `<main style="margin:auto;max-width:540px;padding:36px;background:#f4f0e9;color:#220a09"><p style="font-family:Georgia,serif;font-size:34px;margin:0 0 20px;color:#870918">VÉLOR</p><p style="font:16px/1.6 Arial,sans-serif;white-space:pre-wrap">${escaped}</p></main>`,
    }),
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error(`Email provider returned ${response.status}`)
  const result: { id?: unknown } = await response.json()
  if (typeof result.id !== 'string') throw new Error('Email provider returned an invalid receipt')
  return result.id
}
