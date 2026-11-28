import React, { useId } from 'react'

export interface StampInfoProps {
  city: string
  country: string
  stampImage: string
  backgroundImage: string
  fact: string
  unlockedDate: string | null
  collectionCount: number
  location: string
  unlocked?: boolean
  visits?: number
  requiredVisits?: number
  remainingVisits?: number
  onClose: () => void
}

function Stamp_info({
  city,
  country,
  stampImage,
  backgroundImage,
  fact,
  unlockedDate,
  collectionCount,
  location,
  unlocked = true,
  visits = 0,
  requiredVisits = 1,
  remainingVisits = 1,
  onClose,
}: StampInfoProps) {
  const maskId = useId()

  const formattedDate = unlockedDate
    ? new Date(unlockedDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : null

  return (
    <div
      className="stamp_info"
      style={{
        '--stamp-background': `url("${backgroundImage}")`,
      } as React.CSSProperties}
    >
      <div
        className="top_crosss"
        onClick={onClose}
        role="button"
        tabIndex={0}
        aria-label="Close"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            onClose()
          }
        }}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
          <path
            d="M7 7L17 17M7 17L17 7"
            stroke="#4D4D4D"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="Info_container">
        <div className="stamp-card-img-box-detail">
          <div className="stamp-frame-image">
            <img
              src={stampImage}
              alt={city}
              className="stamp_card_img"
            />
          </div>

          <svg
            className="stamp-border-svg"
            viewBox="0 0 400 400"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
          >
            <defs>
              <mask id={maskId}>
                <rect width="400" height="400" fill="white" />
                <rect x="22" y="22" width="356" height="356" fill="black" />

                {Array.from({ length: 10 }, (_, i) => (
                  <circle key={`t${i}`} cx={20 + i * 40} cy="0" r="10" fill="black" />
                ))}
                {Array.from({ length: 10 }, (_, i) => (
                  <circle key={`b${i}`} cx={20 + i * 40} cy="400" r="10" fill="black" />
                ))}
                {Array.from({ length: 10 }, (_, i) => (
                  <circle key={`l${i}`} cx="0" cy={20 + i * 40} r="10" fill="black" />
                ))}
                {Array.from({ length: 10 }, (_, i) => (
                  <circle key={`r${i}`} cx="400" cy={20 + i * 40} r="10" fill="black" />
                ))}
              </mask>
            </defs>

            <rect
              width="400"
              height="400"
              fill="#DFCF9B"
              mask={`url(#${maskId})`}
            />
          </svg>
        </div>

        <div className="Stamp_country_city flex-c align-center">
          <div className="City_Title VT">{city}</div>
          <div className="Country SUB">{country}</div>
        </div>

        <div className="information_about_city VR">
          {fact}
        </div>

        <div className="when-you-got VR">
          {unlocked ? (
            <>
              On <span>{formattedDate || unlockedDate}</span>, you unlocked the{' '}
              <span id="city">{city}</span> stamp.
              <br /><br />
              Collection: <strong>{collectionCount}</strong>
            </>
          ) : (
            <>
              Status: <strong>Locked</strong>
              <br />
              Progress: <strong>{visits} / {requiredVisits}</strong> visits
              ({remainingVisits} remaining to unlock)
            </>
          )}

          <br />
          Location: {location}
        </div>
      </div>
    </div>
  )
}

export default Stamp_info
