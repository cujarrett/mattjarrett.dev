import { explain, route } from './policy'

describe('route', () => {
  it('merges patch, minor and digest updates once CI is green', () => {
    for (const kind of ['patch', 'minor', 'digest'] as const) {
      expect(route({ kind, pkg: 'most', ciGreen: true })).toEqual([
        'release',
        'wait',
        'capped',
        'major',
        'ci',
        'merge',
      ])
    }
  })

  it('lets a security fix skip the wait', () => {
    const path = route({ kind: 'security', pkg: 'most', ciGreen: true })
    expect(path).toContain('skip')
    expect(path).not.toContain('wait')
    expect(path.at(-1)).toBe('merge')
  })

  it('sends a major to a human before CI is asked', () => {
    expect(route({ kind: 'major', pkg: 'most', ciGreen: true })).toEqual([
      'release',
      'wait',
      'capped',
      'major',
      'review',
    ])
  })

  it('never opens a capped major', () => {
    expect(route({ kind: 'major', pkg: 'capped', ciGreen: true }).at(-1)).toBe('closed')
  })

  it('still merges a patch of a capped package', () => {
    expect(route({ kind: 'patch', pkg: 'capped', ciGreen: true }).at(-1)).toBe('merge')
  })

  it('sends every update of a blocked package to a human', () => {
    expect(route({ kind: 'patch', pkg: 'blocked', ciGreen: true }).at(-1)).toBe('review')
    expect(route({ kind: 'security', pkg: 'blocked', ciGreen: true }).at(-1)).toBe('review')
  })

  it('leaves the pull request open when CI fails', () => {
    expect(route({ kind: 'minor', pkg: 'most', ciGreen: false }).at(-1)).toBe('open')
  })
})

describe('explain', () => {
  it('says where a patch ends up', () => {
    expect(explain({ kind: 'patch', pkg: 'most', ciGreen: true })).toBe(
      'A patch update waits seven days. CI is green, so Renovate merges it.',
    )
  })

  it('says why a security fix on the deny list stops', () => {
    expect(explain({ kind: 'security', pkg: 'blocked', ciGreen: true })).toBe(
      'A security fix skips the wait. It is on the deny list, so it goes to a human.',
    )
  })
})
