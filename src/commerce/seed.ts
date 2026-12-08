export type CampaignImage = { url: string; alt: string; color?: string }

export type Collection = {
  slug: string
  title: string
  chapter: string
  season: string
  intro: string
  description: string
  image: string
  alt: string
}

export type Article = {
  slug: string
  title: string
  category: string
  date: string
  excerpt: string
  image: string
  alt: string
  paragraphs: string[]
}

export type Variant = { id: string; sku: string; size: string; color: string; stock: number }

export type Product = {
  slug: string
  name: string
  collection: string
  category: string
  price: number
  description: string
  material: string
  care: string
  fit: string
  featured: boolean
  image: string
  alt: string
  gallery: CampaignImage[]
  variants: Variant[]
}

const season = 'Autumn / Winter 2026'

export const collections: Collection[] = [
  {
    slug: 'the-art-of-contrast',
    title: 'The Art of Contrast',
    chapter: '01',
    season,
    intro: 'A study in opposites.',
    description: 'Sharp shoulders meet fluid lines. Felt takes a clean edge while black wool catches the last of the light. The first chapter follows the line between shadow and silhouette.',
    image: '/images/velor-collection-contrast.webp',
    alt: 'Sculptural black tailoring against vivid vermilion light',
  },
  {
    slug: 'after-dark',
    title: 'After Dark',
    chapter: '02',
    season,
    intro: 'Dressed for the hours between.',
    description: 'Black wool absorbs the light, then wine-red satin gives it back. This chapter plays with the surfaces and drape of evening clothes.',
    image: '/images/velor-collection-night.webp',
    alt: 'An evening silhouette in a shadowed architectural setting',
  },
  {
    slug: 'form-in-motion',
    title: 'Form in Motion',
    chapter: '03',
    season,
    intro: 'Structure in a softer register.',
    description: 'Bone silk and pale tailoring take their shape from the wearer. Pleats open with the stride and a single fold changes the line of the shoulder.',
    image: '/images/velor-collection-motion.webp',
    alt: 'Pale sculptural clothing moving through a softly lit space',
  },
]

export const categories = [
  { slug: 'outerwear', name: 'Outerwear' },
  { slug: 'accessories', name: 'Accessories' },
  { slug: 'dresses', name: 'Dresses' },
  { slug: 'separates', name: 'Separates' },
]

type Garment = Omit<Product, 'image' | 'gallery' | 'variants'> & {
  color: string
  sizes: string[]
  alternate?: CampaignImage
}

const garments: Garment[] = [
  {
    slug: 'sculpture-jacket',
    name: 'The Sculpture Jacket',
    collection: 'the-art-of-contrast',
    category: 'outerwear',
    price: 89000,
    description: 'An elongated tuxedo jacket with a firm shoulder, a deep lapel and a clean single-button closure.',
    material: '100% virgin wool shell, cupro lining.',
    care: 'Dry clean only. Keep on a shaped hanger.',
    fit: 'Structured, slightly oversized fit. Take your usual size for the intended line.',
    featured: true,
    alt: 'Black deep-V wool blazer with sculptural shoulders',
    color: 'Black',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    alternate: { url: '/images/velor-detail.webp', alt: 'Close campaign study of black tailored wool', color: 'Black' },
  },
  {
    slug: 'sombra-hat',
    name: 'The Sombra Hat',
    collection: 'the-art-of-contrast',
    category: 'accessories',
    price: 34500,
    description: 'A broad-brimmed hat in dense wool felt, shaped by hand to an asymmetric profile.',
    material: '100% wool felt with cotton grosgrain inner band.',
    care: 'Brush with a soft felt brush. Store flat and away from moisture.',
    fit: 'The S/M fits a 55–57 cm circumference. The M/L fits 57–59 cm.',
    featured: true,
    alt: 'Black felt hat with a broad asymmetric brim',
    color: 'Black',
    sizes: ['S/M', 'M/L'],
    alternate: { url: '/images/velor-portrait-1120.webp', alt: 'The broad black felt hat as worn in the campaign', color: 'Black' },
  },
  {
    slug: 'nocturne-coat',
    name: 'The Nocturne Coat',
    collection: 'after-dark',
    category: 'outerwear',
    price: 125000,
    description: 'A full-length black wrap coat with a high, generous collar and a self-tie belt.',
    material: '90% wool, 10% cashmere shell with cupro lining.',
    care: 'Professional dry clean. Air between wears.',
    fit: 'Relaxed wrap fit. Size down for a closer shoulder.',
    featured: false,
    alt: 'Long black wrap coat with a stand collar',
    color: 'Black',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
  },
  {
    slug: 'vermilion-dress',
    name: 'The Vermilion Dress',
    collection: 'after-dark',
    category: 'dresses',
    price: 76000,
    description: 'A bias-cut silk satin evening dress in a deep wine shade, with a fluid hem and narrow straps.',
    material: '100% silk satin.',
    care: 'Dry clean only. Steam on a low setting from the reverse.',
    fit: 'Slim through the bodice with an easy sweep at the hem. Fits true to size.',
    featured: true,
    alt: 'Wine-red floor-length bias-cut satin gown',
    color: 'Wine',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
  },
  {
    slug: 'linea-trouser',
    name: 'The Linea Trouser',
    collection: 'form-in-motion',
    category: 'separates',
    price: 42000,
    description: 'A high-rise trouser cut with double front pleats and a wide, floor-skimming leg.',
    material: '96% wool, 4% elastane.',
    care: 'Dry clean only. Press through a cloth.',
    fit: 'Fitted at the waist and loose through the leg. Take your usual waist size.',
    featured: true,
    alt: 'Bone-colored tailored wide-leg trousers with a high waist',
    color: 'Bone',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
  },
  {
    slug: 'fold-top',
    name: 'The Fold Top',
    collection: 'form-in-motion',
    category: 'separates',
    price: 38000,
    description: 'A sleeveless top in bone silk with a single sculpted fold drawn across the neckline.',
    material: '100% silk duchesse.',
    care: 'Dry clean only. Store flat.',
    fit: 'Easy through the body and fitted at the shoulder. Take your usual size.',
    featured: false,
    alt: 'Warm bone sleeveless silk top with a sculpted neckline',
    color: 'Bone',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
  },
]

export const products: Product[] = garments.map(({ color, sizes, alternate, ...product }, productIndex) => {
  const image = `/images/velor-${product.slug}.webp`
  const gallery = [{ url: image, alt: product.alt, color }]
  if (alternate) gallery.push({ ...alternate, color })
  const variants = sizes.map((size, sizeIndex) => ({
    id: `7b197a11-6b30-4e08-8040-${String((productIndex + 1) * 100 + sizeIndex + 1).padStart(12, '0')}`,
    sku: `VL-AW26-${productIndex + 1}-${size.replace('/', '')}`,
    size,
    color,
    stock: [3, 7, 11, 6, 0][sizeIndex] ?? 0,
  }))

  return { ...product, image, gallery, variants }
})

export const journal: Article[] = [
  {
    slug: 'on-working-in-black',
    title: 'On Working in Black',
    category: 'Creative Direction',
    date: '2026-10-05',
    excerpt: 'How the campaign lighting separates the surfaces of felt, wool and silk.',
    image: '/images/velor-detail.webp',
    alt: 'Portrait with a sculptural black collar and a slim gold earring',
    paragraphs: [
      'In the studio we kept one lamp facing the clothes. Direct light picks out small differences in surface that disappear when everything is evenly lit. The furthest edge of a collar can almost disappear while the seam beside it remains visible.',
      'Matte felt holds the hat in focus as the head turns. The jacket catches a gentler light along its shoulder. A thin gold rim is enough to bring the viewer back to the face.',
    ],
  },
  {
    slug: 'a-line-through-the-shoulder',
    title: 'A Line Through the Shoulder',
    category: 'Craftsmanship',
    date: '2026-10-16',
    excerpt: 'A studio note on how weight and cut shape the Sculpture Jacket.',
    image: '/images/velor-sculpture-jacket.webp',
    alt: 'The black Sculpture Jacket showing its angled shoulder line',
    paragraphs: [
      'A jacket hangs from a narrow area at the shoulder. Where that point sits determines the line of the lapel, the break at the sleeve and how the whole garment follows the body.',
      'We leave a little extra space around the arm so that a firm shoulder can still move. The lapel has enough weight to follow the jacket without collapsing into the chest.',
    ],
  },
  {
    slug: 'the-hour-after-dusk',
    title: 'The Hour After Dusk',
    category: 'Collection Notes',
    date: '2026-10-23',
    excerpt: 'The colours and fabrics that shaped After Dark.',
    image: '/images/velor-collection-night.webp',
    alt: 'A dark eveningwear silhouette in directional light',
    paragraphs: [
      'The colours in After Dark came out of looking at clothes after sunset. Light falls differently through a door, across the floor or out of the frame. Wine-red silk takes on a nearly black cast until someone walks into the light.',
      'We built the chapter around long shapes and simple closures. A wrap coat that can be thrown over a dress was the starting point.',
    ],
  },
  {
    slug: 'what-clothes-do-in-motion',
    title: 'What Clothes Do in Motion',
    category: 'Fashion Culture',
    date: '2026-11-02',
    excerpt: 'Movement brings a second reading to a garment’s construction.',
    image: '/images/velor-collection-motion.webp',
    alt: 'Pale tailoring caught in motion',
    paragraphs: [
      'A photograph can show the outline of a pair of trousers, but it takes a stride to see what happens to the pleats. We filmed garments at an ordinary walking pace during fittings to learn which lines held.',
      'The Fold Top began with a similar observation. We kept a single fold that shifts when the arm lifts, so the fabric can show its weight and direction without additional structure.',
    ],
  },
]
