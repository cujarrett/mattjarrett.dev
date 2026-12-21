![demo](./media/demo.gif)

# [https://mattjarrett.dev](https://mattjarrett.dev)

## Run it locally

```bash
npm install
npm start
```

Open http://localhost:4200. The page reloads when a file changes.

The homelab section and some blog posts read live numbers from [homelab-stats](https://github.com/cujarrett/homelab-stats). Pick where they come from:

| Command | Stats from |
|---|---|
| `npm start` | The live site, `mattjarrett.dev` |
| `npm run start:local` | homelab-stats from source on `localhost:18080`. Start it first with `just dev` in that repo |

## Write a blog post

Each post is an Angular component, so a post can carry a live chart or a diagram the reader can run.

1. Make `src/app/blog/posts/<slug>/` with a component. Wrap its template in `<app-post-shell slug="<slug>">`.
2. Put the feature image at `public/posts/<slug>/feature.jpg`. Other images for the post go beside it.
3. Add the post to the top of the list in [src/app/blog/posts.ts](src/app/blog/posts.ts).

Its tile in the homepage blog section, its page at `/<slug>`, its link preview tags and its entry in `/rss.xml` all come from that list. The tile is drawn from the feature image and the title, in the post's `theme` colour.

## Checks

```bash
npm run ci      # format check, lint and unit tests
npm run build   # production build in dist/, one HTML file per page and post
```
