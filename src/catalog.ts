import { local } from './path';
export const phone = '2347017669954';
export const whatsapp = (message: string) =>
  'https://wa.me/' + phone + '?text=' + encodeURIComponent(message);
export const chat = whatsapp('Hi GiggleKnit! I have a question about your knitwear.');
export const money = (num: number) => '₦' + num.toLocaleString('en-NG');

export const collections = {
  'new-in': [
    'New in',
    'Discover the latest handmade crochet styles from GiggleKnit, from cropped tops and beach sets to unisex camp shirts and bucket hats.',
  ],
  women: [
    'Women',
    'Shop handmade crochet tops, bikinis, dresses and matching sets for women. Choose a size or ask about a custom fit.',
  ],
  unisex: [
    'Unisex',
    'Explore unisex knitwear for easy layering, from openwork crochet shirts to textured vests, hats and beanies.',
  ],
  tops: [
    'Tops & shirts',
    'Shop hand-crocheted halter tops, collared shirts, button-up cardigans and knit vests for everyday wear.',
  ],
  dresses: [
    'Dresses & sets',
    'Explore handmade crochet mini dresses, lace maxis and coordinated two-piece sets, made to order in Nigeria.',
  ],
  bikinis: [
    'Bikinis',
    'Discover handmade crochet bikini sets with adjustable ties, scalloped shell motifs and ruffled trims for days by the water.',
  ],
  hats: [
    'Hats',
    'Shop handmade hats for everyone, including a striped crochet bucket hat and a chunky rib-knit beanie.',
  ],
};
export type Collection = keyof typeof collections;
export const categories = Object.keys(collections) as Collection[];
type Item = {
  id: string;
  name: string;
  price: number;
  color: string;
  description: string;
  category: 'hats' | 'dresses' | 'tops' | 'bikinis';
  fit: 'women' | 'unisex';
  fresh?: boolean;
};
const items: Item[] = [
  {
    id: 'cocoa-halter',
    name: 'Cocoa Bloom Halter',
    price: 18500,
    category: 'tops',
    fit: 'women',
    fresh: true,
    color: 'Cocoa & cream',
    description:
      'A cropped crochet halter with narrow cream stripes and a single flower at the centre. The deep ribbed band hugs the waist.',
  },
  {
    id: 'sunny-bucket-hat',
    name: 'Sunny Bucket Hat',
    price: 12000,
    category: 'hats',
    fit: 'unisex',
    fresh: true,
    color: 'Butter yellow & ivory',
    description:
      'Thick stripes spiral down to a soft, wavy brim. This unisex crochet bucket hat folds easily into a beach bag.',
  },
  {
    id: 'moss-camp-shirt',
    name: 'Moss Check Shirt',
    price: 42000,
    category: 'tops',
    fit: 'unisex',
    fresh: true,
    color: 'Olive & cream',
    description:
      'A relaxed crochet camp shirt in oversized olive and cream checks. Wear it buttoned up or leave it open over a plain tank.',
  },
  {
    id: 'cherry-bikini',
    name: 'Cherry Ruffle Bikini',
    price: 24000,
    category: 'bikinis',
    fit: 'women',
    fresh: true,
    color: 'Cherry red & blush',
    description:
      'Pink ruffles frame this cherry red crochet bikini. The triangle top and matching bottoms tie at the neck, back and hips for an adjustable fit.',
  },
  {
    id: 'daisy-set',
    name: 'Daisy Crochet Set',
    price: 65000,
    category: 'dresses',
    fit: 'women',
    fresh: true,
    color: 'Burgundy & ivory',
    description:
      'Handmade ivory daisies bloom across a burgundy halter and matching mini skirt. Scalloped edges frame the open stitches on both pieces.',
  },
  {
    id: 'dune-shirt',
    name: 'Dune Stripe Shirt',
    price: 38000,
    category: 'tops',
    fit: 'unisex',
    fresh: true,
    color: 'Caramel & espresso',
    description:
      'An airy unisex crochet shirt with vertical stripes, a contrasting cream collar and wood-tone buttons. Cut loose for easy layering.',
  },
  {
    id: 'ruby-beanie',
    name: 'Ruby Ribbed Beanie',
    price: 7000,
    category: 'hats',
    fit: 'unisex',
    color: 'Burgundy',
    description:
      'A classic rib-knit beanie with a deep folded cuff. Pull it down over your ears or roll it up for a shorter fit.',
  },
  {
    id: 'ivory-maxi',
    name: 'Ife Lace Maxi Dress',
    price: 80000,
    category: 'dresses',
    fit: 'women',
    color: 'Ivory',
    description:
      'Sweeping bands of hand-worked crochet lace trace a floor-length silhouette. Layer this sheer dress over a slip or bikini.',
  },
  {
    id: 'indigo-vest',
    name: 'Indigo Argyle Vest',
    price: 28500,
    category: 'tops',
    fit: 'unisex',
    color: 'Navy & rust',
    description:
      'A sleeveless navy sweater vest with a deep V-neck and contrasting argyle stitching. Pair it with a crisp shirt or wear it on its own.',
  },
  {
    id: 'sorbet-mini',
    name: 'Sorbet Mini Dress',
    price: 46000,
    category: 'dresses',
    fit: 'women',
    color: 'Coral, tangerine & lemon',
    description:
      'A square neckline and wide straps balance a fitted mini skirt. Rows of textured shell stitches alternate between coral, tangerine and yellow.',
  },
  {
    id: 'bloom-cardigan',
    name: 'Bloom Patchwork Cardigan',
    price: 58000,
    category: 'tops',
    fit: 'women',
    color: 'Lilac & plum',
    description:
      'Each floral square is crocheted separately, then joined with cream edging. A fold-over collar and wide cuffs finish this cropped cardigan.',
  },
  {
    id: 'shell-bikini',
    name: 'Tide Shell Bikini',
    price: 26000,
    category: 'bikinis',
    fit: 'women',
    color: 'Ocean blue & cream',
    description:
      'A crochet bikini with raised shell motifs, scalloped blue trim and adjustable side ties. The set includes a matching top and bottoms.',
  },
];
export const products = items.map((item) => ({
  ...item,
  path: local('/products/' + item.id + '/'),
  image: local('/images/' + item.id + '.webp'),
  sizes:
    item.category === 'hats' ? ['One size', 'Custom'] : ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'],
}));
export type Product = (typeof products)[number];
export function selection(key: Collection) {
  return products.filter((p) => (key === 'new-in' ? p.fresh : p.category === key || p.fit === key));
}
export const indexable = [
  ...[
    '/',
    '/shop/',
    '/our-story/',
    '/help/',
    '/size-guide/',
    '/privacy/',
    ...categories.map((id) => '/collections/' + id + '/'),
  ].map(local),
  ...products.map((p) => p.path),
];
