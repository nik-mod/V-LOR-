import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUpRight, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPrice } from './catalog'
import type { Product } from './catalog'
import { useCommerce } from './store'
import './commerce.css'

export function CommercePage({ title, description, image, children, className = '' }: {
  title: string
  description?: string
  image?: string
  children: ReactNode
  className?: string
}) {
  useEffect(() => {
    document.title = `VÉLOR — ${title}`
    const tags = [
      ['meta[property="og:title"]', document.title],
      ['meta[name="description"]', description],
      ['meta[property="og:description"]', description],
      ['meta[property="og:image"]', image && new URL(image, import.meta.env.VITE_SITE_URL || window.location.origin).href],
    ] as const
    for (const [selector, value] of tags) {
      const tag = document.head.querySelector<HTMLMetaElement>(selector)
      if (tag && value) tag.content = value
    }
  }, [title, description, image])

  return <main id="main-content" tabIndex={-1} className={`commerce-main ${className}`}>{children}</main>
}

export function PageHeading({ label, title, summary, children }: {
  label: string
  title: string
  summary?: string
  children?: ReactNode
}) {
  return (
    <header className="commerce-heading">
      <div>
        <p className="commerce-kicker">{label}</p>
        <h1>{title}</h1>
      </div>
      {summary && <p className="commerce-summary">{summary}</p>}
      {children}
    </header>
  )
}

export function StatusPanel({ heading, children, action }: {
  heading: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <section className="commerce-status">
      <h2>{heading}</h2>
      {children && <div>{children}</div>}
      {action}
    </section>
  )
}

export function TextLink({ to, children, className = '' }: {
  to: string
  children: ReactNode
  className?: string
}) {
  return <Link to={to} className={`commerce-text-link ${className}`}>{children}<ArrowUpRight size={16} aria-hidden="true" /></Link>
}

export function Photo({ src, alt, className = '', eager = false }: {
  src: string
  alt: string
  className?: string
  eager?: boolean
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null)
  if (!src || failedSource === src) {
    return <span className={`commerce-missing-photo ${className}`} aria-hidden="true">V</span>
  }
  return <img className={className} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedSource(src)} />
}

export function SaveButton({ product, className = '' }: { product: Product; className?: string }) {
  const saved = useCommerce((state) => state.wishlist.includes(product.slug))
  const toggleWishlist = useCommerce((state) => state.toggleWishlist)

  return (
    <button
      type="button"
      className={`commerce-save ${className}`}
      aria-label={`Save ${product.name}`}
      aria-pressed={saved}
      onClick={() => toggleWishlist(product.slug)}
    >
      <Heart size={19} strokeWidth={1.4} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )
}

export function ProductCard({ product, eager }: { product: Product; eager?: boolean }) {
  return (
    <article className="catalog-card">
      <Link className="catalog-card-link" to={`/product/${product.slug}`}>
        <div className="catalog-card-image">
          <Photo src={product.image} alt={product.alt} eager={eager} />
          {product.gallery[1] && <Photo src={product.gallery[1].url} alt="" className="catalog-card-alternate" />}
        </div>
        <div className="catalog-card-caption">
          <h2>{product.name}</h2>
          <span>{formatPrice(product.price)}</span>
        </div>
      </Link>
      <SaveButton product={product} />
    </article>
  )
}

export function CatalogGrid({ products }: { products: Product[] }) {
  return (
    <div className="catalog-grid">
      {products.map((product, index) => <ProductCard key={product.slug} product={product} eager={index < 3} />)}
    </div>
  )
}

export function QueryMessage({ loading, onRetry }: { loading: boolean; onRetry: () => void }) {
  return loading
    ? <p className="commerce-loading" role="status">Loading the collection…</p>
    : (
      <StatusPanel heading="The collection could not be loaded" action={<button className="commerce-button" type="button" onClick={onRetry}>Try again</button>}>
        <p>Check your connection and try again.</p>
      </StatusPanel>
    )
}

export function MissingEntry({ kind, to }: { kind: string; to: string }) {
  return (
    <CommercePage title="Page unavailable">
      <PageHeading label="VÉLOR" title={`This ${kind} is unavailable.`} />
      <TextLink to={to}>Continue exploring</TextLink>
    </CommercePage>
  )
}
