import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import type { Resolver } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { publicSubmissionsEnabled, supabase } from './lib/supabase'
import './customer.css'

const emailField = z.string().trim().max(254).pipe(z.email('Enter a valid email address.'))
const nameField = z.string().trim().min(2, 'Enter your name.').max(90)
const passwordField = z.string().min(10, 'Use at least ten characters.').max(128)
const credentials = z.object({ email: emailField, password: z.string().min(1, 'Enter your password.').max(128) })
const passwordChange = z.object({ password: passwordField })
const emailOnly = z.object({ email: emailField })
const signup = credentials.extend({ name: nameField, password: passwordField })
const newsletter = emailOnly.extend({ consent: z.boolean().refine(Boolean, 'Give consent to receive VÉLOR correspondence.') })
const enquiry = emailOnly.extend({
  name: nameField,
  subject: z.enum(['Collection enquiries', 'Orders', 'Press', 'Other']),
  message: z.string().trim().min(12, 'Tell us a little more about your enquiry.').max(2000),
})

export function useSession() {
  const [state, setState] = useState<{ session: Session | null; loading: boolean }>({ session: null, loading: Boolean(supabase) })
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState({ session, loading: false }))
    return () => data.subscription.unsubscribe()
  }, [])
  return state
}

type Feedback = { text: string; error?: boolean } | null

function FeedbackNote({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null
  return <p className="form-feedback" role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>
}

function FieldError({ error, id }: { error?: string; id: string }) {
  if (!error) return null
  return <span className="field-error" id={id}>{error}</span>
}

function CustomerSheet({ label, title, children }: {
  label: string
  title: string
  children: React.ReactNode
}) {
  return (
    <main className="customer-sheet" id="main-content" tabIndex={-1}>
      <div className="customer-intro">
        <p className="customer-kicker">{label}</p>
        <h1>{title}</h1>
      </div>
      <div className="customer-body">{children}</div>
    </main>
  )
}

function Submit({ busy, children }: { busy: boolean; children: string }) {
  return (
    <button className="customer-submit" type="submit" disabled={busy}>
      {busy ? 'Please wait' : children}<ArrowUpRight size={16} aria-hidden="true" />
    </button>
  )
}

type AccountMode = 'login' | 'register' | 'forgot' | 'reset'

const accountCopy = {
  login: { title: 'Sign in', button: 'Sign in', schema: credentials },
  register: { title: 'Create an account', button: 'Create account', schema: signup },
  forgot: { title: 'Reset your password', button: 'Send recovery link', schema: emailOnly },
  reset: { title: 'Choose a new password', button: 'Update password', schema: passwordChange },
} as const

type AccountFields = { name?: string; email?: string; password?: string }
const permittedAccountDestinations = new Set(['/account', '/account/orders', '/admin'])

export function AccountForm({ mode }: { mode: AccountMode }) {
  const copy = accountCopy[mode]
  const { session, loading } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [feedback, setFeedback] = useState<Feedback>(null)
  const form = useForm<AccountFields>({
    resolver: zodResolver(copy.schema) as Resolver<AccountFields>,
  })
  const { register, handleSubmit, formState: { errors, isSubmitting } } = form
  const needsPublicSubmission = mode === 'register' || mode === 'forgot'
  const destination = typeof state?.returnTo === 'string' && permittedAccountDestinations.has(state.returnTo)
    ? state.returnTo : '/account'

  async function submit(input: AccountFields) {
    if (!supabase || (needsPublicSubmission && !publicSubmissionsEnabled)) return
    setFeedback(null)
    const email = input.email ?? ''
    const password = input.password ?? ''
    try {
      if (mode === 'login') {
        const result = await supabase.auth.signInWithPassword({ email, password })
        if (result.error) throw result.error
      } else if (mode === 'register') {
        const result = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: input.name }, emailRedirectTo: new URL('/account', window.location.origin).href },
        })
        if (result.error) throw result.error
        if (!result.data.session) {
          setFeedback({ text: 'Check your email for a link to verify your account.' })
          return
        }
      } else if (mode === 'forgot') {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: new URL('/reset-password', window.location.origin).href,
        })
        if (result.error) throw result.error
        setFeedback({ text: 'If that address has an account, a recovery link is on its way.' })
        return
      } else {
        const result = await supabase.auth.updateUser({ password })
        if (result.error) throw result.error
      }
      await client.invalidateQueries({ queryKey: ['account'] })
      navigate(destination, { replace: true })
    } catch {
      setFeedback({
        text: mode === 'login' ? 'Sign-in failed. Check your credentials and email verification, then try again.'
          : 'We couldn’t complete this request. Check your details and try again.',
        error: true,
      })
    }
  }

  if (session && mode === 'login') return <Navigate to={destination} replace />
  return (
    <CustomerSheet label="Customer account" title={copy.title}>
      {!supabase ? (
        <><p>Customer accounts are available when the VÉLOR account service is connected. You can browse the collection and use guest checkout in the demonstration.</p><Link className="customer-link" to="/shop">Explore the shop <ArrowUpRight size={16} aria-hidden="true" /></Link></>
      ) : needsPublicSubmission && !publicSubmissionsEnabled ? (
        <p>{mode === 'register' ? 'Public registration is disabled in this demonstration.' : 'Recovery emails are disabled in this demonstration.'}</p>
      ) : mode === 'reset' && !session ? (
        loading ? <p role="status">Checking your recovery link…</p> : <p>Your recovery link has expired. <Link to="/forgot-password">Request a fresh link</Link>.</p>
      ) : (
        <form className="customer-form" onSubmit={handleSubmit(submit)} noValidate>
          {mode === 'register' && <label>Name<input autoComplete="name" {...register('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'account-name-error' : undefined} /><FieldError id="account-name-error" error={errors.name?.message} /></label>}
          {mode !== 'reset' && <label>Email address<input type="email" autoComplete="email" {...register('email')} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'account-email-error' : undefined} /><FieldError id="account-email-error" error={errors.email?.message} /></label>}
          {mode !== 'forgot' && <label>{mode === 'reset' ? 'New password' : 'Password'}<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} {...register('password')} aria-invalid={!!errors.password} aria-describedby={errors.password ? 'account-password-error' : undefined} /><FieldError id="account-password-error" error={errors.password?.message} /></label>}
          <FeedbackNote feedback={feedback} />
          <Submit busy={isSubmitting}>{copy.button}</Submit>
        </form>
      )}
      <nav className="customer-account-links" aria-label="Account options">
        {mode !== 'login' && <Link to="/login">Sign in</Link>}
        {mode === 'login' && <Link to="/register">Create an account</Link>}
        {mode === 'login' && <Link to="/forgot-password">Forgot your password?</Link>}
      </nav>
    </CustomerSheet>
  )
}

async function correspondence(body: Record<string, unknown>) {
  if (!supabase || !publicSubmissionsEnabled) return false
  const { error } = await supabase.functions.invoke('correspondence', { body })
  if (error) throw error
  return true
}

export function NewsletterForm() {
  const [feedback, setFeedback] = useState<Feedback>(null)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.infer<typeof newsletter>>({
    resolver: zodResolver(newsletter), defaultValues: { email: '', consent: false },
  })
  async function subscribe(input: z.infer<typeof newsletter>) {
    setFeedback(null)
    try {
      const sent = await correspondence({ action: 'subscribe', ...input })
      setFeedback({ text: sent ? 'Check your inbox for a subscription confirmation.' : 'Your form passed validation. Email subscriptions are disabled in this demonstration.' })
      reset()
    } catch {
      setFeedback({ error: true, text: 'We couldn’t process your subscription. Please try again shortly.' })
    }
  }
  return (
    <form className="customer-form newsletter-form" onSubmit={handleSubmit(subscribe)} noValidate>
      <label>Email address<input type="email" autoComplete="email" {...register('email')} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'newsletter-email-error' : undefined} /><FieldError id="newsletter-email-error" error={errors.email?.message} /></label>
      <label className="consent-label"><input type="checkbox" {...register('consent')} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'newsletter-consent-error' : undefined} /><span>I agree to receive VÉLOR emails. Unsubscribe at any time.</span></label>
      <FieldError id="newsletter-consent-error" error={errors.consent?.message} />
      <FeedbackNote feedback={feedback} />
      <Submit busy={isSubmitting}>Subscribe</Submit>
    </form>
  )
}

export function Contact() {
  const [feedback, setFeedback] = useState<Feedback>(null)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.infer<typeof enquiry>>({
    resolver: zodResolver(enquiry),
  })
  async function send(input: z.infer<typeof enquiry>) {
    setFeedback(null)
    try {
      const sent = await correspondence({ action: 'contact', ...input })
      setFeedback({ text: sent ? 'Your message has been received.' : 'Your form passed validation. Messages are disabled in this demonstration.' })
      reset()
    } catch {
      setFeedback({ error: true, text: 'We couldn’t send your message. Please try again shortly.' })
    }
  }
  return (
    <CustomerSheet label="Customer care" title="Contact the house">
      <p>For collection enquiries, care and sizing guidance, or a note for the studio.</p>
      <form className="customer-form" onSubmit={handleSubmit(send)} noValidate>
        <label>Name<input autoComplete="name" {...register('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'contact-name-error' : undefined} /><FieldError id="contact-name-error" error={errors.name?.message} /></label>
        <label>Email address<input type="email" autoComplete="email" {...register('email')} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'contact-email-error' : undefined} /><FieldError id="contact-email-error" error={errors.email?.message} /></label>
        <label>Subject<select {...register('subject')}><option>Collection enquiries</option><option>Orders</option><option>Press</option><option>Other</option></select></label>
        <label>Message<textarea rows={5} maxLength={2000} {...register('message')} aria-invalid={!!errors.message} aria-describedby={errors.message ? 'contact-message-error' : undefined} /><FieldError id="contact-message-error" error={errors.message?.message} /></label>
        <p className="form-caption">Read the <Link to="/privacy">privacy notice</Link> before sending.</p>
        <FeedbackNote feedback={feedback} />
        <Submit busy={isSubmitting}>Send enquiry</Submit>
      </form>
    </CustomerSheet>
  )
}

export function NewsletterPreferences() {
  const [params] = useSearchParams()
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [busy, setBusy] = useState(false)
  const [complete, setComplete] = useState(false)
  const action = params.get('action')
  const token = z.uuid().safeParse(params.get('token'))
  const valid = token.success && (action === 'confirm' || action === 'unsubscribe')
  const title = action === 'unsubscribe' ? 'Unsubscribe' : 'Confirm subscription'
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!valid) return
    setBusy(true)
    try {
      const sent = await correspondence({ action, token: token.data })
      setFeedback({ text: sent ? (action === 'confirm' ? 'Your subscription is confirmed.' : 'You have been unsubscribed.') : 'Subscriber preferences are disabled in this demonstration.' })
      setComplete(sent)
      if (sent) window.history.replaceState(window.history.state, '', '/newsletter')
    } catch {
      setFeedback({ error: true, text: 'We couldn’t update your subscription. This link may have expired.' })
    } finally {
      setBusy(false)
    }
  }
  return (
    <CustomerSheet label="Private correspondence" title={title}>
      {!valid && !complete && <p>Open the link from your VÉLOR email to update your correspondence preferences.</p>}
      {valid && !complete && <form onSubmit={submit}><Submit busy={busy}>{title}</Submit></form>}
      <FeedbackNote feedback={feedback} />
    </CustomerSheet>
  )
}

type Order = {
  id: string
  status: string
  total_cents: number
  currency: string
  created_at: string
  order_items: { name: string; size: string; color: string; quantity: number; unit_price_cents: number }[]
}

export function Account({ orders = false }: { orders?: boolean }) {
  const { session, loading } = useSession()
  const queryClient = useQueryClient()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [feedback, setFeedback] = useState<Feedback>(null)
  const orderHistory = useQuery({
    queryKey: ['account', 'orders', session?.user.id],
    enabled: orders && Boolean(session && supabase),
    queryFn: async () => {
      if (!supabase) return []
      const { data, error } = await supabase.from('orders').select('id,status,total_cents,currency,created_at,order_items(name,size,color,quantity,unit_price_cents)').order('created_at', { ascending: false }).returns<Order[]>()
      if (error) throw error
      return data ?? []
    },
  })
  async function signOut() {
    const result = await supabase?.auth.signOut()
    if (result?.error) {
      setFeedback({ error: true, text: 'We couldn’t sign you out. Try again.' })
      return
    }
    queryClient.removeQueries({ queryKey: ['account'] })
    navigate('/login', { replace: true })
  }

  if (loading) return <CustomerSheet label="Account" title="Your account"><p role="status">Checking your session…</p></CustomerSheet>
  if (!session) return <Navigate to="/login" state={{ returnTo: pathname }} replace />
  const displayName = typeof session.user.user_metadata.full_name === 'string' ? session.user.user_metadata.full_name : null
  return (
    <CustomerSheet label="Customer account" title={orders ? 'Order history' : 'Your account'}>
      {!orders && <>
        {displayName && <p>{displayName}</p>}
        <p>{session.user.email}</p>
        <Link className="customer-link" to="/account/orders">View order history <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <button className="customer-link" type="button" onClick={() => void signOut()}>Sign out</button>
        <FeedbackNote feedback={feedback} />
      </>}
      {orders && <>
        {orderHistory.isPending && <p role="status">Loading your orders…</p>}
        {orderHistory.isError && <p role="alert">Order history is unavailable. <button className="customer-inline" onClick={() => void orderHistory.refetch()}>Try again</button></p>}
        {orderHistory.data?.length === 0 && <p>You have no orders yet. <Link to="/shop">Explore the shop</Link>.</p>}
        {orderHistory.data?.map((order) => (
          <div className="order-record" key={order.id}>
            <h2>Order {order.id.slice(0, 8).toUpperCase()}</h2>
            <p>{new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(order.created_at))} · {order.status.replaceAll('_', ' ')}</p>
            <ul>{order.order_items.map((item, index) => <li key={index}>{item.quantity} × {item.name} · {item.color} · {item.size}</li>)}</ul>
            <p>{new Intl.NumberFormat('en', { style: 'currency', currency: order.currency }).format(order.total_cents / 100)}</p>
          </div>
        ))}
        <Link className="customer-link" to="/account">Back to account</Link>
      </>}
    </CustomerSheet>
  )
}

const policies = {
  privacy: {
    title: 'Privacy',
    sections: [
      ['Your browser', 'This site stores your shopping bag and saved pieces in this browser so you can return to them. Clearing site data removes those selections.'],
      ['Your account and correspondence', 'When the account service is connected, the email you provide is used for authentication and account notices. If you choose to subscribe or contact the house, the information you provide is used to send the requested correspondence or reply.'],
      ['Your choices', 'Subscription messages include a preference link. Use the contact form for questions about account information or correspondence. No payment card details are collected in demonstration checkout.'],
    ],
  },
  terms: {
    title: 'Terms',
    sections: [
      ['The VÉLOR demonstration', 'VÉLOR is a fictional fashion house. Prices and products are presented to demonstrate the collection and shopping experience. Demonstration orders do not incur charges.'],
      ['Campaign materials', 'Campaign photography, editorial copy and styling are presented for browsing this experience. Contact the house for editorial questions.'],
    ],
  },
  shipping: {
    title: 'Shipping & returns',
    sections: [
      ['Demonstration orders', 'Orders made here are demonstrations. No goods are shipped, and no shipping or return fees are charged.'],
      ['Fit and garment care', 'Product pages include care guidance and available sizes. Use the contact form for collection questions.'],
    ],
  },
}

export function PolicyPage({ kind }: { kind: keyof typeof policies }) {
  const { title, sections } = policies[kind]
  return (
    <CustomerSheet label="Customer care" title={title}>
      {sections.map(([heading, text]) => <section className="policy-copy" key={heading}><h2>{heading}</h2><p>{text}</p></section>)}
      <Link className="customer-link" to="/contact">Contact the house <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </CustomerSheet>
  )
}

export function NotFound() {
  return (
    <CustomerSheet label="Page not found" title="Out of frame.">
      <p>The page you were looking for is unavailable.</p>
      <Link className="customer-link" to="/">Return to VÉLOR <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </CustomerSheet>
  )
}
