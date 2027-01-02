/**
 * RevolvingDiamond - 3D rotating transparent diamond for Lumina ONE
 * Superior diamond shape (not a cube)
 */

interface RevolvingDiamondProps {
  size?: number
  className?: string
}

export function RevolvingDiamond({ size = 200, className = '' }: RevolvingDiamondProps) {
  const diamondSize = size

  return (
    <div className={`inline-block ${className}`} style={{ perspective: '1200px' }}>
      <div
        className="relative"
        style={{
          width: diamondSize,
          height: diamondSize,
          transformStyle: 'preserve-3d',
          animation: 'diamondRevolve 15s infinite linear',
        }}
      >
        {/* Top pyramid (upper half of diamond) */}
        {/* Front face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${diamondSize / 2}px solid transparent`,
            borderRight: `${diamondSize / 2}px solid transparent`,
            borderBottom: `${diamondSize / 2}px solid color-mix(in srgb, color-mix(in srgb, var(--l1-one-visual) 90%, #b47bff) 64%, transparent)`,
            transformOrigin: `${diamondSize / 2}px ${diamondSize / 2}px`,
            transform: `translateZ(${diamondSize / 4}px)`,
            boxShadow: `inset 0 0 60px rgba(255, 255, 255, 0.1)`,
          }}
        />

        {/* Right face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${diamondSize / 2}px solid transparent`,
            borderRight: `${diamondSize / 2}px solid transparent`,
            borderBottom: `${diamondSize / 2}px solid color-mix(in srgb, color-mix(in srgb, var(--l1-one-visual) 82%, #28004f) 59%, transparent)`,
            transformOrigin: `${diamondSize / 2}px ${diamondSize / 2}px`,
            transform: `rotateY(90deg) translateZ(${diamondSize / 4}px)`,
            boxShadow: `inset 0 0 60px rgba(255, 255, 255, 0.08)`,
          }}
        />

        {/* Back face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${diamondSize / 2}px solid transparent`,
            borderRight: `${diamondSize / 2}px solid transparent`,
            borderBottom: `${diamondSize / 2}px solid color-mix(in srgb, color-mix(in srgb, var(--l1-one-visual) 58%, #17002e) 55%, transparent)`,
            transformOrigin: `${diamondSize / 2}px ${diamondSize / 2}px`,
            transform: `rotateY(180deg) translateZ(${diamondSize / 4}px)`,
            boxShadow: `inset 0 0 60px rgba(255, 255, 255, 0.06)`,
          }}
        />

        {/* Left face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${diamondSize / 2}px solid transparent`,
            borderRight: `${diamondSize / 2}px solid transparent`,
            borderBottom: `${diamondSize / 2}px solid color-mix(in srgb, color-mix(in srgb, var(--l1-one-visual) 84%, #370075) 58%, transparent)`,
            transformOrigin: `${diamondSize / 2}px ${diamondSize / 2}px`,
            transform: `rotateY(-90deg) translateZ(${diamondSize / 4}px)`,
            boxShadow: `inset 0 0 60px rgba(255, 255, 255, 0.08)`,
          }}
        />

        {/* Bottom pyramid (lower half of diamond) */}
        {/* Front face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${diamondSize / 2}px solid transparent`,
            borderRight: `${diamondSize / 2}px solid transparent`,
            borderTop: `${diamondSize / 2}px solid color-mix(in srgb, color-mix(in srgb, var(--l1-one-visual) 95%, #c39bff) 66%, transparent)`,
            transformOrigin: `${diamondSize / 2}px ${diamondSize / 2}px`,
            transform: `translateZ(${diamondSize / 4}px) translateY(${diamondSize / 2}px)`,
            boxShadow: `inset 0 0 60px rgba(255, 255, 255, 0.09)`,
          }}
        />

        {/* Right face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${diamondSize / 2}px solid transparent`,
            borderRight: `${diamondSize / 2}px solid transparent`,
            borderTop: `${diamondSize / 2}px solid color-mix(in srgb, color-mix(in srgb, var(--l1-one-visual) 85%, #28004f) 60%, transparent)`,
            transformOrigin: `${diamondSize / 2}px ${diamondSize / 2}px`,
            transform: `rotateY(90deg) translateZ(${diamondSize / 4}px) translateY(${diamondSize / 2}px)`,
            boxShadow: `inset 0 0 60px rgba(255, 255, 255, 0.07)`,
          }}
        />

        {/* Back face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${diamondSize / 2}px solid transparent`,
            borderRight: `${diamondSize / 2}px solid transparent`,
            borderTop: `${diamondSize / 2}px solid color-mix(in srgb, color-mix(in srgb, var(--l1-one-visual) 61%, #100020) 56%, transparent)`,
            transformOrigin: `${diamondSize / 2}px ${diamondSize / 2}px`,
            transform: `rotateY(180deg) translateZ(${diamondSize / 4}px) translateY(${diamondSize / 2}px)`,
            boxShadow: `inset 0 0 60px rgba(255, 255, 255, 0.05)`,
          }}
        />

        {/* Left face */}
        <div
          className="absolute backdrop-blur-sm"
          style={{
            width: 0,
            height: 0,
            borderLeft: `${diamondSize / 2}px solid transparent`,
            borderRight: `${diamondSize / 2}px solid transparent`,
            borderTop: `${diamondSize / 2}px solid color-mix(in srgb, color-mix(in srgb, var(--l1-one-visual) 82%, #380076) 59%, transparent)`,
            transformOrigin: `${diamondSize / 2}px ${diamondSize / 2}px`,
            transform: `rotateY(-90deg) translateZ(${diamondSize / 4}px) translateY(${diamondSize / 2}px)`,
            boxShadow: `inset 0 0 60px rgba(255, 255, 255, 0.07)`,
          }}
        />

        {/* Central highlight */}
        <div
          className="absolute"
          style={{
            width: '8px',
            height: '8px',
            background: 'rgba(255, 255, 255, 0.6)',
            borderRadius: '50%',
            left: `calc(50% - 4px)`,
            top: `calc(50% - 4px)`,
            boxShadow: '0 0 20px rgba(255, 255, 255, 0.8)',
          }}
        />
      </div>

      {/* Keyframes for rotation */}
      <style>{`
        @keyframes diamondRevolve {
          0% {
            transform: rotateX(-15deg) rotateY(0deg);
          }
          100% {
            transform: rotateX(-15deg) rotateY(360deg);
          }
        }
      `}</style>
    </div>
  )
}
