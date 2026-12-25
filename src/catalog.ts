import catalog from './products.json';
import { local } from './path';
export const phone = '2347017669954';
export const instagramHandle = '_sheisiteoluwa_';
export const instagram = 'https://www.instagram.com/' + instagramHandle + '/';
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
export type Item = {
  id: string;
  photo?: string;
  name: string;
  price: number;
  color: string;
  description: string;
  category: 'hats' | 'dresses' | 'tops' | 'bikinis';
  fit: 'women' | 'unisex';
  fresh?: boolean;
};
const items: Item[] = catalog as Item[];
const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'];
export const makeProduct = (item: Item) => ({
  ...item,
  path: local('/products/' + item.id + '/'),
  image: local('/images/' + (item.photo ?? item.id + '.webp')),
  sizes: item.category === 'hats' ? ['One size', ...sizes] : sizes,
});
export const products = items.map(makeProduct);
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
    ...categories.filter((id) => selection(id).length).map((id) => '/collections/' + id + '/'),
  ].map(local),
  ...products.map((p) => p.path),
];
