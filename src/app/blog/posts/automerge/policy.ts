export type Kind = 'patch' | 'minor' | 'digest' | 'major' | 'security'
// most: no special rule. capped: a ceiling on majors. blocked: never automerged.
export type Pkg = 'most' | 'capped' | 'blocked'
export type Stop =
  'release' | 'wait' | 'skip' | 'capped' | 'closed' | 'major' | 'review' | 'ci' | 'open' | 'merge'

export interface Update {
  kind: Kind
  pkg: Pkg
  ciGreen: boolean
}

// The stops one update visits, in order. The last one is where it ends up.
export function route({ kind, pkg, ciGreen }: Update): Stop[] {
  const path: Stop[] = ['release', kind === 'security' ? 'skip' : 'wait', 'capped']
  if (pkg === 'capped' && kind === 'major') return [...path, 'closed']
  path.push('major')
  if (kind === 'major' || pkg === 'blocked') return [...path, 'review']
  path.push('ci')
  return [...path, ciGreen ? 'merge' : 'open']
}

const NAMES: Record<Kind, string> = {
  patch: 'A patch update',
  minor: 'A minor update',
  digest: 'A digest update',
  major: 'A major update',
  security: 'A security fix',
}

// One plain sentence pair for screen readers and for readers with no JS.
export function explain(update: Update): string {
  const start = `${NAMES[update.kind]} ${update.kind === 'security' ? 'skips the wait' : 'waits seven days'}.`
  switch (route(update).at(-1)) {
    case 'closed':
      return `${start} That version is on hold, so no pull request opens.`
    case 'review':
      return update.pkg === 'blocked'
        ? `${start} It is on the deny list, so it goes to a human.`
        : `${start} Majors go to a human.`
    case 'open':
      return `${start} CI fails, so the pull request stays open for a human.`
    default:
      return `${start} CI is green, so Renovate merges it.`
  }
}
