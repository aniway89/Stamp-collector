import SR1 from './assets/Paris.png'
import { useId } from 'react'

interface OnboardingProps {
  onComplete: () => void
}

function Onboarding({ onComplete }: OnboardingProps) {
  const maskId = useId()
  return (
    <div className="Onboarding">
      <div className="flot">
        <div className="stamp-card-img-box-onboard onboard r0">
          <div className="stamp-frame-image-onboarding">
            <img
              src={SR1}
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
        <div className="stamp-card-img-box-onboard onboard r1">
          <div className="stamp-frame-image-onboarding">
            <img
              src={SR1}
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
        <div className="stamp-card-img-box-onboard onboard r2">
          <div className="stamp-frame-image-onboarding">
            <img
              src={SR1}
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
        <div className="stamp-card-img-box-onboard onboard r3">
          <div className="stamp-frame-image-onboarding">
            <img
              src={SR1}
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
      </div>
      <div className="above">
        <h1 className="Collecton">Stamp Collector</h1>
        <p className="onboard_text">
          Every city has a story waiting to be discovered.
Explore, collect stamps, and make every journey count.
        </p>
        <button onClick={onComplete}>
          Get Started
        </button>
      </div>

    </div>
  )
}

export default Onboarding