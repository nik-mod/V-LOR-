import { useRef, useState } from 'react'
import { ArrowRight, Minus, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { formatPrice, useCatalog } from './catalog'
import type { Product } from './catalog'
import { CatalogGrid, CommercePage, PageHeading, Photo, QueryMessage, StatusPanel, TextLink } from './components'
import { quantityLimit, useCommerce } from './store'
import type { BagLine } from './store'

type Receipt = { id: string; totalCents: number; accountOrder: boolean }

function resolveBag(bag: BagLine[], products: Product[]) {
  return bag.map((line) => {
    const product = products.find((item) => item.slug === line.productSlug)
    const variant = product?.variants.find((item) => item.id === line.variantId)
    const quantityInStock = variant ? quantityLimit(variant.stock) : 0
    const purchasable = !!(product && variant && Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= quantityInStock)
    return { line, product, variant, purchasable, quantityInStock }
  })
}

export function Wishlist() {
  const catalog = useCatalog()
  const saved = useCommerce((state) => state.wishlist)
  const products = (catalog.data ?? []).filter((product) => saved.includes(product.slug))
  return (
    <CommercePage title="Wishlist">
      <PageHeading label="Your edit" title="Wishlist." />
      {(catalog.isPending || catalog.isError)
        ? <QueryMessage loading={catalog.isPending} onRetry={() => void catalog.refetch()} />
        : products.length
          ? <CatalogGrid products={products} />
          : <StatusPanel heading="Your wishlist is empty." action={<TextLink to="/shop">Explore the collection</TextLink>}><p>Save pieces to return to them later.</p></StatusPanel>}
    </CommercePage>
  )
}

export function Cart() {
  const catalog = useCatalog()
  const bag = useCommerce((state) => state.bag)
  const setQuantity = useCommerce((state) => state.setQuantity)
  const remove = useCommerce((state) => state.removeFromBag)
  const lines = resolveBag(bag, catalog.data ?? [])
  const subtotal = lines.reduce((sum, { line, product, purchasable }) => sum + (purchasable ? (product?.price ?? 0) * line.quantity : 0), 0)
  const allAvailable = lines.every(({ purchasable }) => purchasable)

  return (
    <CommercePage title="Shopping bag">
      <PageHeading label="Your edit" title="Shopping bag." />
      {(catalog.isPending || catalog.isError) ? <QueryMessage loading={catalog.isPending} onRetry={() => void catalog.refetch()} /> : !lines.length ? (
        <StatusPanel heading="Your bag is empty." action={<TextLink to="/shop">Explore the collection</TextLink>} />
      ) : (
        <div className="bag-layout">
          <ul className="bag-lines">
            {lines.map(({ line, product, variant, purchasable, quantityInStock }) => (
              <li className="bag-line" key={line.variantId}>
                {product && <Link to={`/product/${product.slug}`} className="bag-image" aria-label={product.name}>
                  <Photo src={product.image} alt="" />
                </Link>}
                <div className="bag-item">
                  {product ? <Link to={`/product/${product.slug}`}><h2>{product.name}</h2></Link> : <h2>Unavailable piece</h2>}
                  {variant && <p>{variant.color} · {variant.size}</p>}
                  {!purchasable && <p className="bag-unavailable">{quantityInStock > 0 ? `Only ${quantityInStock} available.` : 'This selection is no longer available.'}</p>}
                  {variant && quantityInStock > 0 && (
                    <div className="bag-quantity">
                      <button type="button" aria-label={`Decrease quantity of ${product?.name ?? 'piece'}`} disabled={line.quantity <= 1} onClick={() => setQuantity(line.variantId, Math.min(line.quantity - 1, quantityInStock), variant.stock)}><Minus size={15} aria-hidden="true" /></button>
                      <span aria-live="polite">{line.quantity}</span>
                      <button type="button" aria-label={`Increase quantity of ${product?.name ?? 'piece'}`} disabled={line.quantity >= quantityInStock} onClick={() => setQuantity(line.variantId, line.quantity + 1, variant.stock)}><Plus size={15} aria-hidden="true" /></button>
                    </div>
                  )}
                  <button className="commerce-link-button bag-remove" type="button" onClick={() => remove(line.variantId)}>Remove</button>
                </div>
                {product && purchasable && <p className="bag-line-total">{formatPrice(product.price * line.quantity)}</p>}
              </li>
            ))}
          </ul>
          <aside className="bag-summary" aria-label="Order summary">
            <p className="commerce-kicker">Order summary</p>
            <div><span>Subtotal</span><strong>{formatPrice(subtotal)} USD</strong></div>
            <p>Demonstration checkout. No payment details are needed.</p>
            {allAvailable
              ? <Link className="commerce-button" to="/checkout">Continue to checkout <ArrowRight size={17} aria-hidden="true" /></Link>
              : <p role="status">Update unavailable selections before continuing.</p>}
            <TextLink to="/shop">Continue shopping</TextLink>
          </aside>
        </div>
      )}
    </CommercePage>
  )
}

export function Checkout() {
  const catalog = useCatalog()
  const bag = useCommerce((state) => state.bag)
  const beginCheckout = useCommerce((state) => state.beginCheckout)
  const completeCheckout = useCommerce((state) => state.completeCheckout)
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const lines = resolveBag(bag, catalog.data ?? [])
  const valid = lines.length > 0 && lines.every(({ purchasable }) => purchasable)
  const subtotal = lines.reduce((sum, { line, product }) => sum + (product?.price ?? 0) * line.quantity, 0)

  async function submitDemo() {
    if (!valid || submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      const requestId = beginCheckout()
      const session = supabase ? await supabase.auth.getSession() : null
      if (session?.error) throw session.error
      if (supabase && session?.data.session) {
        const { data, error: orderError } = await supabase.rpc('place_demo_order', {
          items: lines.map(({ line }) => ({ variant_id: line.variantId, quantity: line.quantity })),
          request_id: requestId,
        })
        if (orderError) throw orderError
        if (!data || typeof data !== 'object' || !('id' in data) || !('total_cents' in data)
          || typeof data.id !== 'string' || typeof data.total_cents !== 'number') {
          throw new Error('Invalid order confirmation')
        }
        setReceipt({ id: data.id, totalCents: data.total_cents, accountOrder: true })
      } else {
        setReceipt({ id: requestId, totalCents: subtotal, accountOrder: false })
      }
      completeCheckout(requestId)
    } catch {
      setError('We could not confirm the order. Check your connection or return to the bag to review availability.')
      void catalog.refetch()
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <CommercePage title="Demonstration checkout">
      <PageHeading label="VÉLOR" title="Demonstration checkout." summary="Review your selection and see an order confirmation without making a payment." />
      {receipt ? (
        <StatusPanel heading="Demo order complete." action={<TextLink to={receipt.accountOrder ? '/account/orders' : '/shop'}>{receipt.accountOrder ? 'View order history' : 'Continue exploring'}</TextLink>}>
          <p role="status">Reference {receipt.id.slice(0, 8).toUpperCase()} · {formatPrice(receipt.totalCents)} USD</p>
          <p>{receipt.accountOrder ? 'Your demo order appears in your account.' : 'This guest demonstration is recorded for this visit only.'}</p>
        </StatusPanel>
      ) : catalog.isPending || catalog.isError ? <QueryMessage loading={catalog.isPending} onRetry={() => void catalog.refetch()} />
        : !valid ? <StatusPanel heading="Review your shopping bag." action={<TextLink to="/cart">Return to bag</TextLink>} />
          : <div className="bag-layout">
            <section className="checkout-order" aria-labelledby="checkout-order">
              <h2 id="checkout-order">Your selection</h2>
              <ul>
                {lines.map(({ line, product, variant }) => (
                  <li key={line.variantId}>
                    <div><strong>{product?.name}</strong><p>{variant?.color} · {variant?.size} · Quantity {line.quantity}</p></div>
                    <span>{formatPrice((product?.price ?? 0) * line.quantity)}</span>
                  </li>
                ))}
              </ul>
              <TextLink to="/cart">Edit shopping bag</TextLink>
            </section>
            <aside className="bag-summary" aria-label="Demo order total">
              <p className="commerce-kicker">Order summary</p>
              <div><span>Demo total</span><strong>{formatPrice(subtotal)} USD</strong></div>
              <p>No payment is collected and no shipment is created.</p>
              <button className="commerce-button" type="button" onClick={() => void submitDemo()} disabled={busy}>{busy ? 'Confirming order…' : 'Place demo order'}</button>
              {error && <p role="alert">{error}</p>}
            </aside>
          </div>}
    </CommercePage>
  )
}
