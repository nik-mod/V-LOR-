import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { URL } from 'node:url'
import { loadEnv } from 'vite'
import { pageMeta } from '../src/routeMetadata.ts'
import { collections, journal, products } from '../src/commerce/seed.ts'

const output = resolve('dist')
const template = await readFile(resolve(output, 'index.html'), 'utf8')
const env = loadEnv('production', process.cwd(), 'VITE_SITE_URL')
const siteUrl = env.VITE_SITE_URL ? new URL(env.VITE_SITE_URL) : null
const privatePath = /^\/(?:account|login|register|forgot-password|reset-password|wishlist|cart|checkout|admin|newsletter)(?:\/|$)/
const defaultImage = '/images/velor-social.jpg'

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character])
const absolute = (path) => siteUrl ? new URL(path, siteUrl).href : path
const jsonData = (object) => JSON.stringify(object).replace(/</g, '\\u003c')

const pages = Object.entries(pageMeta).map(([route, [title, description]]) => ({ route, title, description }))
for (const collection of collections) {
  pages.push({
    route: `/collections/${collection.slug}`,
    title: collection.title,
    description: collection.description,
    image: collection.image,
    parent: ['/collections', 'Collections'],
  })
}
for (const entry of journal) {
  pages.push({
    route: `/journal/${entry.slug}`,
    title: entry.title,
    description: entry.excerpt,
    image: entry.image,
    parent: ['/journal', 'The journal'],
  })
}
for (const product of products) {
  pages.push({
    route: `/product/${product.slug}`,
    title: product.name,
    description: product.description,
    image: product.image,
    parent: ['/shop', 'Shop'],
    product,
  })
}

function structuredData(page) {
  if (!siteUrl || !page.parent) return ''
  const [parentRoute, parentName] = page.parent
  const entries = [{
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['/', 'VÉLOR'], [parentRoute, parentName], [page.route, page.title]].map(([route, name], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absolute(route),
    })),
  }]
  if (page.product) {
    entries.push({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: page.title,
      description: page.description,
      brand: { '@type': 'Brand', name: 'VÉLOR' },
      image: absolute(page.image ?? defaultImage),
    })
  }
  return '<script type="application/ld+json">' + jsonData(entries) + '</script>'
}

for (const page of pages) {
  const title = escapeHtml(`VÉLOR — ${page.title}`)
  const description = escapeHtml(page.description)
  const image = escapeHtml(absolute(page.image ?? defaultImage))
  const canonical = siteUrl ? `<link rel="canonical" href="${escapeHtml(absolute(page.route))}" />` : ''
  const robots = !siteUrl || privatePath.test(page.route) ? 'noindex, nofollow' : 'index, follow'
  const shell = page.route === '/' ? template : template.replace(/<link\s+rel="preload"\s+as="image"[\s\S]*?\/>/, '')
  const document = shell
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, start) => start + description)
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, start) => start + title)
    .replace(/(<meta property="og:description" content=")[^"]*/, (_, start) => start + description)
    .replace(/(<meta property="og:image" content=")[^"]*/, (_, start) => start + image)
    .replace('</head>', `<meta name="robots" content="${robots}" />${canonical}${structuredData(page)}</head>`)
  const file = page.route === '/' ? resolve(output, 'index.html') : resolve(output, `.${page.route}.html`)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, document)
}

const sitemapUrls = siteUrl ? pages.filter(({ route }) => !privatePath.test(route)).map(({ route }) => absolute(route)) : []
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  sitemapUrls.map((url) => `<url><loc>${escapeHtml(url)}</loc></url>`).join('') +
  '</urlset>\n'
const robots = siteUrl ? `User-agent: *\nAllow: /\nSitemap: ${absolute('/sitemap.xml')}\n` : 'User-agent: *\nDisallow: /\n'
await Promise.all([
  writeFile(resolve(output, 'sitemap.xml'), sitemap),
  writeFile(resolve(output, 'robots.txt'), robots),
])
