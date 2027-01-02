/**
 * ModuleCube - 100% Transparent revolving 3D cube
 * Very deep colors with high transparency matching Lumina S screenshot
 */

interface ModuleCubeProps {
  color: 'strategy' | 'risk' | 'finance'
  size?: number
  className?: string
  href?: string
}

export function ModuleCube({ color, size = 200, className = '', href }: ModuleCubeProps) {
  // 100% transparent with very deep colors (matching Lumina S screenshot)
  const colorMap = {
    strategy: {
      // Saturated cobalt blue
      main: 'rgba(12, 41, 145, 0.20)',
      light: 'rgba(30, 82, 230, 0.35)',
      dark: 'rgba(7, 20, 82, 0.30)',
      border: 'rgba(67, 133, 255, 0.85)'
    },
    risk: {
      // Dark red - 100% transparent
      main: 'rgba(125, 8, 18, 0.20)',
      light: 'rgba(198, 22, 33, 0.35)',
      dark: 'rgba(90, 5, 10, 0.30)',
      border: 'rgba(255, 77, 77, 0.85)'
    },
    finance: {
      // Dark gold/yellow - 100% transparent
      main: 'rgba(140, 100, 0, 0.20)',
      light: 'rgba(218, 168, 0, 0.35)',
      dark: 'rgba(85, 60, 0, 0.30)',
      border: 'rgba(233, 185, 0, 0.88)'
    }
  }

  const colors = colorMap[color]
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
            border: `1px solid ${colors.border}`,
            boxShadow: `inset 0 0 80px rgba(255, 255, 255, 0.08)`,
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
            border: `1px solid ${colors.border}`,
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
            border: `1px solid ${colors.border}`,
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
            border: `1px solid ${colors.border}`,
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
            border: `1px solid ${colors.border}`,
            boxShadow: `inset 0 0 80px rgba(255, 255, 255, 0.10)`,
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
            border: `1px solid ${colors.border}`,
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
