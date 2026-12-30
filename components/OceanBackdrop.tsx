'use client';

interface OceanBackdropProps {
  compact?: boolean;
}

export function OceanBackdrop({ compact = false }: OceanBackdropProps) {
  const skyHeightClass = compact ? 'h-[44%]' : 'h-[48%]';
  const hazeTopClass = compact ? 'top-[36%]' : 'top-[40%]';
  const waveTopClass = compact ? 'top-[43.5%]' : 'top-[47.5%]';
  const oceanTopClass = compact ? 'top-[45%]' : 'top-[49%]';
  const boatBottomClass = compact ? 'bottom-[55%]' : 'bottom-[51%]';
  const rulerTopClass = compact ? 'top-[49%]' : 'top-[53%]';

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Upper Sky Band */}
      <div
        className={`absolute inset-x-0 top-0 ${skyHeightClass} bg-[linear-gradient(180deg,#8ad4e5_0%,#bce8f2_42%,#e8f7fa_78%,#ffffff_92%,#0b1a2c_100%)]`}
      />

      {/* Pixel Clouds in Sky */}
      <svg
        className="animate-cloud-drift absolute left-[5%] top-[5%] h-12 w-36 text-white/85 sm:left-[9%] sm:h-14 sm:w-44"
        viewBox="0 0 48 16"
        shapeRendering="crispEdges"
      >
        <rect x="8" y="4" width="16" height="4" fill="currentColor" />
        <rect x="4" y="8" width="32" height="4" fill="currentColor" />
        <rect x="0" y="12" width="44" height="4" fill="currentColor" />
        <rect x="20" y="2" width="8" height="2" fill="currentColor" opacity="0.9" />
      </svg>

      <svg
        className="animate-cloud-drift-reverse absolute left-[38%] top-[1.5%] hidden h-12 w-48 text-white/95 md:block"
        viewBox="0 0 60 16"
        shapeRendering="crispEdges"
      >
        <rect x="14" y="0" width="20" height="4" fill="currentColor" />
        <rect x="8" y="4" width="38" height="4" fill="currentColor" />
        <rect x="2" y="8" width="52" height="4" fill="currentColor" />
        <rect x="0" y="12" width="60" height="4" fill="currentColor" />
      </svg>

      <svg
        className="animate-cloud-drift absolute right-[4%] top-[6%] h-11 w-32 text-white/85 sm:right-[7%] sm:h-14 sm:w-44"
        viewBox="0 0 48 16"
        shapeRendering="crispEdges"
      >
        <rect x="18" y="2" width="14" height="4" fill="currentColor" />
        <rect x="10" y="6" width="30" height="4" fill="currentColor" />
        <rect x="2" y="10" width="46" height="6" fill="currentColor" />
      </svg>

      {/* Pixel Boat Silhouette with Pink Waving Flag on Horizon */}
      <div
        className={`animate-boat-bob absolute ${boatBottomClass} left-[8%] z-10 hidden sm:block md:left-[18%] lg:left-[22%]`}
      >
        <svg
          width="112"
          height="66"
          viewBox="0 0 29 17"
          shapeRendering="crispEdges"
          className="drop-shadow-[0_4px_12px_rgba(4,10,18,0.28)]"
        >
          {/* Mast */}
          <rect x="10" y="1" width="1" height="10" fill="#0d1c2e" />
          {/* Pink waving pixel flag */}
          <g className="animate-flag-wave">
            <rect x="11" y="1" width="5" height="3" fill="#ff4f8b" />
            <rect x="16" y="2" width="2" height="2" fill="#ff4f8b" />
          </g>
          {/* Cabin / wheelhouse */}
          <rect x="9" y="8" width="6" height="4" fill="#0d1c2e" />
          <rect x="11" y="9" width="2" height="2" fill="#4be3ff" opacity="0.55" />
          <rect x="15" y="10" width="3" height="2" fill="#0d1c2e" />
          {/* Hull */}
          <rect x="2" y="12" width="24" height="2" fill="#091524" />
          <rect x="4" y="14" width="20" height="2" fill="#060f1a" />
          <rect x="6" y="16" width="16" height="1" fill="#060f1a" />
          {/* Tiny stack */}
          <rect x="20" y="9" width="2" height="3" fill="#0d1c2e" />
        </svg>
      </div>

      {/* Misty White Horizon Haze */}
      <div
        className={`absolute inset-x-0 ${hazeTopClass} h-[12%] bg-[linear-gradient(180deg,rgba(244,251,253,0)_0%,rgba(244,251,253,0.92)_42%,rgba(11,26,44,0.96)_88%,#081526_100%)]`}
      />

      {/* Deep Ocean Abyss */}
      <div
        className={`absolute inset-x-0 bottom-0 ${oceanTopClass} bg-[linear-gradient(180deg,#081526_0%,#050c17_48%,#02060c_100%)]`}
      />

      {/* Subtle Undulating Dark Wave Silhouette */}
      <svg
        className={`absolute inset-x-0 ${waveTopClass} h-8 w-full text-[#081526]`}
        viewBox="0 0 1440 48"
        preserveAspectRatio="none"
      >
        <path
          d="M0,24 C160,4 320,40 480,22 C640,4 800,36 960,20 C1120,4 1280,34 1440,18 L1440,48 L0,48 Z"
          fill="currentColor"
        />
      </svg>

      {/* Subtle CRT Scanlines over Sky & Ocean */}
      <div className="crt-scanlines absolute inset-0" />

      {/* Subtle Deep-Ocean Pixels / Rising Bubbles */}
      <span
        className="animate-bubble absolute bottom-[10%] left-[12%] h-1.5 w-1.5 bg-[#4be3ff]/35"
        style={{ animationDelay: '0s', animationDuration: '9.5s' }}
      />
      <span
        className="animate-bubble absolute bottom-[18%] left-[26%] h-1 w-1 bg-white/30"
        style={{ animationDelay: '2.4s', animationDuration: '12s' }}
      />
      <span
        className="animate-bubble absolute bottom-[14%] right-[16%] h-2 w-2 bg-[#4be3ff]/25"
        style={{ animationDelay: '1.1s', animationDuration: '11s' }}
      />
      <span
        className="animate-bubble absolute bottom-[6%] right-[28%] h-1 w-1 bg-[#ff4f8b]/30"
        style={{ animationDelay: '4.5s', animationDuration: '10.5s' }}
      />

      {/* Right-side tiny pixel crustacean silhouette echoing the reference */}
      <svg
        className="absolute bottom-[18%] right-[14%] hidden h-8 w-10 text-[#ff4f8b]/30 md:block"
        viewBox="0 0 16 12"
        shapeRendering="crispEdges"
      >
        <rect x="4" y="4" width="6" height="4" fill="currentColor" />
        <rect x="2" y="6" width="2" height="2" fill="currentColor" />
        <rect x="10" y="3" width="2" height="2" fill="currentColor" />
        <rect x="10" y="7" width="2" height="2" fill="currentColor" />
        <rect x="5" y="8" width="1" height="2" fill="currentColor" />
        <rect x="8" y="8" width="1" height="2" fill="currentColor" />
      </svg>

      {/* Right-edge depth/capacity ruler echoing the reference */}
      <div
        className={`absolute bottom-[6%] right-4 ${rulerTopClass} hidden flex-col items-end justify-between font-mono text-[10px] tracking-widest text-[#4be3ff]/25 sm:flex`}
      >
        <span>0 MB —</span>
        <span>250 MB —</span>
        <span>500 MB —</span>
      </div>
    </div>
  );
}
