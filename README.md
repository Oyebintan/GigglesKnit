# GigglesKnit

[Visit the store on GitHub Pages](https://oyebintan.github.io/GigglesKnit/)

GiggleKnit is a mobile-friendly shop for made-to-order crochet and knitwear in Nigeria. The site uses Astro, TypeScript and static HTML. Customers browse pieces priced from ₦7,000 to ₦80,000, save favourites and send an itemised order request to **+234 701 766 9954** on WhatsApp. Customers can also reach the store on [Instagram](https://www.instagram.com/_sheisiteoluwa_/).

![GiggleKnit daisy crochet set and unisex striped shirt](public/images/studio.webp)

## Run locally

Use Node.js 24 and npm. The lockfile pins the dependencies.

```sh
npm ci
npm run dev
```

Open <http://localhost:4321/>. The wishlist and bag use browser storage. The static catalogue is bundled with the site. Supabase provides live updates and new photos.

## How ordering works

1. Choose a size on a product page or in **Quick add**. The **Size guide** opens in place. Select **Custom** to open the optional measurement fields. Fit notes are saved per item in the browser and included in the WhatsApp draft.
2. Add the piece to the bag. Each size has a separate quantity and line total.
3. Choose **Checkout on WhatsApp**. The link opens a draft with the products, sizes, quantities, photo links, subtotal and a request to confirm delivery.
4. The customer reviews and sends the draft. The seller checks prices, availability, fit, delivery and timing before taking payment.

Use **Save order with photos** in the bag to download a JPEG and attach it in WhatsApp. Click-to-chat cannot attach files automatically.

There is no payment processor, stock reservation or order database. The chat is the order channel. Check prices against the catalog because customers can edit WhatsApp drafts.

## 3D and AR previews

Open **3D & AR** on a product photo to rotate the mannequin or jump to either side or the back. **View in your space** appears on compatible devices over HTTPS. The models are illustrations based on the front photos. Unseen details and dimensions are estimates. Shoppers can request actual photos through the existing WhatsApp link.

The viewer and model load only on request. Each original photo in `public/images` has a matching `.glb` in `public/models` with the same filename stem. New or replaced photos without a matching model keep the standard photo and zoom controls. Each model maps its original front photo onto a product-specific mesh. Side and back panels use sections of the same knit. To update a model, fit its outlines and texture coordinates to the new photo in `scripts/models`, run `node scripts/models/designs.mjs` and check all four angles before publishing.

## Edit the shop

| File                                                 | Purpose                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| [src/catalog.ts](src/catalog.ts)                     | Sizes, collections, WhatsApp and Instagram                         |
| [public/images](public/images)                       | Product images named after their IDs, plus the wide campaign image |
| [src/pages/index.astro](src/pages/index.astro)       | Homepage, shoppable campaign, new arrivals and category images     |
| [src/scripts/shop.ts](src/scripts/shop.ts)           | Search terms, wishlist, bag and checkout                           |
| [src/layouts/Layout.astro](src/layouts/Layout.astro) | Navigation, drawers, footer, metadata and store schema             |
| [src/styles/global.css](src/styles/global.css)       | Shared type, palette, spacing, interaction and motion styles       |
| [src/pages](src/pages)                               | Individual pages, customer guidance, sitemap and robots file       |

## Test a release

```sh
npx playwright install chromium
npm run verify
npm run preview
```

The tests can also use system Chromium at `/usr/bin/chromium`, the default Edge installation on Windows, or a browser path in `CHROMIUM_PATH`. The verification command runs Astro diagnostics, builds the static pages and tests the output in Chromium using the content security policy in `public/_headers`. It checks local links, metadata, structured data, prices, mobile navigation, search, sorting, saved items, motion preferences, responsive widths and the WhatsApp link. No test sends a message.

Run `npm run format` to format source files. The lockfile overrides two transitive SVG tooling dependencies for patched releases. Revisit those overrides when upgrading Astro and SVGO.

## GitHub Pages

The public store runs at **https://oyebintan.github.io/GigglesKnit/**. GitHub publishes the root of the `gh-pages` branch over HTTPS. The `main` branch contains the source. Pushing source changes alone does not publish a release.

For other source changes outside the automatic publishing paths, after pushing to `main`, run `npm run publish:pages` from a clean checkout with Chromium installed and GitHub push access. This builds for the project subdirectory, tests it, and pushes the contents of `dist` to `gh-pages` without force-pushing. GitHub then runs [Pages build and deployment](https://github.com/Oyebintan/GigglesKnit/actions).

Use `npm run verify:pages` for the same checks without publishing. The [sitemap](https://oyebintan.github.io/GigglesKnit/sitemap.xml) includes the project path. Submit this exact URL in Search Console since the domain-level robots file is outside this repository.

## Other hosting options

1. Check the sample designs and prices with the maker. The initial mannequin images are AI-generated design illustrations. Verify that each piece can be supplied as shown or replace its image with a product photo. Confirm sizing, the business description, delivery, privacy, returns and exchange terms.
2. Connect this repository to a static host at the site root. Use Node 24, `npm ci`, `npm run build` and output directory `dist`. Netlify settings are included. Use the host’s static 404 handling and keep trailing slashes.
3. Set **SITE_URL** to the final public HTTPS origin before building. See [.env.example](.env.example). Vercel, Netlify and Cloudflare Pages origins are detected when available. A local build without a host uses local URLs for the sitemap. Rebuild after changing domains.
4. Serve over HTTPS. Netlify and Cloudflare Pages read [public/_headers](public/_headers). Replicate those headers if your host uses a different format.
5. Test the published link on a phone and confirm the recipient in WhatsApp. Review `/robots.txt` and `/sitemap.xml` on the live domain.

## Search visibility

Each product has a crawlable URL, unique metadata, a canonical link, an Open Graph image and Product, Offer and BreadcrumbList structured data. Collection pages include ItemList data. The sitemap lists public pages and product photos. The wishlist and error page are excluded. There are no invented reviews or live inventory claims.

After launch, verify the domain in Google Search Console, submit the public sitemap URL and check a product URL with Google's Rich Results Test. Check indexing and search queries as data becomes available.
