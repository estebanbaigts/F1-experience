import { useMemo } from 'react'
import { TeamCar } from '../../cars/TeamCar'
import { centreLight, endplateLight, getBlob, lightMaterial, raceCars } from './carParts'

/** Rear lights placed on the back of the model, measured once it has loaded. */
function RearLights({ index }: { index: number }) {
  return (
    <group
      ref={(g) => {
        raceCars.lights[index] = g
      }}
      visible={false}
    >
      <mesh geometry={centreLight} material={lightMaterial} name="centre" />
      <mesh geometry={endplateLight} material={lightMaterial} name="left" />
      <mesh geometry={endplateLight} material={lightMaterial} name="right" />
    </group>
  )
}

export function RaceCars({ teams }: { teams: readonly string[] }) {
  const ids = useMemo(() => teams.map((team, i) => ({ team, key: `${team}-${i}` })), [teams])
  const blob = getBlob()
  return (
    <>
      {ids.map(({ team, key }, i) => (
        <group
          key={key}
          ref={(g) => {
            raceCars.groups[i] = g
          }}
        >
          <TeamCar teamId={team} />
          <mesh geometry={blob.geometry} material={blob.material} position-y={0.02} dispose={null} />
          <RearLights index={i} />
        </group>
      ))}
    </>
  )
}
