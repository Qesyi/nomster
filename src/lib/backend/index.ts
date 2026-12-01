import { DEMO } from '../env'
import { demoBackend } from './demo'
import { liveBackend } from './live'
import type { Backend } from './types'

export const backend: Backend = DEMO ? demoBackend : liveBackend
export type { Backend } from './types'
