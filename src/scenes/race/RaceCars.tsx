import { useMemo } from 'react'
import { TeamCar } from '../../cars/TeamCar'
import { getBlob, raceCars } from './carParts'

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
        </group>
      ))}
    </>
  )
}
