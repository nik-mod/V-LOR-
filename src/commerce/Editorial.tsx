import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useCatalog, useCollections, useJournal } from './catalog'
import type { Collection } from './catalog'
import { CatalogGrid, CommercePage, MissingEntry, PageHeading, Photo, QueryMessage, StatusPanel, TextLink } from './components'

gsap.registerPlugin(useGSAP)

function ChapterCard({ collection }: { collection: Collection }) {
  return (
    <article className="collection-card">
      <Link className="collection-card-link" to={`/collections/${collection.slug}`}>
        <div className="collection-card-photo"><Photo src={collection.image} alt={collection.alt} eager={collection.chapter === '01'} /></div>
        <div className="collection-card-copy">
          <span className="commerce-kicker">Chapter {collection.chapter}</span>
          <h2>{collection.title}</h2>
          <p>{collection.intro}</p>
          <ArrowUpRight size={21} strokeWidth={1.5} aria-hidden="true" />
        </div>
      </Link>
    </article>
  )
}

export function Collections() {
  const collections = useCollections()
  return (
    <CommercePage title="Collections" className="collections-main">
      <PageHeading label="Autumn / Winter 2026" title="Collections." summary="Three chapters in tailoring, texture and movement." />
      {collections.isPending || collections.isError ? <QueryMessage loading={collections.isPending} onRetry={() => void collections.refetch()} /> : (
        collections.data.length ? (
          <div className="collection-index">
            {collections.data.map((collection) => <ChapterCard key={collection.slug} collection={collection} />)}
          </div>
        ) : <StatusPanel heading="No collections are available." />
      )}
    </CommercePage>
  )
}

export function CollectionPage() {
  const { slug } = useParams()
  const collections = useCollections()
  const catalog = useCatalog()
  if (collections.isPending || collections.isError) {
    return (
      <CommercePage title="Collections">
        <h1 className="sr-only">Collections</h1>
        <QueryMessage loading={collections.isPending} onRetry={() => void collections.refetch()} />
      </CommercePage>
    )
  }
  const collection = collections.data.find((entry) => entry.slug === slug)
  if (!collection) return <MissingEntry kind="collection" to="/collections" />
  const pieces = (catalog.data ?? []).filter((item) => item.collection === collection.slug)

  return (
    <CommercePage title={collection.title} description={collection.description} image={collection.image} className="collection-main">
      <div className="collection-feature">
        <div className="collection-feature-copy">
          <TextLink to="/collections">All collections</TextLink>
          <p className="commerce-kicker">Chapter {collection.chapter} · {collection.season}</p>
          <h1>{collection.title}.</h1>
          <p className="collection-intro"><em>{collection.intro}</em></p>
          <p>{collection.description}</p>
          <TextLink to={`/lookbook?chapter=${collection.slug}`}>Explore the lookbook</TextLink>
        </div>
        <div className="collection-feature-image"><Photo src={collection.image} alt={collection.alt} eager /></div>
      </div>
      <section className="collection-pieces" aria-labelledby="collection-pieces">
        <div className="commerce-section-heading">
          <h2 id="collection-pieces">The pieces.</h2>
          <TextLink to={`/shop?collection=${collection.slug}`}>Shop this chapter</TextLink>
        </div>
        {(catalog.isPending || catalog.isError) ? <QueryMessage loading={catalog.isPending} onRetry={() => void catalog.refetch()} /> : (
          pieces.length ? <CatalogGrid products={pieces} /> : <StatusPanel heading="No pieces are available in this chapter." />
        )}
      </section>
    </CommercePage>
  )
}

function LookChapter({ chapter, children }: { chapter: Collection; children: React.ReactNode }) {
  const scope = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.look-photo img', { clipPath: 'inset(8% 0 0 0)', opacity: 0.5, scale: 1.035, duration: 0.65 })
        .from('.look-note', { opacity: 0.45, y: 10, duration: 0.45 }, 0.05)
    }, scope)
    return () => media.revert()
  }, { scope, dependencies: [chapter.slug], revertOnUpdate: true })

  return (
    <div className="look-chapter" ref={scope}>
      <div className="look-note">
        <p className="commerce-kicker">Chapter {chapter.chapter}</p>
        <h2>{chapter.title}.</h2>
        <p>{chapter.description}</p>
        <TextLink to={`/collections/${chapter.slug}`}>Shop the look</TextLink>
        {children}
      </div>
      <div className="look-photo"><Photo src={chapter.image} alt={chapter.alt} eager /></div>
    </div>
  )
}

export function Lookbook() {
  const collections = useCollections()
  const [params, setParams] = useSearchParams()
  const chapters = collections.data ?? []
  const chapterIndex = Math.max(0, chapters.findIndex((chapter) => chapter.slug === params.get('chapter')))
  const chapter = chapters[chapterIndex]

  function select(index: number) {
    const target = chapters[index]
    if (!target) return
    const next = new URLSearchParams(params)
    next.set('chapter', target.slug)
    setParams(next, { preventScrollReset: true })
  }

  return (
    <CommercePage title="Lookbook" className="lookbook-main">
      <PageHeading label="Autumn / Winter 2026" title="Lookbook." summary="The collection in three studies." />
      {collections.isPending || collections.isError
        ? <QueryMessage loading={collections.isPending} onRetry={() => void collections.refetch()} />
        : chapter ? <>
          <nav className="look-index" aria-label="Lookbook chapters">
            {chapters.map((entry, index) => <button type="button" key={entry.slug} aria-current={index === chapterIndex ? 'true' : undefined} onClick={() => select(index)}>{entry.chapter} <span>{entry.title}</span></button>)}
          </nav>
          <LookChapter chapter={chapter}>
            <div className="look-stepper">
              <button type="button" aria-label="Previous chapter" disabled={chapterIndex === 0} onClick={() => select(chapterIndex - 1)}><ArrowLeft size={21} aria-hidden="true" /></button>
              <span role="status">{chapterIndex + 1} / {chapters.length}</span>
              <button type="button" aria-label="Next chapter" disabled={chapterIndex === chapters.length - 1} onClick={() => select(chapterIndex + 1)}><ArrowRight size={21} aria-hidden="true" /></button>
            </div>
          </LookChapter>
        </> : <StatusPanel heading="The lookbook is unavailable." />}
    </CommercePage>
  )
}

export function About() {
  return (
    <CommercePage title="The house" className="house-main">
      <div className="house-intro">
        <p className="commerce-kicker">The house</p>
        <h1>Beyond convention.<br /><em>Defined by character.</em></h1>
        <p>VÉLOR is a contemporary fashion house working at the intersection of tailoring and expression. Each collection begins at the cutting table, where a seam, a fold or the weight of a cloth can change how a piece moves.</p>
      </div>
      <div className="house-story">
        <div className="house-image"><Photo src="/images/velor-study.webp" alt="The VÉLOR campaign in warm light and black tailoring" eager /></div>
        <div className="house-notes">
          <p className="commerce-kicker">From the studio</p>
          <h2>Tailoring begins with a line.</h2>
          <p>We build garments around their use and movement. A raised collar has to hold through the day. A long trouser has to keep its form through a full stride. The finer details come after the shape is right.</p>
          <p>The Autumn/Winter 2026 campaign takes these details into hard light and deep shadow. As the light shifts, seams, fibres and surfaces become visible in turn.</p>
          <TextLink to="/collections">Explore the collections</TextLink>
        </div>
      </div>
    </CommercePage>
  )
}

const journalDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export function Journal() {
  const journal = useJournal()
  return (
    <CommercePage title="Journal" className="journal-main">
      <PageHeading label="VÉLOR" title="The journal." summary="Notes on the work, the process and the clothes." />
      {(journal.isPending || journal.isError)
        ? <QueryMessage loading={journal.isPending} onRetry={() => void journal.refetch()} />
        : journal.data.length ? (
          <div className="journal-index">
            {journal.data.map((article, index) => (
              <article className="journal-card" key={article.slug}>
                <Link to={`/journal/${article.slug}`}>
                  <div className="journal-photo"><Photo src={article.image} alt={article.alt} eager={index === 0} /></div>
                  <div className="journal-card-copy">
                    <p className="commerce-kicker">{article.category}</p>
                    <h2>{article.title}</h2>
                    <p>{article.excerpt}</p>
                    <ArrowUpRight size={20} aria-hidden="true" />
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : <StatusPanel heading="No journal articles are available." />}
    </CommercePage>
  )
}

export function JournalArticle() {
  const { slug } = useParams()
  const journal = useJournal()
  if (journal.isPending || journal.isError) {
    return (
      <CommercePage title="Journal">
        <h1 className="sr-only">Journal</h1>
        <QueryMessage loading={journal.isPending} onRetry={() => void journal.refetch()} />
      </CommercePage>
    )
  }
  const article = journal.data.find((entry) => entry.slug === slug)
  if (!article) return <MissingEntry kind="article" to="/journal" />
  const date = new Date(article.date)
  return (
    <CommercePage title={article.title} description={article.excerpt} image={article.image} className="article-main">
      <article className="editorial-article">
        <header>
          <TextLink to="/journal">Back to the journal</TextLink>
          <p className="commerce-kicker">{article.category}{Number.isFinite(date.valueOf()) && <> · <time dateTime={article.date}>{journalDate.format(date)}</time></>}</p>
          <h1>{article.title}.</h1>
          <p>{article.excerpt}</p>
        </header>
        <div className="article-photo"><Photo src={article.image} alt={article.alt} eager /></div>
        <div className="article-body">
          {article.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <TextLink to="/journal">Read more from the journal</TextLink>
        </div>
      </article>
    </CommercePage>
  )
}
