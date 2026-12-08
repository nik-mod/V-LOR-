import { useState } from 'react'
import { ArrowRight, ShoppingBag } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { formatPrice, useCatalog, useCollections } from './catalog'
import type { Product } from './catalog'
import {
  CatalogGrid,
  CommercePage,
  MissingEntry,
  Photo,
  QueryMessage,
  SaveButton,
  TextLink,
} from './components'
import { bagLineLimit, quantityLimit, useCommerce } from './store'

const sizeGuide = [
  ['XS', '82–85', '64–67', '89–92'],
  ['S', '86–89', '68–71', '93–96'],
  ['M', '90–95', '72–77', '97–102'],
  ['L', '96–101', '78–83', '103–108'],
  ['XL', '102–107', '84–89', '109–114'],
]

function ProductInformation({ product, catalog }: { product: Product; catalog: Product[] }) {
  const collections = useCollections()
  const addToBag = useCommerce((state) => state.addToBag)
  const bag = useCommerce((state) => state.bag)
  const colors = [...new Set(product.variants.map((variant) => variant.color))]
  const [color, setColor] = useState(colors[0] ?? '')
  const [selectedSize, setSelectedSize] = useState('')
  const [activePhoto, setActivePhoto] = useState(0)
  const [notice, setNotice] = useState('')
  const collection = collections.data?.find((entry) => entry.slug === product.collection)
  const matchingImages = product.gallery.filter((image) => !image.color || image.color === color)
  const gallery = matchingImages.length ? matchingImages : product.gallery
  const photo = gallery[activePhoto] ?? gallery[0]
  const variants = product.variants.filter((variant) => variant.color === color)
  const selectedVariant = variants.find((line) => line.size === selectedSize)
  const inBag = bag.find((line) => line.variantId === selectedVariant?.id)?.quantity ?? 0
  const available = variants.some((variant) => variant.stock > 0)
  const atLimit = selectedVariant ? inBag >= quantityLimit(selectedVariant.stock) : false
  const bagFull = bag.length >= bagLineLimit && inBag === 0
  const siteOrigin = import.meta.env.VITE_SITE_URL || window.location.origin
  const related = [
    ...catalog.filter((item) => item.slug !== product.slug && item.collection === product.collection),
    ...catalog.filter((item) => item.slug !== product.slug && item.collection !== product.collection),
  ].slice(0, 3)

  function addSelected() {
    if (!selectedVariant) {
      setNotice('Select a size to add this piece to your bag.')
      document.getElementById('piece-size')?.focus()
      return
    }
    const added = addToBag(product.slug, selectedVariant.id, selectedVariant.stock)
    setNotice(added ? 'Added to your bag.' : 'The available quantity is already in your bag.')
  }

  return (
    <CommercePage title={product.name} description={product.description} image={product.image} className="product-main">
      <nav className="commerce-breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span aria-hidden="true">/</span><Link to="/shop">Shop</Link><span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="product-layout">
        <div className="product-gallery">
          <div className="product-image">
            <Photo src={photo?.url ?? ''} alt={photo?.alt ?? ''} eager />
          </div>
          {gallery.length > 1 && (
            <div className="product-views" aria-label="Product photographs">
              {gallery.map((image, index) => (
                <button key={image.url} type="button" aria-label={`View photograph ${index + 1}`} aria-pressed={index === activePhoto} onClick={() => setActivePhoto(index)}>
                  <Photo src={image.url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="product-information">
          {collection && <TextLink to={`/collections/${collection.slug}`} className="product-collection">{collection.title}</TextLink>}
          <div className="product-title">
            <h1>{product.name}</h1>
            <SaveButton product={product} />
          </div>
          <p className="product-price">{formatPrice(product.price)}</p>
          <p className="product-description">{product.description}</p>
          <form className="product-options" onSubmit={(event) => { event.preventDefault(); addSelected() }}>
            <div className="product-selects">
              <label>
                Colour
                <select value={color} onChange={(event) => {
                  setColor(event.target.value)
                  setSelectedSize('')
                  setActivePhoto(0)
                  setNotice('')
                }} disabled={!colors.length}>
                  {colors.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
              <label>
                Size
                <select id="piece-size" value={selectedSize} onChange={(event) => {
                  setSelectedSize(event.target.value)
                  setNotice('')
                }} disabled={!available}>
                  <option value="">Choose your size</option>
                  {variants.map((variant) => (
                    <option key={variant.id} value={variant.size} disabled={variant.stock < 1}>
                      {variant.size}{variant.stock < 1 ? ' · Sold out' : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button type="submit" className="commerce-button product-add" disabled={!available || atLimit || bagFull}>
              <ShoppingBag size={17} aria-hidden="true" />
              {!available ? 'Sold out' : atLimit || bagFull ? 'Bag limit reached' : 'Add to bag'}
            </button>
            <p className="product-feedback" role="status">{notice}</p>
            {!!inBag && <TextLink to="/cart">View bag</TextLink>}
          </form>
          <div className="commerce-disclosures">
            <details>
              <summary>Fit and size guide</summary>
              <p>{product.fit}</p>
              {product.category !== 'accessories' && (
                <table>
                  <caption>Body measurements in centimetres</caption>
                  <thead><tr><th scope="col">Size</th><th scope="col">Chest</th><th scope="col">Waist</th><th scope="col">Hip</th></tr></thead>
                  <tbody>{sizeGuide.map(([size, chest, waist, hip]) => <tr key={size}><th scope="row">{size}</th><td>{chest}</td><td>{waist}</td><td>{hip}</td></tr>)}</tbody>
                </table>
              )}
            </details>
            <details><summary>Composition and care</summary><p>{product.material}</p><p>{product.care}</p></details>
            <details><summary>Shipping and returns</summary><p>Checkout is a demonstration and does not create a shipment.</p><TextLink to="/shipping-returns">Read shipping and returns</TextLink></details>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="product-related" aria-labelledby="related-title">
          <div className="commerce-section-heading">
            <h2 id="related-title">Continue exploring.</h2>
            <Link className="commerce-text-link" to="/shop">See all pieces <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <CatalogGrid products={related} />
        </section>
      )}
      <script type="application/ld+json">
        {JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Product',
              url: new URL(`/product/${product.slug}`, siteOrigin).href,
              name: product.name,
              image: product.gallery.map((entry) => new URL(entry.url, siteOrigin).href),
              description: product.description,
              material: product.material,
              brand: { '@type': 'Brand', name: 'VÉLOR' },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                ['Home', '/'],
                ['Shop', '/shop'],
                [product.name, `/product/${product.slug}`],
              ].map(([name, path], index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name,
                item: new URL(path, siteOrigin).href,
              })),
            },
          ],
        }).replace(/</g, '\\u003c')}
      </script>
    </CommercePage>
  )
}

export function ProductPage() {
  const { slug } = useParams()
  const catalog = useCatalog()
  if (catalog.isPending || catalog.isError) {
    return (
      <CommercePage title="The collection">
        <h1 className="sr-only">The collection</h1>
        <QueryMessage loading={catalog.isPending} onRetry={() => void catalog.refetch()} />
      </CommercePage>
    )
  }
  const product = catalog.data.find((entry) => entry.slug === slug)
  if (!product) return <MissingEntry kind="piece" to="/shop" />
  return <ProductInformation key={product.slug} product={product} catalog={catalog.data} />
}
