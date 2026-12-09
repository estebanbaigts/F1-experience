import type { DeviceHints } from '../config/quality'

interface NetworkInformationLike {
  readonly effectiveType?: string
  readonly saveData?: boolean
}

export function hasWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    const ok = gl !== null
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return ok
  } catch {
    return false
  }
}

export function readDeviceHints(): DeviceHints {
  const connection = (navigator as Navigator & { connection?: NetworkInformationLike }).connection
  return {
    coarsePointer: window.matchMedia('(pointer: coarse)').matches,
    viewportWidth: window.innerWidth,
    hardwareConcurrency: navigator.hardwareConcurrency || 4,
    effectiveType: connection?.effectiveType,
    saveData: connection?.saveData,
  }
}
