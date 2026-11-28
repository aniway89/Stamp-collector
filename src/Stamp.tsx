import React, { useMemo } from 'react'

export interface StampProps {
  id: string
  city: string
  country: string
  stampImage: string
  collectionCount?: number
  requiredVisits?: number
  visits?: number
  remainingVisits?: number
  unlocked?: boolean
  onClick?: () => void
}

function getStableRotation(id: string): string {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i)
    hash |= 0
  }
  const deg = (Math.abs(hash) % 15) - 7
  return `${deg}deg`
}

function Stamp({
  id,
  city,
  stampImage,
  collectionCount = 0,
  requiredVisits = 1,
  visits = 0,
  unlocked = false,
  onClick,

}: StampProps) {
  const rotation = useMemo(() => getStableRotation(id), [id])

  return (
    <div
      className={`stamp-card ${unlocked ? '' : 'Locked'}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onClick?.()
        }
      }}
    >
      <div
        className="stamp-card-img-box"
        style={{ '--stamp-rotation': rotation } as React.CSSProperties}
      >
        <img src={stampImage} alt={`${city} stamp`} className="Stamp" />
      </div>

      <div className="City-title">{city}</div>

      {unlocked ? (
        <div className="discription VR">
          You have collected <span>{collectionCount}</span> stamps.
        </div>
      ) : (
        <div className="Locked flex align-center">
          <div className="discription">Locked</div>
          <div className="Count_to_unlock">
            {visits}/{requiredVisits}
          </div>
        </div>
      )}
    </div>
  )
}

export default Stamp
