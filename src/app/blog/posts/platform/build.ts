import { BuildStep, PlatformStats } from '../../../homelab/stats'

export interface RaceStep extends BuildStep {
  label: string
  // Bar length from 0 to 100, against the end of the axis.
  width: number
}

export interface Race {
  total: number
  max: number
  ticks: number[]
  steps: RaceStep[]
}

// A slower step would stretch the axis and dwarf the rest.
const MAX_SHOWN_SECONDS = 45

// The sandbox build as rows, fastest first.
// An API or web app counts from when it serves traffic, so its resource row is left out.
export function race(workspaces: PlatformStats['workspaces']): Race | null {
  if (!workspaces) return null
  const flow = workspaces.workflowBuild
  const names = new Set(workspaces.build.steps.map((step) => step.name))
  // The workflow build only adds the steps the main build lacks.
  const extra = (flow?.steps ?? []).filter((step) => !names.has(step.name))
  const steps = [...workspaces.build.steps, ...extra]
    .filter((step) => !((step.kind === 'Api' || step.kind === 'Spa') && step.where !== 'app'))
    .filter((step) => step.seconds <= MAX_SHOWN_SECONDS)
    .sort((a, b) => a.seconds - b.seconds)
  if (steps.length === 0) return null

  const total = Math.max(...steps.map((step) => step.seconds))
  const max = Math.max(4, Math.ceil(total / 4) * 4)
  return {
    total,
    max,
    ticks: [0, max / 4, max / 2, (3 * max) / 4, max],
    steps: steps.map((step) => ({
      ...step,
      label: step.seconds < 1 ? '<1 s' : `${Math.round(step.seconds)} s`,
      // A step under a second still gets a bar wide enough to see.
      width: (Math.max(step.seconds, 0.6) / max) * 100,
    })),
  }
}
