import { yamlTokens } from './yaml-code'

describe('yamlTokens', () => {
  it('colours a key and its string value', () => {
    expect(yamlTokens('  kind: Spa')).toEqual([
      { kind: 'plain', text: '  ' },
      { kind: 'key', text: 'kind' },
      { kind: 'plain', text: ': ' },
      { kind: 'string', text: 'Spa' },
    ])
  })

  it('tells numbers and booleans from strings', () => {
    expect(yamlTokens('replicas: 2').at(-1)).toEqual({ kind: 'constant', text: '2' })
    expect(yamlTokens('enabled: true').at(-1)).toEqual({ kind: 'constant', text: 'true' })
  })

  it('marks a list dash', () => {
    expect(yamlTokens('- path: /api/')[0]).toEqual({ kind: 'dash', text: '- ' })
  })

  it('keeps a comment line whole', () => {
    expect(yamlTokens('  # why')).toEqual([{ kind: 'comment', text: '  # why' }])
  })

  it('returns nothing for a blank line', () => {
    expect(yamlTokens('')).toEqual([])
  })
})
