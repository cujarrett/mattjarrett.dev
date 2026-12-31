import { Type } from '@angular/core'

export interface PostMeta {
  slug: string
  title: string
  // One sentence for the RSS feed and the link preview.
  description: string
  // ISO day the post was first published.
  date: string
  imageAlt: string
  // The post's palette: loud, flat colour on dark slate.
  // theme: the title, links and first chart series. second: the other chart series.
  theme: string
  second: string
  load: () => Promise<Type<unknown>>
}

// Newest first. Each post is its own lazy chunk.
// The feature image lives at /posts/<slug>/feature.jpg.
export const posts: PostMeta[] = [
  {
    slug: 'automerge',
    title: 'Automating Dependency Decisions',
    description:
      'I was approving every green dependency update anyway, so I turned that call into a policy.',
    date: '2026-10-06',
    theme: '#c8ff2e',
    second: '#6b7bff',
    imageAlt:
      'People stand on a rocky hilltop at dusk while white light trails arc across the frame in a long exposure.',
    load: () => import('./posts/automerge/automerge').then((m) => m.Automerge),
  },
  {
    slug: 'platform',
    title: 'My Bookshelf Developer Platform',
    description: 'A Kubernetes cluster on a bookshelf turned into a platform other people can use.',
    date: '2026-05-28',
    theme: '#4a82ff',
    second: '#ff2ec4',
    imageAlt:
      'Close-up of a small rack: a screen showing Grafana request counts above a Netgear switch cabled to four labelled Raspberry Pis.',
    load: () => import('./posts/platform/platform').then((m) => m.Platform),
  },
  {
    slug: 'i-pub-subd-my-sump-pump',
    title: "I Pub Sub'd my Sump Pump",
    description: 'My sump pump became a live event stream with four short files and a Saturday.',
    date: '2026-05-09',
    theme: '#19e0e6',
    second: '#ff7a1a',
    imageAlt:
      'A small server rack on a dark bookshelf with network cables looping out of it, and a sunlit window and leather couch blurred behind.',
    load: () => import('./posts/i-pub-subd-my-sump-pump/sump-pump').then((m) => m.SumpPump),
  },
  {
    slug: 'homelab',
    title: 'How I Spent $1,500 to Save $7 a Month on AWS',
    description:
      'My first homelab: four Raspberry Pis on a bookshelf, and what I learned from them.',
    date: '2026-04-14',
    theme: '#ffb02e',
    second: '#8f6bff',
    imageAlt:
      'A small black server rack on a dark bookshelf lit in blue, with a Grafana screen on top, a network switch, four Raspberry Pis and a potted plant beside it.',
    load: () => import('./posts/homelab/homelab').then((m) => m.Homelab),
  },
]

export const featureImage = (slug: string) => `/posts/${slug}/feature.jpg`
