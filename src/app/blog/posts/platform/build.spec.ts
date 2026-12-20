import { race } from './build'

const step = (
  name: string,
  kind: string,
  where: 'pi' | 'aws' | 'entra' | 'app',
  seconds: number,
) => ({
  name,
  kind,
  where,
  seconds,
})

const workspaces = {
  count: 1,
  build: {
    totalSeconds: 42,
    steps: [
      step('NoSQL table', 'NoSql', 'aws', 30),
      step('API', 'Api', 'pi', 42),
      step('API running', 'Api', 'app', 32),
      step('Cache', 'Cache', 'pi', 0.4),
    ],
  },
  workflowBuild: {
    totalSeconds: 97,
    steps: [
      step('Durable workflow', 'WorkflowSpace', 'pi', 3),
      step('API', 'Api', 'pi', 13),
      step('Entra app', 'EntraApp', 'entra', 97),
    ],
  },
}

describe('race', () => {
  it('returns nothing without a build', () => {
    expect(race(null)).toBeNull()
  })

  it('orders steps fastest first and ends on the slowest shown', () => {
    const result = race(workspaces)!
    expect(result.steps.map((s) => s.name)).toEqual([
      'Cache',
      'Durable workflow',
      'NoSQL table',
      'API running',
    ])
    expect(result.total).toBe(32)
    expect(result.max).toBe(32)
    expect(result.ticks).toEqual([0, 8, 16, 24, 32])
  })

  it('labels a step under a second and still gives it a bar', () => {
    const cache = race(workspaces)!.steps[0]
    expect(cache.label).toBe('<1 s')
    expect(cache.width).toBeGreaterThan(1)
  })

  it('fills the row for a step that ends on the axis', () => {
    expect(race(workspaces)!.steps.at(-1)!.width).toBe(100)
  })
})
