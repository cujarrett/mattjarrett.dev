// Writes the blog's feed into the finished build. `npm run build` runs it after Angular.
import { writeFileSync } from 'node:fs'
import { posts } from './src/app/blog/posts.ts'

const SITE = 'https://mattjarrett.dev'

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const items = posts.map(
  (post) => `    <item>
      <title>${escape(post.title)}</title>
      <link>${SITE}/${post.slug}/</link>
      <guid>${SITE}/${post.slug}/</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${escape(post.description)}</description>
    </item>`,
)

writeFileSync(
  'dist/mattjarrett-dev/browser/rss.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Matt Jarrett</title>
    <link>${SITE}/blog/</link>
    <description>Posts from Matt Jarrett's blog.</description>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
${items.join('\n')}
  </channel>
</rss>
`,
)
