export default function PastelScene() {
  return <div className="pastelScene" aria-hidden="true">
    <svg viewBox="0 0 440 160" preserveAspectRatio="xMidYMid slice">
      <circle cx="70" cy="52" r="32" fill="#ffecb5" opacity=".4"/>
      <circle cx="70" cy="52" r="23" fill="#ffdc86"/>
      <g className="driftingCloud" fill="#fff8ef">
        <path d="M120 53a14 14 0 0 1 17-12 20 20 0 0 1 38 4q12-3 16 8Z"/>
        <path d="M262 30q3-11 13-8a13 13 0 0 1 25 1q9-2 12 7Z"/>
      </g>
      <path fill="#ffcf98" d="M0 79Q75 63 190 90T440 64V160H0Z"/>
      <path fill="#ef96b3" d="M0 112Q175 55 290 97T440 93V160H0Z"/>
      <path fill="#977ddc" d="M0 92Q120 139 255 107T440 104V160H0Z"/>
      <path fill="#5151a6" d="M0 120Q100 105 205 132T440 112V160H0Z"/>
      <g className="floatingBalloon">
        <path fill="#a55145" d="M353 68h10l-2 8h-6Z"/>
        <path fill="#ec527f" d="M354 65C307 8 409 8 362 65Z"/>
        <path fill="#ffced1" d="M357 65C337 13 379 13 359 65Z"/>
      </g>
    </svg>
    <div className="expenseSamples">
      <span>Food ₹120</span><span>Travel ₹80</span><span>Home ₹450</span>
    </div>
  </div>
}
