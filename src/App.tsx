import { useEffect, useRef, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowRight, ArrowUpRight, Heart, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { campaign, navigation, perspectives } from './campaign'
import { useCommerce } from './commerce/store'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const utilityLinks = [
  { label: 'Wishlist', path: '/wishlist', Icon: Heart },
  { label: 'Account', path: '/account', Icon: UserRound },
  { label: 'Shopping bag', path: '/cart', Icon: ShoppingBag },
]

function HeaderSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const search = query.trim()
    if (!search) return
    setOpen(false)
    setQuery('')
    navigate({ pathname: '/shop', search: new URLSearchParams({ search }).toString() })
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="utility entry-nav" aria-label="Search">
        <Search aria-hidden="true" size={17} strokeWidth={1.45} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="drawer-overlay" />
        <Dialog.Content className="drawer-content search-panel" aria-describedby={undefined} data-lenis-prevent>
          <div className="drawer-top">
            <p>VÉLOR</p>
            <Dialog.Close className="drawer-close" aria-label="Close search"><X size={22} strokeWidth={1.4} aria-hidden="true" /></Dialog.Close>
          </div>
          <Dialog.Title className="drawer-title">Search</Dialog.Title>
          <form className="header-search-form" onSubmit={submit} role="search">
            <label className="search-label" htmlFor="header-search">Search garments and collections</label>
            <div className="header-search-field">
              <input id="header-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} required />
              <button type="submit" aria-label="Submit search"><ArrowRight size={22} aria-hidden="true" /></button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function MobileMenu() {
  const [open, setOpen] = useState(false)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="utility menu-toggle entry-nav" aria-label="Open menu">
        <Menu aria-hidden="true" size={20} strokeWidth={1.45} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="drawer-overlay" />
        <Dialog.Content className="drawer-content mobile-menu" aria-describedby={undefined} data-lenis-prevent>
          <div className="drawer-top">
            <Dialog.Title className="wordmark">VÉLOR</Dialog.Title>
            <Dialog.Close className="drawer-close" aria-label="Close menu"><X size={22} strokeWidth={1.4} aria-hidden="true" /></Dialog.Close>
          </div>
          <nav aria-label="Mobile navigation">
            <ul className="drawer-links drawer-menu">
              {[...navigation, { label: 'Journal', path: '/journal' }].map(({ path, label }) => (
                <li key={path}>
                  <Dialog.Close asChild><Link to={path}>{label}<ArrowUpRight size={20} strokeWidth={1.3} aria-hidden="true" /></Link></Dialog.Close>
                </li>
              ))}
            </ul>
          </nav>
          <nav className="mobile-account" aria-label="Customer links">
            <Dialog.Close asChild><Link to="/wishlist">Wishlist</Link></Dialog.Close>
            <Dialog.Close asChild><Link to="/account">Account</Link></Dialog.Close>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function SiteHeader({ hero = false }: { hero?: boolean }) {
  const count = useCommerce((state) => state.bag.reduce((sum, line) => sum + line.quantity, 0))
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    if (!hero) return
    const update = () => setScrolled(window.scrollY > 24)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [hero])

  function skipToMain(event: MouseEvent<HTMLAnchorElement>) {
    const main = document.getElementById('main-content')
    if (!main) return
    event.preventDefault()
    main.focus()
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={skipToMain}>Skip to content</a>
      <header className={hero ? 'site-header site-header--hero' : 'site-header site-header--paper'} data-scrolled={hero && scrolled}>
        <Link className="wordmark entry-nav" to="/" aria-label="VÉLOR home">VÉLOR</Link>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ label, path }) => (
            <Link className="entry-nav" key={path} to={path}>{label}</Link>
          ))}
        </nav>
        <nav className="tool-nav" aria-label="Utilities">
          <HeaderSearch />
          {utilityLinks.map(({ path, label, Icon }) => (
            <Link
              className={path === '/cart' ? 'utility entry-nav' : 'utility utility-extra entry-nav'}
              key={path}
              to={path}
              aria-label={path === '/cart' ? `Shopping bag, ${count} ${count === 1 ? 'item' : 'items'}` : label}
            >
              <Icon aria-hidden="true" size={16} strokeWidth={1.45} />
              {path === '/cart' && <span className="bag-count" aria-hidden="true">{count}</span>}
            </Link>
          ))}
          <MobileMenu />
        </nav>
      </header>
    </>
  )
}

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-stage">
        <div className="hero-backdrop" aria-hidden="true" />
        <div className="portrait-scroll">
          <div className="portrait-pointer">
            <div className="portrait-reveal">
              <img
                className="portrait-image"
                src="/images/velor-portrait-1120.webp"
                srcSet="/images/velor-portrait-640.webp 640w, /images/velor-portrait-1120.webp 1120w"
                sizes="(max-width: 580px) 115vw, (max-width: 830px) 82vw, 54vw"
                width="1120"
                height="1400"
                alt="Model in a broad black hat, dark sunglasses and a sharply tailored black jacket"
                fetchPriority="high"
              />
            </div>
          </div>
        </div>

        <figure className="print-study floating-entry">
          <div className="print-study-inner">
            <div className="study-photo">
              <img src="/images/velor-study.webp" width="480" height="600" alt="Side profile in a raised black collar and gold-rimmed sunglasses" />
            </div>
            <figcaption>The Art of Contrast</figcaption>
          </div>
        </figure>
        <div className="print-detail floating-entry">
          <div className="print-detail-inner">
            <img src="/images/velor-detail.webp" width="400" height="500" alt="Fashion portrait in warm light with a sculptural black collar" />
          </div>
        </div>

        <div className="hero-copy">
          <p className="campaign-season">{campaign.season}</p>
          <p className="campaign-note">Sculptural tailoring in the last of the light.</p>
          <h1 className="hero-title" id="hero-title">
            <span className="title-mask"><span className="text-reveal">Made to be seen.</span></span>{' '}
            <span className="title-mask"><em className="text-reveal">Defined by character.</em></span>
          </h1>
        </div>

        <Link className="hero-cta" to={campaign.path}>
          <span className="cta-label">Explore the collection</span>
          <span className="cta-arrow"><ArrowUpRight size={18} strokeWidth={1.65} aria-hidden="true" /></span>
        </Link>
      </div>
      <nav className="editorial-nav" aria-label="Campaign chapters">
        {perspectives.map(({ title, path }) => (
          <Link className="editorial-link" to={path} key={path}>
            <span>{title}</span>
            <span className="editorial-arrow"><ArrowUpRight size={13} strokeWidth={1.45} aria-hidden="true" /></span>
          </Link>
        ))}
      </nav>
    </section>
  )
}

const careLinks = [
  { label: 'Contact', path: '/contact' },
  { label: 'Shipping & returns', path: '/shipping-returns' },
  { label: 'Privacy', path: '/privacy' },
  { label: 'Terms', path: '/terms' },
]

export function SiteFooter() {
  const footer = useRef<HTMLElement>(null)

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.footer-wordmark', {
        yPercent: 22,
        scrollTrigger: { trigger: '.footer-mark-mask', start: 'top 92%', end: 'top 53%', scrub: true },
      })
    })
    return () => media.revert()
  }, { scope: footer })

  return (
    <footer className="site-footer" ref={footer}>
      <div className="footer-navigation">
        <div className="footer-message">
          <p>Collection releases, private previews, and stories from the house.</p>
          <Link to="/#private-correspondence" className="footer-letter">Private correspondence <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <nav aria-label="Explore VÉLOR">
          <p>Explore</p>
          <ul>{[...navigation, { label: 'Journal', path: '/journal' }].map(({ path, label }) => <li key={path}><Link to={path}>{label}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Customer care">
          <p>Customer care</p>
          <ul>{careLinks.map(({ path, label }) => <li key={path}><Link to={path}>{label}</Link></li>)}</ul>
        </nav>
      </div>
      <div className="footer-mark-mask">
        <Link className="footer-wordmark" aria-label="VÉLOR home" to="/">VÉLOR</Link>
      </div>
      <p className="footer-copyright">© {new Date().getFullYear()} VÉLOR</p>
    </footer>
  )
}
