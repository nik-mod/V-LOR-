import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import {
  categories,
  collections,
  journal,
  products,
  type Article,
  type Collection,
  type Product,
} from './seed'

export { categories, collections, journal, products } from './seed'
export type { Article, Collection, Product, Variant } from './seed'

type ProductRow = {
  slug: string
  name: string
  description: string
  material: string | null
  care: string | null
  fit: string | null
  price_cents: number
  featured: boolean
  collections: { slug: string } | null
  categories: { slug: string } | null
  product_images: { url: string; alt: string; color: string | null; sort_order: number }[]
  product_variants: { id: string; sku: string; size: string; color: string; stock: number }[]
}

type CollectionRow = {
  slug: string
  name: string
  season: string
  chapter: string
  intro: string
  description: string
  image_url: string | null
  image_alt: string | null
}

type JournalRow = {
  slug: string
  title: string
  category: string
  published_at: string | null
  excerpt: string
  image_url: string | null
  image_alt: string | null
  body: string[]
}

const formatter = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  style: 'currency',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatPrice(cents: number) {
  return formatter.format(cents / 100)
}

async function fetchCatalog(): Promise<Product[]> {
  if (!supabase) return products
  const { data, error } = await supabase.from('products')
    .select('slug,name,description,material,care,fit,price_cents,featured,collections(slug),categories(slug),product_images(url,alt,color,sort_order),product_variants(id,sku,size,color,stock)')
    .eq('published', true)
    .eq('product_variants.published', true)
    .order('name')
    .returns<ProductRow[]>()
  if (error) throw error

  return (data ?? []).map((row) => {
    const gallery = [...row.product_images]
      .sort((left, right) => left.sort_order - right.sort_order)
      .map(({ url, alt, color }) => ({ url, alt, color: color ?? undefined }))
    return {
      slug: row.slug,
      name: row.name,
      description: row.description,
      material: row.material ?? '',
      care: row.care ?? '',
      fit: row.fit ?? '',
      price: row.price_cents,
      featured: row.featured,
      collection: row.collections?.slug ?? '',
      category: row.categories?.slug ?? '',
      image: gallery[0]?.url ?? '',
      alt: gallery[0]?.alt ?? '',
      gallery,
      variants: row.product_variants,
    }
  })
}

async function fetchCollections(): Promise<Collection[]> {
  if (!supabase) return collections
  const { data, error } = await supabase.from('collections')
    .select('slug,name,chapter,season,intro,description,image_url,image_alt')
    .eq('published', true)
    .order('chapter')
    .returns<CollectionRow[]>()
  if (error) throw error

  return (data ?? []).map((row) => ({
    slug: row.slug,
    title: row.name,
    chapter: row.chapter,
    season: row.season,
    intro: row.intro,
    description: row.description,
    image: row.image_url ?? '',
    alt: row.image_alt ?? '',
  }))
}

async function fetchJournal(): Promise<Article[]> {
  if (!supabase) return journal
  const { data, error } = await supabase.from('journal_articles')
    .select('slug,title,category,published_at,excerpt,image_url,image_alt,body')
    .eq('published', true)
    .order('published_at', { ascending: false })
    .returns<JournalRow[]>()
  if (error) throw error

  return (data ?? []).map((row) => ({
    slug: row.slug,
    title: row.title,
    category: row.category,
    date: row.published_at ?? '',
    excerpt: row.excerpt,
    image: row.image_url ?? '',
    alt: row.image_alt ?? '',
    paragraphs: row.body,
  }))
}

async function fetchCategories() {
  if (!supabase) return categories
  const { data, error } = await supabase.from('categories')
    .select('slug,name')
    .eq('published', true)
    .order('name')
    .returns<typeof categories>()
  if (error) throw error
  return data ?? []
}

export function useCatalog() {
  return useQuery({ queryKey: ['catalog'], queryFn: fetchCatalog })
}

export function useCollections() {
  return useQuery({ queryKey: ['collections'], queryFn: fetchCollections })
}

export function useJournal() {
  return useQuery({ queryKey: ['journal'], queryFn: fetchJournal })
}

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: fetchCategories })
}
