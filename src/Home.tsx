import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Hero, SiteHeader } from './App'
import { NewsletterForm } from './Customer'
import { campaign } from './campaign'
import { formatPrice, useCatalog, useCollections, useJournal } from './commerce/catalog'
import { useCommerce } from './commerce/store'
import { useHeroMotion } from './useHeroMotion'
import './home.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const campaignFrames = [
  { image: '/images/velor-collection-contrast.webp', alt: 'Sculptural black tailoring photographed in warm red light', title: 'The silhouette' },
  { image: '/images/velor-study.webp', alt: 'Gold-rimmed sunglasses and a raised black wool collar in profile', title: 'The profile' },
  { image: '/images/velor-detail.webp', alt: 'Straight-on portrait in a sharply cut black jacket', title: 'The gaze' },
]

function EditorialLink({ to, children }: { to: string; children: string }) {
  return (
    <Link className="editorial-action" to={to}>
      <span>{children}</span><ArrowUpRight size={19} strokeWidth={1.4} aria-hidden="true" />
    </Link>
  )
}

function Manifesto() {
  return (
    <section className="home-manifesto home-pad" aria-labelledby="manifesto-heading">
      <span className="home-kicker manifesto-kicker">The house</span>
      <h2 id="manifesto-heading" className="home-heading manifesto-heading">
        <span className="manifesto-line"><span>Clothes that hold</span></span>{' '}
        <span className="manifesto-line"><em>their ground.</em></span>
      </h2>
      <figure className="manifesto-photo">
        <img src="/images/velor-detail.webp" alt="Angular couture collar framing a model’s face" width="400" height="500" loading="lazy" decoding="async" />
      </figure>
      <div className="manifesto-copy">
        <p>VÉLOR starts with the line of a garment and how it changes the way you carry yourself. A sculpted shoulder. A clean break. A silhouette with a point of view.</p>
        <EditorialLink to="/about">Discover the house</EditorialLink>
      </div>
    </section>
  )
}

function FeaturedCollections() {
  const scope = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const collectionQuery = useCollections()
  const collections = collectionQuery.data?.filter((collection) => collection.image).slice(0, 3) ?? []

  useGSAP(() => {
    const section = scope.current
    const rail = track.current
    const viewport = windowRef.current
    if (!section || !rail || !viewport || collections.length < 2) return

    const media = gsap.matchMedia()
    media.add('(min-width: 960px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)', () => {
      section.classList.add('collections--pinned')
      const distance = () => Math.max(0, rail.scrollWidth - viewport.clientWidth)
      const bound = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          pin: '.collection-pin',
          start: 'top top',
          end: () => '+=' + distance(),
          scrub: 0.45,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      })
      bound.to(rail, { x: () => -distance(), duration: 1, ease: 'none' }, 0)
      bound.fromTo('.collection-progress > span', { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'none' }, 0)
      const chapterNumbers = gsap.utils.toArray<HTMLElement>('.collection-number', section)
      for (const [index, number] of chapterNumbers.entries()) {
        if (index > 0) {
          bound.from(number, { y: 22, opacity: 0.45, duration: 0.22, ease: 'none' }, index * 0.34)
        }
      }

      const focusPanel = (event: FocusEvent) => {
        if (!(event.target instanceof HTMLElement)) return
        const slide = event.target.closest<HTMLElement>('.collection-panel')
        const trigger = bound.scrollTrigger
        if (!slide || !trigger || !event.target.matches(':focus-visible')) return
        const index = Array.from(rail.children).indexOf(slide)
        const relative = index / Math.max(1, rail.childElementCount - 1)
        if (Math.abs(trigger.progress - relative) > 0.13) {
          trigger.scroll(trigger.start + relative * (trigger.end - trigger.start))
          ScrollTrigger.update()
          bound.progress(relative)
        }
      }
      rail.addEventListener('focusin', focusPanel)
      return () => {
        rail.removeEventListener('focusin', focusPanel)
        section.classList.remove('collections--pinned')
      }
    })
    return () => media.revert()
  }, { scope, dependencies: [collections.length], revertOnUpdate: true })

  return (
    <section className="home-collections" aria-labelledby="collections-heading" ref={scope}>
      <div className="collection-pin">
        <header className="collection-heading home-pad">
          <h2 id="collections-heading" className="home-heading">Collections</h2>
          <EditorialLink to="/collections">View collections</EditorialLink>
        </header>
        {collectionQuery.isPending && <p className="home-pad product-status" role="status">Loading collections…</p>}
        {collectionQuery.isError && <p className="home-pad product-status" role="status">The collections are temporarily unavailable.</p>}
        <div className="collection-window" ref={windowRef}>
          <div className="collection-track" ref={track}>
            {collections.map((collection, index) => (
              <article className="collection-panel home-pad" key={collection.slug}>
                <figure className="collection-photo">
                  <img src={collection.image} alt={collection.alt} width="1280" height="960" loading="lazy" decoding="async" />
                </figure>
                <div className="collection-copy">
                  <p className="home-kicker">Chapter <span className="collection-number">{String(index + 1).padStart(2, '0')}</span></p>
                  <h3>{collection.title}</h3>
                  <p className="collection-intro">{collection.intro}</p>
                  <EditorialLink to={`/collections/${collection.slug}`}>{`Explore ${collection.title}`}</EditorialLink>
                </div>
              </article>
            ))}
          </div>
        </div>
        <div className="collection-progress" aria-hidden="true"><span /></div>
      </div>
    </section>
  )
}

function ProductShowcase() {
  const catalog = useCatalog()
  const wishlist = useCommerce((state) => state.wishlist)
  const toggleWishlist = useCommerce((state) => state.toggleWishlist)
  const products = catalog.data?.filter((product) => product.featured && product.image).slice(0, 3) ?? []

  return (
    <section className="home-products home-pad" aria-labelledby="selection-heading">
      <header className="home-section-title">
        <div>
          <p className="home-kicker">{campaign.season}</p>
          <h2 className="home-heading" id="selection-heading">Selected pieces</h2>
        </div>
        <EditorialLink to="/shop">Shop the collection</EditorialLink>
      </header>
      {catalog.isPending && <p className="product-status" role="status">Loading the collection…</p>}
      {catalog.isError && (
        <div className="product-status">
          <p>We couldn’t load the selected pieces.</p>
          <button className="editorial-action" type="button" onClick={() => { void catalog.refetch() }}>Try again <ArrowRight aria-hidden="true" size={17} /></button>
        </div>
      )}
      {catalog.isSuccess && products.length === 0 && <p className="product-status">The next selection is coming soon. <Link to="/shop">Browse the shop.</Link></p>}
      {products.length > 0 && (
        <ul className="showcase-grid">
          {products.map((product) => {
            const saved = wishlist.includes(product.slug)
            const second = product.gallery.find((entry) => entry.url !== product.image)
            const colors = [...new Set(product.variants.map((variant) => variant.color))]
            return (
              <li className="showcase-product" key={product.slug}>
                <Link className="showcase-image" to={`/product/${product.slug}`} aria-label={product.name}>
                  <img src={product.image} alt={product.alt} width="660" height="820" loading="lazy" decoding="async" />
                  {second && <img className="showcase-alternate" src={second.url} alt="" width="660" height="820" loading="lazy" decoding="async" />}
                </Link>
                <button
                  className="showcase-save"
                  type="button"
                  aria-label={`${saved ? 'Remove' : 'Save'} ${product.name} ${saved ? 'from' : 'to'} wishlist`}
                  aria-pressed={saved}
                  onClick={() => toggleWishlist(product.slug)}
                >
                  <Heart size={20} strokeWidth={1.45} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
                <div className="showcase-caption">
                  <div>
                    <h3><Link to={`/product/${product.slug}`}>{product.name}</Link></h3>
                    {colors.length > 0 && <p>{colors.join(' / ')}</p>}
                  </div>
                  <p>{formatPrice(product.price)}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function LookbookFeature() {
  return (
    <section className="home-lookbook home-pad" aria-labelledby="lookbook-heading">
      <figure className="lookbook-photo">
        <img src="/images/velor-collection-motion.webp" alt="The clean lines of VÉLOR tailoring in motion" width="960" height="1200" loading="lazy" decoding="async" />
      </figure>
      <div className="lookbook-copy">
        <p className="home-kicker">Autumn / Winter 2026 lookbook</p>
        <h2 className="home-heading" id="lookbook-heading">Form in <em>motion.</em></h2>
        <p>See how each look moves, then find the pieces that make it.</p>
        <EditorialLink to="/lookbook">View the lookbook</EditorialLink>
      </div>
    </section>
  )
}

function CampaignSequence() {
  const [frame, setFrame] = useState(0)
  const scope = useRef<HTMLElement>(null)
  const selected = campaignFrames[frame]

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.campaign-image', { opacity: 0, scale: 1.035, duration: 0.55, ease: 'power2.out' })
    })
    return () => media.revert()
  }, { scope, dependencies: [frame], revertOnUpdate: true })

  function step(delta: number) {
    setFrame((previous) => (previous + delta + campaignFrames.length) % campaignFrames.length)
  }

  return (
    <section className="home-campaign" aria-labelledby="campaign-heading" ref={scope}>
      <figure className="campaign-media">
        <img key={selected.image} className="campaign-image" src={selected.image} alt={selected.alt} width="1280" height="960" loading="lazy" decoding="async" />
      </figure>
      <div className="campaign-inner home-pad">
        <div className="campaign-title">
          <p className="home-kicker">{campaign.season} campaign</p>
          <h2 className="home-heading" id="campaign-heading">The last of <em>the light.</em></h2>
          <EditorialLink to={campaign.path}>{`Explore ${campaign.title}`}</EditorialLink>
        </div>
        <div className="campaign-controls">
          <button type="button" aria-label="Previous campaign image" onClick={() => step(-1)}><ArrowLeft size={20} strokeWidth={1.45} aria-hidden="true" /></button>
          <p className="campaign-sequence-status" aria-live="polite" aria-atomic="true"><span>{frame + 1} / {campaignFrames.length}</span><span>{selected.title}</span></p>
          <button type="button" aria-label="Next campaign image" onClick={() => step(1)}><ArrowRight size={20} strokeWidth={1.45} aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  )
}

function JournalFeature() {
  const journalQuery = useJournal()
  const journal = journalQuery.data?.filter((article) => article.image).slice(0, 4) ?? []

  return (
    <section className="home-journal home-pad" aria-labelledby="journal-heading">
      <header className="home-section-title">
        <h2 className="home-heading" id="journal-heading">The journal</h2>
        <EditorialLink to="/journal">Read the journal</EditorialLink>
      </header>
      {journalQuery.isPending && <p className="product-status" role="status">Loading the journal…</p>}
      {journalQuery.isError && <p className="product-status" role="status">The journal is temporarily unavailable.</p>}
      <ul className="journal-layout">
        {journal.map((article) => (
          <li key={article.slug}>
            <article className="journal-feature" aria-labelledby={`entry-${article.slug}`}>
              <figure className="journal-image">
                <img src={article.image} alt={article.alt} width="900" height="740" loading="lazy" decoding="async" />
              </figure>
              <div className="journal-text">
                <p className="home-kicker">{article.category}</p>
                <h3 id={`entry-${article.slug}`}><Link to={`/journal/${article.slug}`}>{article.title} <ArrowUpRight aria-hidden="true" size={17} strokeWidth={1.4} /></Link></h3>
                <p>{article.excerpt}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Newsletter() {
  return (
    <section className="home-newsletter home-pad" id="private-correspondence" aria-labelledby="newsletter-heading">
      <h2 className="home-heading" id="newsletter-heading">Private <em>correspondence.</em></h2>
      <div className="home-subscribe">
        <p>Collection releases, private previews, and stories from the house.</p>
        <NewsletterForm />
      </div>
    </section>
  )
}

export function Home() {
  const scope = useRef<HTMLDivElement>(null)
  useHeroMotion(scope)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('.manifesto-line > *', { yPercent: 108 }, {
        yPercent: 0,
        stagger: 0.12,
        duration: 0.87,
        ease: 'power3.out',
        immediateRender: false,
        scrollTrigger: { trigger: '.manifesto-heading', start: 'top 91%', once: true },
      })
      gsap.fromTo('.manifesto-photo', { clipPath: 'inset(12% 0 19% 0)' }, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.94,
        ease: 'power3.out',
        immediateRender: false,
        scrollTrigger: { trigger: '.manifesto-photo', start: 'top 92%', once: true },
      })
    })
    media.add('(min-width: 831px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('.lookbook-photo img', { yPercent: -3 }, {
        yPercent: 3, ease: 'none',
        scrollTrigger: { trigger: '.home-lookbook', start: 'top bottom', end: 'bottom top', scrub: true },
      })
    })
    return () => media.revert()
  }, { scope })

  return (
    <div className="home" ref={scope}>
      <SiteHeader hero />
      <main className="hero-main" id="main-content" tabIndex={-1}>
        <Hero />
        <Manifesto />
        <FeaturedCollections />
        <ProductShowcase />
        <LookbookFeature />
        <CampaignSequence />
        <JournalFeature />
        <Newsletter />
      </main>
    </div>
  )
}
