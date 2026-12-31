import { TestBed } from '@angular/core/testing'
import { YamlCode, yamlTokens } from './yaml-code'

describe('yamlTokens', () => {
  it('colours a key and its string value', () => {
    expect(yamlTokens('  kind: Spa')).toEqual([
      { kind: 'plain', text: '  ' },
      { kind: 'key', text: 'kind' },
      { kind: 'mark', text: ': ' },
      { kind: 'string', text: 'Spa' },
    ])
  })

  it('tells numbers and booleans from strings', () => {
    expect(yamlTokens('replicas: 2').at(-1)).toEqual({ kind: 'constant', text: '2' })
    expect(yamlTokens('enabled: true').at(-1)).toEqual({ kind: 'constant', text: 'true' })
  })

  it('marks a list dash', () => {
    expect(yamlTokens('- path: /api/')[0]).toEqual({ kind: 'mark', text: '- ' })
  })

  it('keeps a comment line whole', () => {
    expect(yamlTokens('  # why')).toEqual([{ kind: 'comment', text: '  # why' }])
  })

  it('returns nothing for a blank line', () => {
    expect(yamlTokens('')).toEqual([])
  })
})

describe('YamlCode', () => {
  it('marks only the values it was given', () => {
    const fixture = TestBed.createComponent(YamlCode)
    fixture.componentRef.setInput('code', 'topicRef:\n  name: home-appliances\n  kind: Topic')
    fixture.componentRef.setInput('names', { 'home-appliances': 'workflow' })
    fixture.detectChanges()
    const tags = [...fixture.nativeElement.querySelectorAll('.tag')] as HTMLElement[]
    expect(tags.map((tag) => tag.textContent)).toEqual(['home-appliances'])
  })
})
