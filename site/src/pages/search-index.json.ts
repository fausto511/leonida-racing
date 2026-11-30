// Site search index (Fausto 30.11.2026): cars, lap times and pages, built with the site.
// Loaded by the header suggestions and /search/ on first use (scripts/site-search.ts).
import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../data/search-index';

export const GET: APIRoute = () => new Response(JSON.stringify(buildSearchIndex()), { headers: { 'Content-Type': 'application/json' } });
