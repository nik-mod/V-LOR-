import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from '../lib/supabase'

type Ranking = { name: string; units: number; total_cents: number }
type Report = {
  orders: number
  total_cents: number
  new_subscribers: number
  unsubscribed: number
  products: Ranking[]
  collections: Ranking[]
  events: Record<string, number | undefined>
  days: Array<{ date: string; orders: number; total_cents: number; new_subscribers: number }>
}

export const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
const percent = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 })
const dateString = (date: Date) => date.toISOString().slice(0, 10)

function RankingTable({ title, lines }: { title: string; lines: Ranking[] }) {
  return <section className="studio-stat-section">
    <h3>{title}</h3>
    {lines.length > 0 ? <table className="studio-table"><thead><tr><th scope="col">Name</th><th scope="col">Units</th><th scope="col">Demo total</th></tr></thead>
      <tbody>{lines.map((line) => <tr key={line.name}><td>{line.name}</td><td>{line.units}</td><td>{euro.format(line.total_cents / 100)}</td></tr>)}</tbody>
    </table> : <p className="studio-note">No orders in this range.</p>}
  </section>
}

export function Reporting({ actor }: { actor: string }) {
  const [start, setStart] = useState(() => dateString(new Date(Date.now() - 29 * 86400000)))
  const [end, setEnd] = useState(() => dateString(new Date()))
  const [campaign, setCampaign] = useState('')
  const invalid = !start || !end || start > end || Date.parse(end) - Date.parse(start) > 366 * 86400000
  const campaigns = useQuery({
    queryKey: ['studio-campaign-list', actor],
    queryFn: async () => {
      if (!supabase) throw new Error('Service is unavailable.')
      const result = await supabase.from('email_campaigns').select('id,name').order('name')
      if (result.error) throw result.error
      return result.data as Array<{ id: string; name: string }>
    },
  })
  const result = useQuery({
    queryKey: ['studio-report', actor, start, end, campaign],
    enabled: !invalid,
    queryFn: async () => {
      if (!supabase) throw new Error('Service is unavailable.')
      const { data, error } = await supabase.rpc('admin_report', { date_from: start, date_to: end, selected_campaign: campaign || null })
      if (error) throw error
      return data as Report
    },
  })
  const report = result.data
  const sent = report?.events['email.sent'] ?? report?.events['request.accepted']
  const delivered = report?.events['email.delivered']
  const rate = (numerator: number | undefined, denominator: number | undefined) =>
    numerator === undefined || !denominator ? 'Unavailable' : percent.format(numerator / denominator)

  return <>
    <div className="studio-tools">
      <label>From <input type="date" value={start} onChange={(event) => setStart(event.target.value)} /></label>
      <label>To <input type="date" value={end} onChange={(event) => setEnd(event.target.value)} /></label>
      <label>Email campaign <select value={campaign} onChange={(event) => setCampaign(event.target.value)}>
        <option value="">All campaigns</option>{campaigns.data?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
    </div>
    {invalid ? <p role="alert">Choose a date range up to one year.</p> : result.isError ?
      <p role="alert">Reporting is unavailable. <button className="studio-inline" onClick={() => void result.refetch()}>Retry</button></p> : !report ?
        <p role="status">Loading reporting…</p> : <>
          <dl className="studio-metrics">
            <div><dt>Demo orders</dt><dd>{report.orders}</dd></div>
            <div><dt>Demo sales</dt><dd>{euro.format(report.total_cents / 100)}</dd></div>
            <div><dt>Average demo order</dt><dd>{report.orders ? euro.format(report.total_cents / report.orders / 100) : '—'}</dd></div>
            <div><dt>New subscriptions</dt><dd>{report.new_subscribers}</dd></div>
          </dl>
          <section className="studio-stat-section">
            <h3>Orders and subscriber activity</h3>
            {report.orders || report.new_subscribers ? <>
              <div className="studio-chart" aria-hidden="true"><ResponsiveContainer width="100%" height={260} minWidth={0}>
                <LineChart data={report.days} margin={{ left: 4, right: 14, top: 14, bottom: 5 }}>
                  <CartesianGrid stroke="#cfc2b8" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(date: string) => date.slice(5)} minTickGap={36} />
                  <YAxis allowDecimals={false} width={36} />
                  <Tooltip />
                  <Line type="monotone" dataKey="orders" name="Demo orders" stroke="#971426" strokeWidth={2} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="new_subscribers" name="New subscriptions" stroke="#44212a" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer></div>
              <details><summary>View daily values</summary><table className="studio-table">
                <thead><tr><th scope="col">Date (UTC)</th><th scope="col">Demo orders</th><th scope="col">New subscriptions</th></tr></thead>
                <tbody>{report.days.map((day) => <tr key={day.date}><td>{day.date}</td><td>{day.orders}</td><td>{day.new_subscribers}</td></tr>)}</tbody>
              </table></details>
            </> : <p className="studio-note">No activity in this range.</p>}
          </section>
          <RankingTable title="Products" lines={report.products} />
          <RankingTable title="Collections" lines={report.collections} />
          <section className="studio-stat-section"><h3>Email delivery and opt-outs</h3>
            <dl className="studio-metrics studio-metrics-small">
              <div><dt>Test emails accepted</dt><dd>{sent ?? 'Unavailable'}</dd></div>
              <div><dt>Delivered</dt><dd>{delivered ?? 'Unavailable'}</dd></div>
              <div><dt>Delivery failures</dt><dd>{report.events['email.failed'] ?? 'Unavailable'}</dd></div>
              <div><dt>Bounce rate</dt><dd>{rate(report.events['email.bounced'], sent)}</dd></div>
              <div><dt>Click rate</dt><dd>{rate(report.events['email.clicked'], delivered)}</dd></div>
              <div><dt>Approximate open rate</dt><dd>{rate(report.events['email.opened'], delivered)}</dd></div>
              <div><dt>Unsubscribed (all lists)</dt><dd>{report.unsubscribed}</dd></div>
            </dl>
          </section>
        </>}
  </>
}
