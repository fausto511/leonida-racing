// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { vehicleOptions, vehicleLastmod, standoutNoindexPaths, VEHICLE_NOINDEX } from './src/data/vehicles.ts';
import { dataNoindexPaths } from './src/data/rankings.ts';
import { labDraftPaths } from './src/data/labs.ts';
import { contentDates } from './scripts/content-dates.mjs';
import { searchGuideIndex } from './scripts/search-guide-index.mjs';
import { metaLengthCheck } from './scripts/meta-length-check.mjs';

// lastmod = latest of database change, new text, new photo (Fausto 27.11.2026)
const textPhotoDates = contentDates();

// noindex pages that must stay out of the sitemap (RS-0050): vehicles without
// an official release (leak-only) and the submit form until launch day.
const noindexVehiclePaths = vehicleOptions.filter((v) => !v.releaseId || VEHICLE_NOINDEX.has(v.id)).map((v) => `/cars/vehicles/${v.id}/`);
// Rankings, New cars and family pages stay out until enough data/copy exists (Fausto 2026-10-08).
const noindexDataPaths = dataNoindexPaths();
// Standout pages stay noindex + out of the sitemap until their location is checked in game (DEC-0256, 02.12.2026).
const noindexStandoutPaths = standoutNoindexPaths();

// Eigene Domain leonidaracing.com (DEC-0081, angebunden 2026-09-27): Seite
// liegt auf der Root, daher kein `base` mehr. Vorher: GitHub-Pages-
// Projektseite unter https://fausto511.github.io/gellhorn-racing/ mit
// base '/gellhorn-racing'. robots.txt, llms.txt, canonical und og:url folgen
// `site` automatisch.
const base = '/';

export default defineConfig({
  site: 'https://leonidaracing.com',
  base,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // Inline all CSS into each page: no render-blocking stylesheet requests
    // (PageSpeed, 2026-10-03). GitHub Pages only caches for 10 min anyway.
    inlineStylesheets: 'always',
  },
  integrations: [
    // writes dist/search-guide.json from the rendered guide pages (site search, 01.12.2026)
    searchGuideIndex(),
    // lists pages whose <title> > 60 or meta description > 160 characters (RS-0111 rule, warns only)
    metaLengthCheck(),
    sitemap({
      // /account/ and /moderator/ are private/internal, not content for
      // search -- excluded from the sitemap and separately set to
      // noindex on the page itself (see Base.astro).
      // /community/tracks/ stays out while it only shows sample data (noindex); overview, crews, events indexable since 2026-10-14 (Fausto).
      // /cars/compare/ carries noindex (any car combination is thin content), so it stays out too (04.11.2026).
      // Forwarding pages (/time-attack/, /tracks/…, the old /cars/vehicles/vapid-caracara/)
      // are not content either.
      // lastmod only where a real change date exists (vehicle pages, 04.11.2026); other pages get none
      // rather than a misleading build date.
      serialize(item) {
        const id = item.url.match(/\/cars\/vehicles\/([^/]+)\/$/)?.[1];
        const dates = id ? [vehicleLastmod[id], textPhotoDates[id]].filter(Boolean).map((d) => new Date(d).getTime()) : [];
        if (dates.length) item.lastmod = new Date(Math.max(...dates)).toISOString();
        return item;
      },
      filter: (page) =>
        !page.includes('/account/') && !page.includes('/moderator/') && !page.endsWith('/search/') && !page.includes('/community/tracks/') && !page.includes('/community/events/share/') &&
        !page.endsWith('/time-attack/') && !page.endsWith('/cars/rankings/') && !page.includes('/tracks/') && !page.includes('/report/') && !page.includes('/report-content/') && !page.endsWith('/legal/') && !page.endsWith('/privacy/') && !page.endsWith('.txt') &&
        !page.endsWith('/cars/vehicles/bravado-banshee-gts/') && !page.endsWith('/cars/vehicles/buckingham-windsor/') && !page.endsWith('/cars/vehicles/canis-seminole-frontier/') && !page.endsWith('/cars/vehicles/canis-terminus/') && !page.endsWith('/cars/vehicles/declasse-sabre-turbo/') && !page.endsWith('/cars/vehicles/lampadati-novak/') && !page.endsWith('/cars/vehicles/obey-omnis-e-gt/') && !page.endsWith('/cars/vehicles/obey-tailgater/') && !page.endsWith('/cars/vehicles/ubermacht-sentinel-xs/') && !page.endsWith('/cars/vehicles/vapid-dominator-gtx/') && !page.endsWith('/cars/vehicles/zirconium-stratum/') && !page.endsWith('/cars/vehicles/vapid-caracara/') && !page.endsWith('/cars/classes/sports-classics/') && !page.endsWith('/cars/rankings/fastest/sports-classics/') && !page.endsWith('/cars/vehicles/enus-jubilee/') && !page.endsWith('/cars/vehicles/enus-windsor/') && !page.endsWith('/cars/vehicles/vapid-contender/') && !page.endsWith('/cars/vehicles/ubermacht-zion-cabrio/') && !page.endsWith('/cars/vehicles/dundreary-sirius/') && !page.endsWith('/cars/vehicles/ubermacht-sentinel-classic-cabrio/') && !page.endsWith('/cars/vehicles/albany-buccaneer-custom/') && !page.endsWith('/cars/vehicles/karin-sultan/') && !page.endsWith('/cars/vehicles/grotti-furia/') && !page.endsWith('/cars/vehicles/pegassi-zorrusso/') && !page.endsWith('/cars/vehicles/enus-paragon-r/') && !page.endsWith('/cars/vehicles/vapid-chino/') && !page.endsWith('/cars/vehicles/declasse-tornado/') && !page.endsWith('/cars/vehicles/declasse-moonbeam/') && !page.endsWith('/cars/vehicles/mammoth-patriot-mil-spec/') && !page.endsWith('/cars/manufacturers/enus/') && !page.endsWith('/time-attack/submit/') && !page.endsWith('/time-attack/rules/') && !page.endsWith('/cars/compare/') &&
        !noindexVehiclePaths.some((p) => page.endsWith(p)) && !noindexDataPaths.some((p) => page.endsWith(p))
          && !noindexStandoutPaths.some((p) => page.endsWith(p))
          && !labDraftPaths().some((p) => page.endsWith(p)) // Labs drafts (Fausto 10.12.2026)
          && !page.endsWith('/map/'), // Leonida Map: noindex until Fausto releases it (18.12.2026)
    }),
  ],
  // Forwarding URLs (/time-attack/ and the old /tracks/gellhorn-international-raceway/)
  // are real pages now (src/components/RedirectPage.astro) instead of
  // Astro's `redirects`, whose generated page flashed white (2026-09-26).
});
