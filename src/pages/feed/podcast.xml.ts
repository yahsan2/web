import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const episodes = await getCollection('episodes');

  return rss({
    title: 'ミヤモトのいい波乗りたいラジオ',
    description: 'サーフィン好きのミヤモトがお届けするポッドキャスト',
    site: context.site!,
    items: episodes
      .sort((a, b) => b.data.date.localeCompare(a.data.date))
      .map((ep) => ({
        title: ep.data.title,
        pubDate: new Date(ep.data.date),
        link: `/web/podcast/${ep.id}/`,
        description: ep.data.description || '',
      })),
    customData: '<language>ja</language>',
  });
}
