import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useCatalog, useCategories, useCollections } from './catalog'
import type { Product } from './catalog'
import { CatalogGrid, CommercePage, PageHeading, QueryMessage, StatusPanel } from './components'

const sorts = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-low', label: 'Price, low to high' },
  { value: 'price-high', label: 'Price, high to low' },
  { value: 'name', label: 'Name, A to Z' },
]

function matchesFilters(product: Product, params: URLSearchParams) {
  const searchTerms = (params.get('search') ?? '').trim().toLowerCase().split(/\s+/)
  const category = params.get('category')
  const collection = params.get('collection')
  const color = params.get('color')
  const size = params.get('size')
  const maxPrice = Number(params.get('max'))
  const searchedText = [product.name, product.description, product.material, product.category, ...product.variants.map((variant) => variant.color)].join(' ').toLowerCase()
  return searchTerms.every((term) => searchedText.includes(term))
    && (!category || product.category === category)
    && (!collection || product.collection === collection)
    && (!maxPrice || product.price <= maxPrice * 100)
    && ((!color && !size) || product.variants.some((variant) =>
      variant.stock > 0 && (!color || variant.color === color) && (!size || variant.size === size),
    ))
}

function compareProducts(left: Product, right: Product, sort: string | null) {
  switch (sort) {
    case 'price-low': return left.price - right.price
    case 'price-high': return right.price - left.price
    case 'name': return left.name.localeCompare(right.name)
    default: return Number(right.featured) - Number(left.featured)
  }
}

export function Shop() {
  const [params, setParams] = useSearchParams()
  const catalog = useCatalog()
  const categories = useCategories()
  const collections = useCollections()
  const products = catalog.data ?? []
  const colors = [...new Set(products.flatMap((product) => product.variants.map((variant) => variant.color)))].sort()
  const sizes = [...new Set(products.flatMap((product) => product.variants.map((variant) => variant.size)))]
  const results = products
    .filter((product) => matchesFilters(product, params))
    .sort((left, right) => compareProducts(left, right, params.get('sort')))
  const activeFilters = [...params.keys()].some((key) => key !== 'sort')

  function updateFilter(name: string, value: string) {
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      if (value) next.set(name, value)
      else next.delete(name)
      return next
    }, { replace: true, preventScrollReset: true })
  }

  return (
    <CommercePage title="Shop the collection">
      <PageHeading label="Autumn / Winter 2026" title="Shop the collection." summary="Sculptural tailoring, eveningwear and pieces designed to move." />
      <section className="catalog-tools" aria-label="Filter the collection">
        <label className="catalog-search">
          <Search size={17} aria-hidden="true" />
          <span className="sr-only">Search garments</span>
          <input
            type="search"
            placeholder="Search garments"
            value={params.get('search') ?? ''}
            onChange={(event) => updateFilter('search', event.target.value)}
          />
        </label>
        <label>
          Collection
          <select value={params.get('collection') ?? ''} onChange={(event) => updateFilter('collection', event.target.value)}>
            <option value="">All collections</option>
            {collections.data?.map(({ slug, title }) => <option key={slug} value={slug}>{title}</option>)}
          </select>
        </label>
        <label>
          Category
          <select value={params.get('category') ?? ''} onChange={(event) => updateFilter('category', event.target.value)}>
            <option value="">All categories</option>
            {categories.data?.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </label>
        <label>
          Size
          <select value={params.get('size') ?? ''} onChange={(event) => updateFilter('size', event.target.value)}>
            <option value="">All sizes</option>
            {sizes.map((size) => <option key={size}>{size}</option>)}
          </select>
        </label>
        <label>
          Colour
          <select value={params.get('color') ?? ''} onChange={(event) => updateFilter('color', event.target.value)}>
            <option value="">All colours</option>
            {colors.map((color) => <option key={color}>{color}</option>)}
          </select>
        </label>
        <label>
          Price (USD)
          <input
            type="number"
            step="1"
            min="0"
            placeholder="No maximum"
            aria-label="Maximum price in US dollars"
            value={params.get('max') ?? ''}
            onChange={(event) => updateFilter('max', event.target.value)}
          />
        </label>
        <label>
          Sort by
          <select value={params.get('sort') ?? 'featured'} onChange={(event) => updateFilter('sort', event.target.value)}>
            {sorts.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </section>
      {(catalog.isPending || catalog.isError) ? <QueryMessage loading={catalog.isPending} onRetry={() => void catalog.refetch()} /> : (
        <>
          <div className="catalog-results">
            <p role="status">{results.length} {results.length === 1 ? 'piece' : 'pieces'}</p>
            {activeFilters && <button type="button" className="commerce-link-button" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>Clear filters</button>}
          </div>
          {results.length ? <CatalogGrid products={results} /> : (
            <StatusPanel heading="No pieces found."><p>Try another search or remove a filter.</p></StatusPanel>
          )}
        </>
      )}
    </CommercePage>
  )
}
