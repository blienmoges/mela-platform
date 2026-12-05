export function HeroIllustration() {
  return (
    <svg viewBox="0 0 320 260" className="h-full w-full" role="img" aria-label="Two people walking together through an archway">
      <rect width="320" height="260" rx="20" fill="#faf7fd" />
      {/* Path */}
      <path d="M120 250c10-30 60-40 70-70s-20-40 0-60" fill="none" stroke="#f3d8a2" strokeWidth="26" strokeLinecap="round" />
      <path d="M120 250c10-30 60-40 70-70s-20-40 0-60" fill="none" stroke="#e9ab3b" strokeWidth="8" strokeLinecap="round" opacity=".55" />
      {/* Arches */}
      <path d="M80 205V115a80 80 0 0 1 160 0v90" fill="none" stroke="#3b1660" strokeWidth="18" />
      <path d="M100 205V120a60 60 0 0 1 120 0v85" fill="none" stroke="#e9ab3b" strokeWidth="14" />
      <path d="M118 205V125a42 42 0 0 1 84 0v80" fill="none" stroke="#6d3aa3" strokeWidth="10" />
      {/* Person left */}
      <circle cx="148" cy="128" r="8" fill="#3b1660" />
      <path d="M141 140h14l3 34h-20z" fill="#5b2a8c" />
      <path d="M143 174l-3 28M153 174l3 28" stroke="#2a0f45" strokeWidth="5" strokeLinecap="round" />
      {/* Person right */}
      <circle cx="172" cy="124" r="8" fill="#3b1660" />
      <path d="M164 136h16l-1 40h-14z" fill="#2a0f45" />
      <path d="M168 176l-2 26M176 176l3 26" stroke="#2a0f45" strokeWidth="5" strokeLinecap="round" />
      {/* Holding hands */}
      <path d="M156 150q4 6 9 2" stroke="#3b1660" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {/* Ground */}
      <path d="M50 210h220" stroke="#eadcf8" strokeWidth="2" />
    </svg>
  );
}
