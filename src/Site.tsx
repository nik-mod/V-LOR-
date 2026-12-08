import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { SiteFooter, SiteHeader } from './App'
import { Home } from './Home'
import { pageMeta } from './routeMetadata'

const Shop = lazy(async () => ({ default: (await import('./commerce/Shop')).Shop }))
const Collections = lazy(async () => ({ default: (await import('./commerce/Editorial')).Collections }))
const CollectionPage = lazy(async () => ({ default: (await import('./commerce/Editorial')).CollectionPage }))
const ProductPage = lazy(async () => ({ default: (await import('./commerce/ProductPage')).ProductPage }))
const Wishlist = lazy(async () => ({ default: (await import('./commerce/Bag')).Wishlist }))
const Cart = lazy(async () => ({ default: (await import('./commerce/Bag')).Cart }))
const Checkout = lazy(async () => ({ default: (await import('./commerce/Bag')).Checkout }))
const Lookbook = lazy(async () => ({ default: (await import('./commerce/Editorial')).Lookbook }))
const About = lazy(async () => ({ default: (await import('./commerce/Editorial')).About }))
const Journal = lazy(async () => ({ default: (await import('./commerce/Editorial')).Journal }))
const JournalArticle = lazy(async () => ({ default: (await import('./commerce/Editorial')).JournalArticle }))
const Contact = lazy(async () => ({ default: (await import('./Customer')).Contact }))
const AccountForm = lazy(async () => ({ default: (await import('./Customer')).AccountForm }))
const Account = lazy(async () => ({ default: (await import('./Customer')).Account }))
const PolicyPage = lazy(async () => ({ default: (await import('./Customer')).PolicyPage }))
const NewsletterPreferences = lazy(async () => ({ default: (await import('./Customer')).NewsletterPreferences }))
const NotFound = lazy(async () => ({ default: (await import('./Customer')).NotFound }))
const Admin = lazy(async () => ({ default: (await import('./admin/Admin')).Admin }))



const privatePage = /^\/(?:account|login|register|forgot-password|reset-password|wishlist|cart|checkout|admin|newsletter)(?:\/|$)/
const detailPage = /^\/(?:product|collections|journal)\/[^/]+$/

function setMeta(key: 'name' | 'property', name: string, value: string) {
  const existing = document.head.querySelector<HTMLMetaElement>(`meta[${key}="${name}"]`)
  const tag = existing ?? document.createElement('meta')
  tag.setAttribute(key, name)
  tag.content = value
  if (!existing) document.head.append(tag)
}

function RouteEffects() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    const metadata = pageMeta[pathname]
    const title = metadata?.[0] ?? (detailPage.test(pathname) ? 'Autumn/Winter 2026' : 'Page not found')
    const description = metadata?.[1] ?? pageMeta['/'][1]
    document.title = `VÉLOR — ${title}`
    setMeta('name', 'description', description)
    setMeta('property', 'og:title', document.title)
    setMeta('property', 'og:description', description)
    setMeta('name', 'robots', !import.meta.env.VITE_SITE_URL || privatePage.test(pathname) || (!metadata && !detailPage.test(pathname)) ? 'noindex, nofollow' : 'index, follow')
    const siteUrl = import.meta.env.VITE_SITE_URL || window.location.origin
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.createElement('link')
    canonical.rel = 'canonical'
    canonical.href = new URL(pathname, siteUrl).href
    setMeta('property', 'og:url', canonical.href)
    setMeta('property', 'og:image', new URL('/images/velor-social.jpg', siteUrl).href)
    if (!canonical.isConnected) document.head.append(canonical)
  }, [pathname])

  useEffect(() => {
    if (!hash || hash.length > 100) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      return
    }
    const target = document.getElementById(hash.slice(1))
    target?.scrollIntoView({ behavior: 'instant' })
  }, [pathname, hash])

  return null
}

export function Site() {
  const { pathname } = useLocation()
  const onHome = pathname === '/'
  return (
    <>
      <RouteEffects />
      {!onHome && <SiteHeader />}
      <Suspense fallback={<main id="main-content" tabIndex={-1} className="route-loading"><p role="status">Opening VÉLOR…</p></main>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/collections/:slug" element={<CollectionPage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/lookbook" element={<Lookbook />} />
          <Route path="/about" element={<About />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/journal/:slug" element={<JournalArticle />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/newsletter" element={<NewsletterPreferences />} />
          <Route path="/login" element={<AccountForm key="login" mode="login" />} />
          <Route path="/register" element={<AccountForm key="register" mode="register" />} />
          <Route path="/forgot-password" element={<AccountForm key="forgot" mode="forgot" />} />
          <Route path="/reset-password" element={<AccountForm key="reset" mode="reset" />} />
          <Route path="/account" element={<Account />} />
          <Route path="/account/orders" element={<Account orders />} />
          <Route path="/privacy" element={<PolicyPage kind="privacy" />} />
          <Route path="/terms" element={<PolicyPage kind="terms" />} />
          <Route path="/shipping-returns" element={<PolicyPage kind="shipping" />} />
          <Route path="/admin/*" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {!pathname.startsWith('/admin') && <SiteFooter />}
    </>
  )
}

