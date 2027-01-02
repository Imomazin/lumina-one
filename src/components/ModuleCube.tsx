/** Revolving pillar cube with saturated, appearance-aware facets. */

interface ModuleCubeProps {
  color: 'strategy' | 'risk' | 'finance'
  size?: number
  className?: string
  href?: string
}

export function ModuleCube({ color, size = 200, className = '', href }: ModuleCubeProps) {
  const pigment = `var(--l1-${color}-visual)`
  const outline = `var(--l1-${color}-accent)`
  const colors = {
    main: `color-mix(in srgb, ${pigment} 70%, transparent)`,
    light: `color-mix(in srgb, color-mix(in srgb, ${pigment} 97%, #ffffff) 84%, transparent)`,
    dark: `color-mix(in srgb, color-mix(in srgb, ${pigment} 78%, #000000) 85%, transparent)`,
    border: outline
  }
  const cubeSize = size

  const cubeContent = (
    <div className={`inline-block ${className}`} style={{ perspective: '1000px' }}>
      <div
        className="relative cube-revolve"
        style={{
          width: cubeSize,
          height: cubeSize,
          transformStyle: 'preserve-3d',
          animation: 'revolve 20s infinite linear',
        }}
      >
        {/* Front face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: cubeSize,
            height: cubeSize,
            background: `linear-gradient(135deg, ${colors.light} 0%, ${colors.main} 100%)`,
            transform: `translateZ(${cubeSize / 2}px)`,
            border: `1.5px solid ${colors.border}`,
            boxShadow: `inset 0 0 80px rgba(255, 255, 255, 0.035)`,
          }}
        />

        {/* Back face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: cubeSize,
            height: cubeSize,
            background: colors.dark,
            transform: `translateZ(-${cubeSize / 2}px) rotateY(180deg)`,
            border: `1.5px solid ${colors.border}`,
            boxShadow: `inset 0 0 80px rgba(255, 255, 255, 0.03)`,
          }}
        />

        {/* Right face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: cubeSize,
            height: cubeSize,
            background: `linear-gradient(to bottom, ${colors.main} 0%, ${colors.dark} 100%)`,
            transform: `rotateY(90deg) translateZ(${cubeSize / 2}px)`,
            border: `1.5px solid ${colors.border}`,
            boxShadow: `inset 0 0 80px rgba(255, 255, 255, 0.05)`,
          }}
        />

        {/* Left face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: cubeSize,
            height: cubeSize,
            background: colors.dark,
            transform: `rotateY(-90deg) translateZ(${cubeSize / 2}px)`,
            border: `1.5px solid ${colors.border}`,
            boxShadow: `inset 0 0 80px rgba(255, 255, 255, 0.03)`,
          }}
        />

        {/* Top face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: cubeSize,
            height: cubeSize,
            background: `linear-gradient(to right, ${colors.light} 0%, ${colors.main} 100%)`,
            transform: `rotateX(90deg) translateZ(${cubeSize / 2}px)`,
            border: `1.5px solid ${colors.border}`,
            boxShadow: `inset 0 0 80px rgba(255, 255, 255, 0.04)`,
          }}
        />

        {/* Bottom face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: cubeSize,
            height: cubeSize,
            background: colors.dark,
            transform: `rotateX(-90deg) translateZ(${cubeSize / 2}px)`,
            border: `1.5px solid ${colors.border}`,
            boxShadow: `inset 0 0 80px rgba(255, 255, 255, 0.03)`,
          }}
        />
      </div>

      {/* Keyframes for rotation */}
      <style>{`
        @keyframes revolve {
          0% {
            transform: rotateX(-20deg) rotateY(-30deg);
          }
          100% {
            transform: rotateX(-20deg) rotateY(330deg);
          }
        }
      `}</style>
    </div>
  )

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={'Launch Lumina '+(color==='strategy'?'S':color==='risk'?'R':'F')+' standalone'} className="block transition-transform hover:scale-105"
      >
        {cubeContent}
      </a>
    )
  }

  return cubeContent
}
