# GigglesKnit

[Visit the store on GitHub Pages](https://oyebintan.github.io/GigglesKnit/)

GiggleKnit is a mobile-friendly shop for made-to-order crochet and knitwear in Nigeria. The site uses Astro, TypeScript and static HTML. Customers browse 12 pieces priced from ₦7,000 to ₦80,000, save favourites and send an itemised order request to **+234 701 766 9954** on WhatsApp.

![GiggleKnit daisy crochet set and unisex striped shirt](public/images/studio.webp)

## Run locally

Use Node.js 24 and npm. The lockfile pins the dependencies.

```sh
npm ci
npm run dev
```

Open <http://localhost:4321/>. The wishlist and bag use browser storage. The catalog, styles, fonts and images load from the same site.

## Mobile studio

Open [the owner dashboard](https://oyebintan.github.io/GigglesKnit/admin/) on a trusted phone over HTTPS. The static sign-in screen is public. GitHub checks the credential and enforces repository write permissions on every commit. Only Oyebintan should have write access. The UI checks the numeric owner ID, but GitHub permissions are the security boundary. Do not add other writers or host untrusted scripts anywhere on the same github.io origin.

1. Sign in as Oyebintan on GitHub. [Create a fine-grained token](https://github.com/settings/personal-access-tokens/new) named GiggleKnit phone with a short expiration. Choose Oyebintan, **Only select repositories → GigglesKnit**, then **Repository permissions → Contents → Read and write**. Keep the automatic metadata permission. No workflow or admin permission is needed.
2. Paste the token only into the verified studio page. Never send it in chat. Set a unique password of at least 12 characters and tap **Unlock catalogue**. Each browser needs setup once. The password encrypts the token locally with PBKDF2 and AES-GCM. GitHub issues the underlying credential, which can write repository contents beyond the catalogue. Use a password manager.
3. Tap **Add design** or **Edit**. Photos are centre-cropped to 4:5 JPEG. Check the preview, then **Save & publish**. **Remove design** asks for confirmation. At least one design must remain. Old photo files remain public for existing orders. The campaign banner is independent.
4. Check [Publishing](https://github.com/Oyebintan/GigglesKnit/actions/workflows/catalog.yml). A save creates a commit on main. GitHub Actions rebuilds the storefront, sitemap and product pages and publishes through gh-pages. Allow a few minutes for caches. If another edit intervenes, reload and reapply your changes. A failed build leaves the previous published site in place. Re-run the workflow after resolving any error.
5. Lock when finished. The page locks after 15 minutes of inactivity. For a lost phone or compromised credential, revoke it in [GitHub settings](https://github.com/settings/personal-access-tokens). For expiration or a forgotten password, revoke the old token, choose **Forget this device**, and repeat setup. Clearing browser storage removes local access.

Pull main before working locally so mobile edits are preserved. After pushing catalogue changes, let the workflow publish automatically.

## Local catalogue dashboard

After installing dependencies, run `npm run admin` and open <http://127.0.0.1:4322/> on the same computer. Use a trusted computer and stop the editor with Ctrl+C when finished. It binds only to loopback. Never forward this port or host the editor publicly.

Add a design with a unique name, price, colour, category, fit, description and a JPEG, PNG or WebP under 10 MB. Photos are cropped to 4:5 and saved as WebP. Check the crop before publishing. Removing a design updates [src/products.json](src/products.json) and keeps its photo so shared photo links still work. Keep at least one design. The homepage campaign photograph is separate and does not change automatically.

Check your changes with `npm run dev`. Review the changes before publishing from the repository with GitHub write access.

```sh
git add src/products.json public/images
git diff --cached --stat
git commit -m "Update GiggleKnit catalogue"
git push origin main
```

## How ordering works

1. Choose a size on a product page. Select **Custom** to discuss measurements.
2. Add the piece to the bag. Each size has a separate quantity and line total.
3. Choose **Checkout on WhatsApp**. The link opens a draft with the products, sizes, quantities, photo links, subtotal and a request to confirm delivery.
4. The customer reviews and sends the draft. The seller checks prices, availability, fit, delivery and timing before taking payment.

Use **Save order with photos** in the bag to download a JPEG and attach it in WhatsApp. Click-to-chat cannot attach files automatically.

There is no payment processor, stock reservation or order database. The chat is the order channel. Check prices against the catalog because customers can edit WhatsApp drafts.

## Edit the shop

| File                                                 | Purpose                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| [src/catalog.ts](src/catalog.ts)                     | Sizes, collections and WhatsApp destination                        |
| [public/images](public/images)                       | Product images named after their IDs, plus the wide campaign image |
| [src/pages/index.astro](src/pages/index.astro)       | Homepage, shoppable campaign, new arrivals and category images     |
| [src/scripts/shop.ts](src/scripts/shop.ts)           | Search terms, wishlist, bag, motion controls and checkout          |
| [src/layouts/Layout.astro](src/layouts/Layout.astro) | Navigation, drawers, footer, metadata and store schema             |
| [src/styles/global.css](src/styles/global.css)       | Shared type, palette, spacing, interaction and motion styles       |
| [src/pages](src/pages)                               | Individual pages, customer guidance, sitemap and robots file       |

For a new design, add an entry to the catalog and a matching WebP image in a 4:5 portrait crop. Keep published IDs stable so saved bags and shared links continue working. Set `fresh: true` to feature a piece in New In. Review homepage image choices, search terms and test counts when changing the range. If the contact number changes, update visible text, metadata and checkout assertions too.

## Test a release

```sh
npx playwright install chromium
npm run verify
npm run preview
```

The tests also support a system Chromium at `/usr/bin/chromium` or a browser path in `CHROMIUM_PATH`. The verification command runs Astro diagnostics, builds the static pages and tests the output in Chromium using the content security policy in `public/_headers`. It checks local links, metadata, structured data, prices, mobile navigation, search, sorting, saved items, motion preferences, responsive widths and the WhatsApp link. No test sends a message.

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
