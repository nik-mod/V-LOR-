type Field = { key: string; label: string; kind?: 'text' | 'number' | 'checkbox' | 'textarea' | 'paragraphs' | 'select' | 'lookup' | 'image'; optional?: boolean; options?: string[]; source?: 'collections' | 'categories' | 'products' }

export type Resource = {
  table: string
  label: string
  columns: Array<{ key: string; label: string }>
  fields: Field[]
  readExtra?: string[]
  canCreate?: boolean
  lowStock?: boolean
}

const text = (key: string, label: string, optional = false): Field => ({ key, label, optional })
const long = (key: string, label: string, optional = false): Field => ({ key, label, optional, kind: 'textarea' })
const published: Field = { key: 'published', label: 'Published', kind: 'checkbox' }
const image: Field = { key: 'image_url', label: 'Image address', kind: 'image', optional: true }
const archive = (label: string, options: string[]): Field[] => [{ key: 'status', label, kind: 'select', options }]

const variants: Resource = {
  table: 'product_variants', label: 'Variants', canCreate: true,
  columns: [text('sku', 'SKU'), text('product_id', 'Product'), text('size', 'Size'), text('color', 'Color'), text('stock', 'Units'), published],
  fields: [
    { key: 'product_id', label: 'Product', kind: 'lookup', source: 'products' },
    text('sku', 'SKU'), text('size', 'Size'), text('color', 'Color'),
    { key: 'stock', label: 'Stock', kind: 'number' }, published,
  ],
}

export const resources = {
  products: {
    table: 'products', label: 'Products', canCreate: true,
    columns: [text('name', 'Name'), text('slug', 'Slug'), text('price_cents', 'Price'), published],
    fields: [
      text('name', 'Name'), text('slug', 'Slug'),
      { key: 'collection_id', label: 'Collection', kind: 'lookup', source: 'collections' },
      { key: 'category_id', label: 'Category', kind: 'lookup', source: 'categories' },
      { key: 'price_cents', label: 'Price in EUR cents', kind: 'number' },
      long('description', 'Description'), text('material', 'Material'), long('care', 'Care'), long('fit', 'Fit'),
      { key: 'featured', label: 'Featured', kind: 'checkbox' }, published,
    ],
  },
  collections: {
    table: 'collections', label: 'Collections', canCreate: true,
    columns: [text('name', 'Name'), text('chapter', 'Chapter'), text('season', 'Season'), published],
    fields: [text('name', 'Name'), text('slug', 'Slug'), text('chapter', 'Chapter'), text('season', 'Season'),
      text('intro', 'Opening line'), long('description', 'Description'), image, text('image_alt', 'Image description', true), published],
  },
  categories: {
    table: 'categories', label: 'Categories', canCreate: true,
    columns: [text('name', 'Name'), text('slug', 'Slug'), published],
    fields: [text('name', 'Name'), text('slug', 'Slug'), published],
  },
  variants,
  inventory: { ...variants, label: 'Inventory', canCreate: false, lowStock: true, fields: [{ key: 'stock', label: 'Stock', kind: 'number' }] },
  images: {
    table: 'product_images', label: 'Product images', canCreate: true,
    columns: [text('product_id', 'Product'), text('alt', 'Image description'), text('sort_order', 'Position')],
    fields: [
      { key: 'product_id', label: 'Product', kind: 'lookup', source: 'products' },
      { key: 'url', label: 'Image address', kind: 'image' }, text('alt', 'Image description'),
      text('color', 'Color', true), { key: 'sort_order', label: 'Position', kind: 'number' },
    ],
  },
  orders: {
    table: 'orders', label: 'Demo orders', readExtra: ['order_items(name,size,color,quantity,unit_price_cents)'],
    columns: [text('id', 'Order'), text('total_cents', 'Total'), text('status', 'Status'), text('created_at', 'Placed')],
    fields: archive('Status', ['placed', 'processing', 'shipped', 'cancelled']),
  },
  customers: {
    table: 'profiles', label: 'Customers',
    columns: [text('display_name', 'Name'), text('id', 'Customer ID'), text('created_at', 'Joined')],
    fields: [text('display_name', 'Display name', true)],
  },
  journal: {
    table: 'journal_articles', label: 'Journal', canCreate: true,
    columns: [text('title', 'Title'), text('category', 'Category'), text('published_at', 'Publication date'), published],
    fields: [text('title', 'Title'), text('slug', 'Slug'), text('category', 'Category'), long('excerpt', 'Excerpt'),
      { key: 'body', label: 'Body (blank line between paragraphs)', kind: 'paragraphs' }, image, text('image_alt', 'Image description', true), published],
  },
  subscribers: {
    table: 'newsletter_subscribers', label: 'Subscribers',
    columns: [text('email', 'Email'), text('status', 'Status'), text('consent_at', 'Consent recorded'), text('test_mode', 'Test record')], fields: [],
  },
  campaigns: {
    table: 'email_campaigns', label: 'Email campaigns', canCreate: true,
    columns: [text('name', 'Name'), text('subject', 'Subject'), text('created_at', 'Created')],
    fields: [text('name', 'Campaign name'), text('subject', 'Email subject'), long('body', 'Email body')],
  },
  messages: {
    table: 'contact_messages', label: 'Contact messages', readExtra: ['message'],
    columns: [text('name', 'Name'), text('email', 'Email'), text('subject', 'Subject'), text('status', 'Status')],
    fields: archive('Status', ['new', 'read', 'resolved']),
  },
} satisfies Record<string, Resource>

export type ResourceKey = keyof typeof resources
