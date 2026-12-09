import { useEffect, useMemo, type Ref } from 'react'
import type { Group } from 'three'
import { getTeam } from '../data/teams'
import { buildApex26, WHEEL_POSITIONS, type Apex26Geometry } from './apex26'
import { createAccentMaterial, createLiveryMaterial, createSharedMaterials, type CarMaterials } from './materials'

// Geometry and shared materials are built once and live as long as the film:
// every car on the grid reuses them, only the livery differs.
let geometry: Apex26Geometry | null = null
let shared: CarMaterials | null = null
const getGeometry = () => (geometry ??= buildApex26())
const getShared = () => (shared ??= createSharedMaterials())

export interface ApexCarProps {
  readonly teamId: string
  readonly ref?: Ref<Group>
  /** Refs to the four wheel groups (FR, FL, RR, RL). Left wheels are turned around: spin them with a negated angle. */
  readonly wheelRefs?: readonly Ref<Group>[]
  readonly position?: readonly [number, number, number]
  readonly rotationY?: number
}

export function ApexCar({ teamId, ref, wheelRefs, position = [0, 0, 0], rotationY = 0 }: ApexCarProps) {
  const geo = getGeometry()
  const mat = getShared()
  const team = getTeam(teamId)

  const livery = useMemo(() => createLiveryMaterial(team.livery), [team])
  const accent = useMemo(() => createAccentMaterial(team.livery.accent), [team])
  const helmet = useMemo(() => createAccentMaterial(team.livery.primary), [team])
  useEffect(
    () => () => {
      livery.dispose()
      accent.dispose()
      helmet.dispose()
    },
    [livery, accent, helmet],
  )

  return (
    // dispose={null}: geometry and shared materials outlive any single car.
    <group ref={ref} position={position} rotation-y={rotationY} name={`car-${team.id}`} dispose={null}>
      <mesh geometry={geo.paint} material={livery} castShadow receiveShadow />
      <mesh geometry={geo.carbon} material={mat.carbon} castShadow receiveShadow />
      <mesh geometry={geo.black} material={mat.black} />
      <mesh geometry={geo.accent} material={accent} />
      <mesh geometry={geo.helmet} material={helmet} castShadow />
      <mesh geometry={geo.visor} material={mat.visor} />
      <mesh geometry={geo.light} material={mat.light} />
      {WHEEL_POSITIONS.map((w, i) => {
        const wheel = w.front ? geo.front : geo.rear
        return (
          <group key={i} position={w.position} rotation-y={w.left ? Math.PI : 0}>
            <group ref={wheelRefs?.[i]}>
              <mesh geometry={wheel.tyre} material={mat.tyre} castShadow receiveShadow />
              <mesh geometry={wheel.rim} material={mat.rim} />
              <mesh geometry={wheel.band} material={mat.band} />
            </group>
          </group>
        )
      })}
    </group>
  )
}
