import { useGLTF } from '@react-three/drei'
import { useMemo, type Ref } from 'react'
import { Mesh, type Group } from 'three'
import { getTeam, type TeamModel } from '../data/teams'
import { carRigs, rigInstance, rigWheels } from './carRig'
import { ApexCar } from './ApexCar'

export interface TeamCarProps {
  readonly teamId: string
  readonly ref?: Ref<Group>
  readonly position?: readonly [number, number, number]
  readonly rotationY?: number
}

/**
 * A team's car: the licensed 3D model when the team has one, otherwise the procedural
 * APEX-26 in the team's livery colours. Suspends while the model downloads.
 */
export function TeamCar({ teamId, ...props }: TeamCarProps) {
  const team = getTeam(teamId)
  return team.model ? <ModelCar model={team.model} name={team.id} {...props} /> : <ApexCar teamId={teamId} {...props} />
}

function ModelCar({
  model,
  name,
  ref,
  position = [0, 0, 0],
  rotationY = 0,
}: Omit<TeamCarProps, 'teamId'> & { model: TeamModel; name: string }) {
  const { scene } = useGLTF(model.url)
  // A clone per instance: the same car can appear several times on the grid.
  // Geometry and materials stay shared with the cached original.
  const instance = useMemo(() => {
    // The cached original is rigged once (wheels on axles); its clones inherit the rig.
    rigWheels(scene)
    const clone = scene.clone(true)
    clone.traverse((o) => {
      if (o instanceof Mesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    carRigs.set(clone, rigInstance(clone))
    return clone
  }, [scene])

  return (
    <group ref={ref} position={position} rotation-y={rotationY} name={`car-${name}`} dispose={null}>
      <primitive object={instance} />
    </group>
  )
}

