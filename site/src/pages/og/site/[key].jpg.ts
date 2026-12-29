// Share images outside the Cars area, with the brand mark (see data/og-site.ts).
import type { APIRoute } from 'astro';
import { OG_SITE } from '../../../data/og-site';
import { sitePhotoCard, heroCard } from '../../../lib/og-cards';

export function getStaticPaths() {
  return OG_SITE.map((o) => ({ params: { key: o.key }, props: { o } }));
}

export const GET: APIRoute = async ({ props }) => new Response(new Uint8Array(await (props.o.title ? heroCard({ title: props.o.title, kicker: props.o.kicker ?? 'Leonida Racing', src: `../${props.o.src}` }) : sitePhotoCard(props.o.src as string))), { headers: { 'Content-Type': 'image/jpeg' } });
