import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const posts = await getCollection('blog');

  return rss({
    title: 'ミヤモトのいい波乗りたいラジオ - ブログ',
    description: 'ポッドキャストから生まれたブログ記事',
    site: context.site!,
    items: posts
      .sort((a, b) => b.data.date.localeCompare(a.data.date))
      .map((post) => ({
        title: post.data.title,
        pubDate: new Date(post.data.date),
        link: `/web/blog/${post.id}/`,
        description: post.data.description || '',
      })),
    customData: '<language>ja</language>',
  });
}
