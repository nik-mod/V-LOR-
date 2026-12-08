import * as Dialog from '@radix-ui/react-dialog'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, Plus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSession } from '../Customer'
import { supabase } from '../lib/supabase'
import { euro, Reporting } from './Reporting'
import { resources } from './resources'
import type { Resource, ResourceKey } from './resources'
import './studio.css'

type Row = Record<string, unknown> & { id: string }
type Lookup = { id: string; name: string }
const pageSize = 20
const date = new Intl.DateTimeFormat('en-IE', { dateStyle: 'medium', timeZone: 'UTC' })
const validImage = /^\/(?!\/)|^https:\/\//

function client() {
  if (!supabase) throw new Error('Supabase is unavailable.')
  return supabase
}

function labelFor(key: string, value: unknown, names: Record<string, string>) {
  if (typeof value === 'boolean') return key === 'published' ? (value ? 'Published' : 'Draft') : (value ? 'Yes' : 'No')
  if (typeof value === 'number') return key.endsWith('_cents') ? euro.format(value / 100) : value
  if (typeof value !== 'string' || !value) return '—'
  if (key.endsWith('_at') && Number.isFinite(Date.parse(value))) return date.format(new Date(value))
  if (key === 'product_id') return names[value] ?? value
  return value
}

function formValue(value: unknown) {
  if (Array.isArray(value)) return value.join('\n\n')
  return typeof value === 'string' || typeof value === 'number' ? value : ''
}

function editorTitle(record: Row | null, resource: Resource) {
  if (!record) return `New record · ${resource.label}`
  const label = record.name ?? record.title ?? record.sku ?? record.subject ?? record.display_name
  return typeof label === 'string' && label ? label : resource.label
}

function RecordEditor({ actor, resource, record, onClose }: { actor: string; resource: Resource; record: Row | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState<Record<string, string>>({})
  const lookups = useQuery({
    queryKey: ['studio-lookups', actor],
    enabled: resource.fields.some((field) => field.kind === 'lookup'),
    queryFn: async () => {
      const entries = await Promise.all((['products', 'collections', 'categories'] as const).map(async (table) => {
        const result = await client().from(table).select('id,name').order('name').limit(500)
        if (result.error) throw result.error
        return [table, result.data as Lookup[]] as const
      }))
      return Object.fromEntries(entries) as Record<'products' | 'collections' | 'categories', Lookup[]>
    },
  })
  const save = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      const query = client().from(resource.table)
      const result = await (record ? query.update(values).eq('id', record.id) : query.insert(values)).select('id').single()
      if (result.error) throw result.error
    },
    onSuccess: async () => {
      await Promise.all(['studio-rows', 'studio-lookups', 'studio-report', 'studio-campaign-list', 'catalog'].map((name) =>
        queryClient.invalidateQueries({ queryKey: [name] }),
      ))
      onClose()
    },
    onError: () => setError('The record could not be saved. Check that slugs, SKUs, and image positions are unique.'),
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const fields = new FormData(event.currentTarget)
    const values: Record<string, unknown> = {}
    for (const field of resource.fields) {
      const value = String(fields.get(field.key) ?? '').trim()
      if (field.kind === 'image' && value && !validImage.test(value)) {
        setError('Use an HTTPS image address or an image from this site.')
        return
      }
      values[field.key] = field.kind === 'checkbox' ? fields.has(field.key)
        : field.kind === 'number' ? Number(value)
          : field.kind === 'paragraphs' ? value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean) : value
    }
    save.mutate(values)
  }

  async function upload(key: string, file: File | undefined) {
    if (!file) return
    const formats: Record<string, string> = { 'image/webp': 'webp', 'image/avif': 'avif', 'image/jpeg': 'jpg', 'image/png': 'png' }
    const extension = formats[file.type]
    if (!extension || file.size <= 0 || file.size > 5242880) {
      setError('Choose a WebP, AVIF, JPEG or PNG image up to 5 MB.')
      return
    }
    setError('')
    setUploading(true)
    try {
      const bucket = client().storage.from('velor-media')
      const path = `${resource.table}/${crypto.randomUUID()}.${extension}`
      const stored = await bucket.upload(path, file, { contentType: file.type, cacheControl: '31536000' })
      if (stored.error) throw stored.error
      const { data } = bucket.getPublicUrl(path)
      setUploaded((previous) => ({ ...previous, [key]: data.publicUrl }))
    } catch {
      setError('The image could not be uploaded.')
    } finally {
      setUploading(false)
    }
  }

  const lines = Array.isArray(record?.order_items) ? record.order_items as Array<Record<string, unknown>> : []
  return <>
    {typeof record?.message === 'string' && <p className="studio-message">{record.message}</p>}
    {lines.length > 0 && <ul className="studio-order-lines">{lines.map((line, index) => <li key={index}>
      {String(line.name)} · {String(line.size)} / {String(line.color)} × {String(line.quantity)}
    </li>)}</ul>}
    <form className="studio-editor" onSubmit={submit}>
      {resource.fields.map((field) => {
        const required = !field.optional
        const value = formValue(record?.[field.key])
        if (field.kind === 'checkbox') return <label key={field.key} className="studio-check">
          <input type="checkbox" name={field.key} defaultChecked={record?.[field.key] === true} />{field.label}
        </label>
        if (field.kind === 'lookup' || field.kind === 'select') return <label key={field.key}>{field.label}
          <select name={field.key} defaultValue={value} required={required}>
            <option value="">Choose an option</option>
            {field.kind === 'lookup' && field.source ? lookups.data?.[field.source].map((entry) =>
              <option key={entry.id} value={entry.id}>{entry.name}</option>) : field.options?.map((entry) => <option key={entry}>{entry}</option>)}
          </select>
        </label>
        if (field.kind === 'textarea' || field.kind === 'paragraphs') return <label key={field.key} className="studio-span">{field.label}
          <textarea name={field.key} defaultValue={value} rows={4} maxLength={10000} required={required} />
        </label>
        if (field.kind === 'image') return <div key={field.key} className="studio-span studio-image-field">
          <label>{field.label}<input key={uploaded[field.key] ?? 'empty'} name={field.key} defaultValue={uploaded[field.key] ?? value} required={required} maxLength={2000} /></label>
          <label>Upload image<input type="file" accept="image/webp,image/avif,image/jpeg,image/png" disabled={uploading || save.isPending} onChange={(event) => void upload(field.key, event.target.files?.[0])} /></label>
        </div>
        return <label key={field.key}>{field.label}<input name={field.key} defaultValue={value} min={field.kind === 'number' ? 0 : undefined}
          type={field.kind === 'number' ? 'number' : 'text'} maxLength={field.kind === 'number' ? undefined : 200} required={required}
          pattern={field.key === 'slug' ? '[a-z0-9]+(?:-[a-z0-9]+)*' : undefined} /></label>
      })}
      {lookups.isError && <p className="studio-span" role="alert">Related records could not be loaded.</p>}
      {error && <p className="studio-span" role="alert">{error}</p>}
      <div className="studio-span studio-actions">
        <Dialog.Close asChild><button type="button" className="studio-outline">Cancel</button></Dialog.Close>
        <button className="studio-button" disabled={save.isPending || uploading || lookups.isError}>{save.isPending ? 'Saving…' : uploading ? 'Uploading…' : 'Save record'}</button>
      </div>
    </form>
  </>
}

function ResourceTable({ actor, resource }: { actor: string; resource: Resource }) {
  const [page, setPage] = useState(0)
  const [editor, setEditor] = useState<Row | null | undefined>(undefined)
  const [testCampaign, setTestCampaign] = useState<Row | null>(null)
  const [status, setStatus] = useState('')
  const opener = useRef<HTMLButtonElement | null>(null)
  const testOpener = useRef<HTMLButtonElement | null>(null)
  const testRequest = useRef('')
  const lookup = useQuery({
    queryKey: ['studio-product-labels', actor], enabled: resource.columns.some((column) => column.key === 'product_id'),
    queryFn: async () => {
      const { data, error } = await client().from('products').select('id,name').limit(500)
      if (error) throw error
      return Object.fromEntries((data as Lookup[]).map((entry) => [entry.id, entry.name]))
    },
  })
  const result = useQuery({
    queryKey: ['studio-rows', actor, resource.label, page],
    queryFn: async () => {
      const fields = Array.from(new Set(['id', ...resource.columns.map((column) => column.key),
        ...resource.fields.map((field) => field.key), ...resource.readExtra ?? []]))
      const query = client().from(resource.table).select(fields.join(','), { count: 'exact' })
      if (resource.lowStock) query.lte('stock', 3).order('stock')
      const { data, error, count } = await query.order('created_at', { ascending: false }).range(page * pageSize, (page + 1) * pageSize - 1)
      if (error) throw error
      return { rows: data as unknown as Row[], count: count ?? 0 }
    },
  })
  const send = useMutation({
    mutationFn: async (campaign: Row) => {
      const result = await client().functions.invoke('campaign-test', { body: { campaignId: campaign.id, requestId: testRequest.current } })
      if (result.error || !result.data?.success) throw result.error ?? new Error('Provider did not confirm delivery.')
    },
    onSuccess: () => { setTestCampaign(null); setStatus('Test email accepted by the delivery provider.') },
    onError: () => setStatus('The test email could not be queued. Check the test sender configuration.'),
  })
  const openEditor = (button: HTMLButtonElement, record: Row | null) => { opener.current = button; setEditor(record) }

  return <>
    <div className="studio-tools studio-table-tools">
      <p className="studio-note">{resource.lowStock ? 'Showing variants with three units or fewer.' : result.data ? `${result.data.count} records` : ''}</p>
      {resource.canCreate && <button className="studio-button" onClick={(event) => openEditor(event.currentTarget, null)}><Plus size={16} aria-hidden="true" /> New record</button>}
    </div>
    {result.isPending ? <p role="status">Loading {resource.label.toLowerCase()}…</p> : result.isError ?
      <p role="alert">Could not load records. <button className="studio-inline" onClick={() => void result.refetch()}>Retry</button></p> : result.data.rows.length ? <>
        <div className="studio-table-scroll" tabIndex={0} role="region" aria-label={`${resource.label} table`}>
          <table className="studio-table"><thead><tr>{resource.columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}
            {resource.fields.length > 0 && <th scope="col">Actions</th>}
          </tr></thead><tbody>{result.data.rows.map((row) => <tr key={row.id}>
            {resource.columns.map((column) => <td key={column.key}>{labelFor(column.key, row[column.key], lookup.data ?? {})}</td>)}
            {resource.fields.length > 0 && <td><div className="studio-row-buttons">
              <button className="studio-inline" aria-label={`Edit ${editorTitle(row, resource)}`} onClick={(event) => openEditor(event.currentTarget, row)}>Edit</button>
              {resource.table === 'email_campaigns' && <button className="studio-inline" onClick={(event) => {
                testOpener.current = event.currentTarget
                testRequest.current = crypto.randomUUID()
                setStatus('')
                setTestCampaign(row)
              }}>Send test</button>}
            </div></td>}
          </tr>)}</tbody></table>
        </div>
        {result.data.count > pageSize && <div className="studio-actions" aria-label="Page controls">
          <button className="studio-outline" disabled={!page} onClick={() => setPage((value) => value - 1)}>Previous page</button>
          <span>Page {page + 1} of {Math.ceil(result.data.count / pageSize)}</span>
          <button className="studio-outline" disabled={(page + 1) * pageSize >= result.data.count} onClick={() => setPage((value) => value + 1)}>Next page</button>
        </div>}
      </> : <p className="studio-note">No records to display.</p>}
    {status && !testCampaign && <p role="status">{status}</p>}
    <Dialog.Root open={editor !== undefined} onOpenChange={(open) => { if (!open) setEditor(undefined) }}>
      {editor !== undefined && <Dialog.Portal><Dialog.Overlay className="studio-overlay" />
        <Dialog.Content className="studio-dialog" onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus() }}>
          <div className="studio-dialog-head"><Dialog.Title>{editorTitle(editor, resource)}</Dialog.Title>
            <Dialog.Close className="studio-icon" aria-label="Close editor"><X size={20} /></Dialog.Close></div>
          <Dialog.Description>Edit the fields for this record.</Dialog.Description>
          <RecordEditor resource={resource} record={editor} actor={actor} onClose={() => setEditor(undefined)} />
        </Dialog.Content></Dialog.Portal>}
    </Dialog.Root>
    <Dialog.Root open={testCampaign !== null} onOpenChange={(open) => { if (!open && !send.isPending) setTestCampaign(null) }}>
      <Dialog.Portal><Dialog.Overlay className="studio-overlay" /><Dialog.Content className="studio-dialog" onCloseAutoFocus={(event) => {
        event.preventDefault(); testOpener.current?.focus()
      }}>
        <Dialog.Title>Send campaign test</Dialog.Title>
        <Dialog.Description>Send a single test email to the configured test recipient.</Dialog.Description>
        {status && <p role="status">{status}</p>}
        <div className="studio-actions"><Dialog.Close asChild><button disabled={send.isPending} className="studio-outline">Cancel</button></Dialog.Close>
          <button className="studio-button" disabled={send.isPending || !testCampaign} onClick={() => { if (testCampaign) send.mutate(testCampaign) }}>
            {send.isPending ? 'Sending…' : 'Send test email'}
          </button></div>
      </Dialog.Content></Dialog.Portal>
    </Dialog.Root>
  </>
}

const sections: Array<[string, string]> = [
  ['overview', 'Overview'], ...Object.entries(resources).map(([key, value]): [string, string] => [key, value.label]), ['settings', 'Settings'],
]

function Gate({ title, detail, signIn }: { title: string; detail: string; signIn?: boolean }) {
  return <main className="studio-gate" id="main-content" tabIndex={-1}>
    <span className="studio-overline">VÉLOR / Administration</span><h1>{title}</h1><p>{detail}</p>
    <div className="studio-actions">{signIn && <Link className="studio-button" to="/login?returnTo=%2Fadmin">Sign in</Link>}
      <Link className="studio-outline" to="/">Return to VÉLOR <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
  </main>
}

export function Admin() {
  const { session, loading } = useSession()
  const [parameters] = useSearchParams()
  const selected = parameters.get('section') || 'overview'
  const section = sections.some(([key]) => key === selected) ? selected : 'overview'
  const actor = session?.user.id
  const role = useQuery({
    queryKey: ['studio-role', actor], enabled: Boolean(actor && supabase), retry: false,
    queryFn: async () => {
      const { data, error } = await client().rpc('is_admin')
      if (error) throw error
      return data === true
    },
  })

  if (!supabase) return <Gate title="Administration" detail="Connect the VÉLOR Supabase project to access the studio dashboard." />
  if (loading || (actor && role.isPending)) return <Gate title="Administration" detail="Checking your session…" />
  if (!actor) return <Gate title="Sign in to the studio" detail="Administrator access requires an authorized VÉLOR account." signIn />
  if (role.isError) return <Gate title="Administration is unavailable" detail="The service could not verify your access. Try again in a moment." />
  if (!role.data) return <Gate title="Access restricted" detail="Your VÉLOR account does not have administrator access." />

  const resource = Object.hasOwn(resources, section) ? resources[section as ResourceKey] as Resource : null
  const title = sections.find(([key]) => key === section)?.[1]
  return <main className="studio" id="main-content" tabIndex={-1}>
    <aside className="studio-sidebar">
      <Link className="studio-brand" to="/">VÉLOR <ArrowUpRight size={14} aria-hidden="true" /></Link>
      <nav aria-label="Studio sections">{sections.map(([key, label]) => <Link key={key}
        to={key === 'overview' ? '/admin' : `/admin?section=${key}`} aria-current={section === key ? 'page' : undefined}>{label}</Link>)}</nav>
      <Link className="studio-customer" to="/account">My account</Link>
    </aside>
    <div className="studio-body">
      <header><span className="studio-overline">Studio administration</span><h1>{title}</h1></header>
      {resource ? <ResourceTable key={section} actor={actor} resource={resource} /> : section === 'settings' ? <>
        <dl className="studio-metrics"><div><dt>Database</dt><dd>Connected</dd></div><div><dt>Commerce</dt><dd>Demo</dd></div><div><dt>Email delivery</dt><dd>Test only</dd></div></dl>
        <p className="studio-note">Manage sign-in settings and server secrets through the connected Supabase project.</p>
      </> : <Reporting actor={actor} />}
    </div>
  </main>
}
