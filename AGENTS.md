# mattjarrett.dev

Personal portfolio site built with Angular (signals, standalone components, OnPush). It ships as a static SPA in an nginx image and runs on a self-hosted Kubernetes cluster (k3s on Raspberry Pi). The homelab section reads live numbers from [homelab-stats](https://github.com/cujarrett/homelab-stats), which nginx proxies at `/api/stats/`.

- **Namespace**: `mattjarrett-dev`
- **nginx config**: the homelab `Spa` composition generates it. This repo ships none.
- **Colours**: follow [Dashboard Colors → Website](https://github.com/cujarrett/homelab/blob/main/cluster/monitoring/dashboard-colors.md#website). Loud, flat colours. No pastels
- **Angular instructions**: See [.github/instructions/angular.instructions.md](.github/instructions/angular.instructions.md)

### Key Files

| File | Purpose |
|------|---------|
| `Dockerfile` | Multi-stage build: Angular CLI, then the `base-nginx` image |
| `src/app/home/` | The home page: hero, about, homelab, blog, portfolio, contact and nav |
| `src/app/blog/` | Blog posts, each served at `/<slug>`. One folder per post under `posts/`, listed in `posts.ts` |
| `proxy.live.json`, `proxy.local.json` | Dev-server proxies for `/api/stats/`. `npm start` uses the live one, `npm run start:local` the local one |

## Rules

- **Never run `git commit`, `git push`, or any git command that writes to or modifies repository history or remotes.** If a task requires committing or pushing, stop and tell the user to run the git command manually.
- **Never add a `Co-Authored-By` trailer or a "Generated with Claude Code" line** to commit messages or PR descriptions, including in suggested commit messages. Commits are authored by the user alone.
- **When debugging, always list every command used** - show the command, what it does, and why - so the user can learn the debugging workflow. Do this inline as you debug, not as a summary at the end.
- **Scrutinize every new piece of complexity.** Each new dependency, file, setting, hook or abstraction has to earn its place. Before adding one, ask whether you can skip it or reuse what's already here. If something feels too complex, say so.

### Screen sizes

- **14 inch MacBook Pro: pages fit without scrolling wherever possible.** That is 1512 x 861 inside the browser, footer included.
- **iPhone 14 Pro: every page is painless.** That is 393 x 660 inside Safari, with no sideways scrolling and the main action on the first screen.
- **Apple Studio Display: the page scales up to fill it.** That is 2560 x 1300 inside the browser. Sizes are in rem and the root font size grows with the window.
- Check all three sizes before calling a layout change done.

### Pre-commit safety check

Before telling the user to commit, always run `/security-review`. It reviews the pending changes on the current branch for security issues. Once it confirms the changes are safe, offer the user a suggested commit message - do not run `git commit` yourself.

## Build & Run

```bash
# Install dependencies
npm install

# Serve locally with hot reload
npm start

# Production build
npm run build

# Build & run Docker image locally
docker build -t mattjarrett-dev .
docker run -p 8080:80 mattjarrett-dev
```
