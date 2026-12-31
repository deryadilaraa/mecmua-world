# mecmûa — public website

Open https://deryadilaraa.github.io/mecmua-world/

This is a public copy of the mecmua.world website. It opens without a Cloudflare login. The original repository and Cloudflare service remain separate.

## Publishing

Edit files in `dist/` and commit to `main`. GitHub Actions publishes that folder to GitHub Pages automatically. No build step is needed.

## Collections

The consolidated catalogue lives at `/collections/`. Update `dist/collections/catalogue.js` to edit the collection. Keep each record's ID unique and use one of the four collection types: `archive`, `directory`, `library`, or `shop`. Image and destination paths are relative to the collections page or can be full HTTPS URLs.

Prices and descriptions in the Shop are copied from the Atelier catalogue. To use a hosted checkout, set the item's URL and action label to the confirmed product or checkout link.

## Preview scope

The site, navigation, imagery, search, and browser-based features are available. Library editing and server-stored findings are not enabled on this static copy. Existing browser saves remain local to the browser and origin where they were made.

## Local preview

Run `python3 -m http.server 8000 --directory dist` and open http://localhost:8000/.

## My Year Wheel

The complete editor lives at `dist/year-wheel/` and is served directly by GitHub Pages. It requires no ChatGPT Site or external app host. Calendar entries, palette and centre image are saved in the current browser; export entries to move them elsewhere. The site's demo account dialog is not authentication and must not be used to secure member data. The original Mecmûa Worker repository contains the verified Access and D1 member version for when actual member sign-in is configured.
