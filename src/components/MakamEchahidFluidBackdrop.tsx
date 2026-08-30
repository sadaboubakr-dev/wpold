import React from 'react';

interface MakamEchahidFluidBackdropProps {
  className?: string;
  variant?: 'hero' | 'minimal' | 'dark' | 'banner';
  showMonument?: boolean;
  showFluidRibbons?: boolean;
  showGrid?: boolean;
  showParticles?: boolean;
}

export const MakamEchahidFluidBackdrop: React.FC<MakamEchahidFluidBackdropProps> = ({
  className = '',
  variant = 'hero',
  showMonument = true,
  showFluidRibbons = true,
  showGrid = true,
  showParticles = true,
}) => {
  const isDark = variant === 'dark';
  const isMinimal = variant === 'minimal';

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      {/* ── Ambient Radial Atmosphere Blobs (Clear Green, Emerald & Mint Depth) ── */}
      <div
        className={`absolute -top-24 left-1/2 -translate-x-1/2 w-[1150px] h-[680px] rounded-full blur-[150px] transition-all duration-700 pointer-events-none ${
          isDark
            ? 'bg-gradient-to-b from-emerald-600/25 via-teal-700/18 to-transparent'
            : isMinimal
            ? 'bg-gradient-to-b from-emerald-300/20 via-teal-200/15 to-transparent'
            : 'bg-gradient-to-b from-emerald-500/25 via-teal-400/20 to-transparent'
        }`}
      />
      <div
        className={`absolute top-[12%] left-[4%] w-[520px] h-[420px] rounded-full blur-[130px] pointer-events-none ${
          isDark ? 'bg-emerald-800/25' : 'bg-emerald-200/40'
        }`}
      />
      <div
        className={`absolute top-[8%] right-[4%] w-[520px] h-[420px] rounded-full blur-[130px] pointer-events-none ${
          isDark ? 'bg-teal-800/25' : 'bg-teal-200/35'
        }`}
      />
      <div
        className={`absolute top-[40%] left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full blur-[140px] pointer-events-none ${
          isDark ? 'bg-emerald-900/20' : 'bg-emerald-100/45'
        }`}
      />

      {/* ── Vector Canvas: Makam Echahid Algerian Clear Green Restyled Vector & Modern Waves ── */}
      <svg
        viewBox="0 0 1440 860"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover transition-opacity duration-500"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          {/* Fluid Mesh Gradients with Clear Green & Mint Harmony */}
          <linearGradient id="fluidFlowGradGreen1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" stopOpacity={isDark ? 0.35 : 0.25} />
            <stop offset="45%" stopColor="#059669" stopOpacity={isDark ? 0.22 : 0.14} />
            <stop offset="85%" stopColor="#047857" stopOpacity={isDark ? 0.1 : 0.04} />
            <stop offset="100%" stopColor="#064e3b" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="fluidFlowGradGreen2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#34d399" stopOpacity={isDark ? 0.32 : 0.22} />
            <stop offset="50%" stopColor="#6ee7b7" stopOpacity={isDark ? 0.2 : 0.12} />
            <stop offset="100%" stopColor="#059669" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="fluidFlowGradGreen3" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#007a3d" stopOpacity={isDark ? 0.28 : 0.18} />
            <stop offset="50%" stopColor="#10b981" stopOpacity={isDark ? 0.18 : 0.1} />
            <stop offset="100%" stopColor="#064e3b" stopOpacity="0" />
          </linearGradient>

          {/* Makam Echahid Monument Shading Gradients (Clear Green / Emerald / Jade) */}
          <linearGradient id="monumentBodyLeftGreen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#064e3b" stopOpacity={isDark ? 0.75 : 0.52} />
            <stop offset="35%" stopColor="#047857" stopOpacity={isDark ? 0.62 : 0.42} />
            <stop offset="70%" stopColor="#10b981" stopOpacity={isDark ? 0.38 : 0.22} />
            <stop offset="100%" stopColor="#6ee7b7" stopOpacity="0.04" />
          </linearGradient>

          <linearGradient id="monumentBodyRightGreen" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#065f46" stopOpacity={isDark ? 0.75 : 0.52} />
            <stop offset="35%" stopColor="#059669" stopOpacity={isDark ? 0.62 : 0.42} />
            <stop offset="70%" stopColor="#10b981" stopOpacity={isDark ? 0.38 : 0.22} />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0.04" />
          </linearGradient>

          <linearGradient id="monumentRearPalmGreen" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#022c22" stopOpacity={isDark ? 0.88 : 0.65} />
            <stop offset="50%" stopColor="#065f46" stopOpacity={isDark ? 0.68 : 0.48} />
            <stop offset="100%" stopColor="#059669" stopOpacity={isDark ? 0.32 : 0.18} />
          </linearGradient>

          {/* Radiant Monument Spine Glowing Clear Green Gradient */}
          <linearGradient id="monumentSpineGreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ecfdf5" stopOpacity={isDark ? 0.98 : 0.95} />
            <stop offset="18%" stopColor="#a7f3d0" stopOpacity={isDark ? 0.95 : 0.88} />
            <stop offset="45%" stopColor="#34d399" stopOpacity={isDark ? 0.88 : 0.78} />
            <stop offset="75%" stopColor="#10b981" stopOpacity={isDark ? 0.7 : 0.55} />
            <stop offset="100%" stopColor="#047857" stopOpacity={isDark ? 0.35 : 0.2} />
          </linearGradient>

          {/* Eternal Flame Core Gradient */}
          <linearGradient id="flameGradGreen" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#047857" stopOpacity="0.98" />
            <stop offset="30%" stopColor="#10b981" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#34d399" stopOpacity="0.9" />
            <stop offset="85%" stopColor="#a7f3d0" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.8" />
          </linearGradient>

          {/* Skyward Zenith Clear Green Beam */}
          <linearGradient id="zenithBeamGreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d1fae5" stopOpacity={isDark ? 0.95 : 0.88} />
            <stop offset="25%" stopColor="#6ee7b7" stopOpacity={isDark ? 0.8 : 0.62} />
            <stop offset="60%" stopColor="#10b981" stopOpacity={isDark ? 0.45 : 0.3} />
            <stop offset="100%" stopColor="#047857" stopOpacity="0" />
          </linearGradient>

          {/* Clear Green Energy Ring Gradients */}
          <linearGradient id="ringGradGreen" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" stopOpacity="0" />
            <stop offset="25%" stopColor="#10b981" stopOpacity={isDark ? 0.5 : 0.35} />
            <stop offset="50%" stopColor="#34d399" stopOpacity={isDark ? 0.7 : 0.5} />
            <stop offset="75%" stopColor="#10b981" stopOpacity={isDark ? 0.5 : 0.35} />
            <stop offset="100%" stopColor="#059669" stopOpacity="0" />
          </linearGradient>

          {/* Glow Filters */}
          <filter id="softGlowMakamGreen" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="intenseGlowMakamGreen" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="zenithGlowMakamGreen" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="16" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          {/* Subtle Islamic Arabesque Pattern with Clear Green Hue */}
          <pattern id="islamicGridPatternGreen" width="40" height="40" patternUnits="userSpaceOnUse">
            <path
              d="M20 0 L40 20 L20 40 L0 20 Z"
              fill="none"
              stroke="#10b981"
              strokeWidth="0.6"
              strokeOpacity={isDark ? 0.16 : 0.11}
            />
            <circle
              cx="20"
              cy="20"
              r="2"
              fill="#34d399"
              fillOpacity={isDark ? 0.25 : 0.15}
            />
          </pattern>
        </defs>

        {/* ── 1. BACKGROUND GEOMETRIC TEXTURE (ISLAMIC ARABESQUE & CLEAR GREEN MESH) ── */}
        {showGrid && (
          <g className="grid-layer">
            <rect x="0" y="0" width="1440" height="860" fill="url(#islamicGridPatternGreen)" />
          </g>
        )}

        {/* ── 2. FLUID ORGANIC WAVES & STREAMLINES ── */}
        {showFluidRibbons && (
          <g className="fluid-ribbons">
            {/* Wave Ribbon A: Upper sweeping curve in clear emerald */}
            <path
              d="M-120,320 C180,180 480,420 780,270 C1080,130 1340,360 1580,220 L1580,900 L-120,900 Z"
              fill="url(#fluidFlowGradGreen1)"
            />

            {/* Wave Ribbon B: Mid-depth intersecting ribbon in mint/teal */}
            <path
              d="M-100,480 C260,600 620,320 960,490 C1260,640 1440,410 1560,450 L1560,900 L-100,900 Z"
              fill="url(#fluidFlowGradGreen2)"
            />

            {/* Wave Ribbon C: Lower harmonic undertone */}
            <path
              d="M-100,640 C340,520 680,680 1020,560 C1300,460 1480,600 1580,540 L1580,900 L-100,900 Z"
              fill="url(#fluidFlowGradGreen3)"
            />

            {/* Flow Vector 1: Upper glowing energetic line */}
            <path
              d="M-80,260 C220,120 520,380 820,230 C1120,90 1360,320 1540,180"
              stroke="url(#monumentSpineGreenGrad)"
              strokeWidth="2.2"
              strokeDasharray="8 8"
              fill="none"
              opacity={isDark ? 0.9 : 0.75}
            />

            {/* Flow Vector 2: Continuous ribbon spine */}
            <path
              d="M-60,300 C250,160 550,410 850,265 C1150,125 1390,350 1540,210"
              stroke="url(#monumentSpineGreenGrad)"
              strokeWidth="2.8"
              fill="none"
              opacity={isDark ? 0.7 : 0.55}
            />

            {/* Flow Vector 3: Lower sync stream (Clear Green & Mint) */}
            <path
              d="M-60,430 C300,550 640,270 980,440 C1280,590 1450,370 1540,410"
              stroke="#10b981"
              strokeWidth="1.8"
              strokeDasharray="6 6"
              fill="none"
              opacity={isDark ? 0.7 : 0.5}
            />

            {/* Flow Vector 4: Fine harmonic trace */}
            <path
              d="M-60,560 C380,440 700,620 1040,490 C1280,410 1440,530 1540,480"
              stroke="#34d399"
              strokeWidth="1.3"
              strokeDasharray="3 5"
              fill="none"
              opacity={isDark ? 0.55 : 0.4}
            />

            {/* Concentric Celestial Energy Rings in Clear Green */}
            <circle cx="720" cy="410" r="370" stroke="url(#ringGradGreen)" strokeWidth="1.1" strokeDasharray="4 10" />
            <circle cx="720" cy="410" r="255" stroke="url(#ringGradGreen)" strokeWidth="1.4" strokeDasharray="6 8" />
            <circle cx="720" cy="410" r="165" stroke="url(#ringGradGreen)" strokeWidth="1.8" />
          </g>
        )}

        {/* ── 2.5 ALGIERS SKYLINE & BUILDINGS SILHOUETTE ── */}
        {showMonument && (
          <g id="algiers-skyline" opacity={isDark ? 0.35 : 0.28}>
            {/* Far background skyline */}
            <path d="M 0 760 L 0 650 L 60 650 L 60 620 L 110 620 L 110 570 L 160 570 L 160 680 L 220 680 L 220 590 L 280 590 L 280 700 L 350 700 L 350 540 L 420 540 L 420 760 Z" fill="url(#fluidFlowGradGreen3)" />
            <path d="M 1440 760 L 1440 580 L 1370 580 L 1370 650 L 1310 650 L 1310 520 L 1250 520 L 1250 630 L 1180 630 L 1180 550 L 1100 550 L 1100 760 Z" fill="url(#fluidFlowGradGreen3)" />

            {/* Foreground skyline */}
            <path d="M 0 760 L 0 680 L 40 680 L 40 640 L 90 640 L 90 710 L 140 710 L 140 590 L 200 590 L 200 660 L 270 660 L 270 600 L 330 600 L 330 760 Z" fill="url(#fluidFlowGradGreen1)" opacity="0.6"/>
            <path d="M 1440 760 L 1440 620 L 1390 620 L 1390 560 L 1330 560 L 1330 680 L 1270 680 L 1270 590 L 1210 590 L 1210 710 L 1150 710 L 1150 630 L 1050 630 L 1050 760 Z" fill="url(#fluidFlowGradGreen1)" opacity="0.6"/>
            
            {/* Illuminated windows */}
            <g fill="#a7f3d0" opacity={isDark ? 0.6 : 0.3}>
               <rect x="20" y="660" width="4" height="6" />
               <rect x="30" y="660" width="4" height="6" />
               <rect x="20" y="672" width="4" height="6" />
               <rect x="30" y="672" width="4" height="6" />
               <rect x="100" y="650" width="4" height="6" />
               <rect x="110" y="650" width="4" height="6" />
               <rect x="160" y="620" width="6" height="4" />
               <rect x="170" y="620" width="6" height="4" />
               <rect x="160" y="630" width="6" height="4" />
               <rect x="170" y="630" width="6" height="4" />
               <rect x="1350" y="600" width="5" height="5" />
               <rect x="1360" y="600" width="5" height="5" />
               <rect x="1230" y="620" width="4" height="8" />
               <rect x="1240" y="620" width="4" height="8" />
               <rect x="1170" y="670" width="6" height="6" />
            </g>
          </g>
        )}

        {/* ── 3. MAKAM ECHAHID ARCHITECTURAL MASTERWORK SILHOUETTE (CLEAR GREEN RESTYLED) ── */}
        {showMonument && (
          <g id="makam-echahid-vector-art" transform="translate(0, 35)">
            {/* Eternal Flame Core Glow at Zenith */}
            <circle cx="720" cy="205" r="64" fill="url(#flameGradGreen)" opacity="0.35" filter="url(#zenithGlowMakamGreen)" />
            <circle cx="720" cy="205" r="24" fill="url(#flameGradGreen)" opacity="0.95" filter="url(#intenseGlowMakamGreen)" />
            <circle cx="720" cy="205" r="11" fill="#ffffff" opacity="0.98" />

            {/* Skyward Light Beam in Radiant Clear Green (Faisceau de Lumière au Zénith) */}
            <line
              x1="720"
              y1="10"
              x2="720"
              y2="480"
              stroke="url(#zenithBeamGreenGrad)"
              strokeWidth="3.8"
              strokeDasharray="10 8"
              opacity={isDark ? 0.95 : 0.85}
            />

            {/* ── REAR CENTRAL PALM (FEUILLE ARRIÈRE CENTRALE) ── */}
            <path
              d="M714,195 L694,760 L746,760 L726,195 Z"
              fill="url(#monumentRearPalmGreen)"
              opacity={isDark ? 0.85 : 0.7}
            />
            <line
              x1="720"
              y1="190"
              x2="720"
              y2="760"
              stroke="url(#monumentSpineGreenGrad)"
              strokeWidth="3.4"
              opacity={isDark ? 0.92 : 0.8}
            />

            {/* ── LEFT PALM (FEUILLE DE PALME GAUCHE - 92M D'ÉLÉGANCE EN VERT NATIONAL) ── */}
            {/* Outer Volumetric Solid Fill */}
            <path
              d="M720,195 C705,245 640,365 520,535 C460,620 410,695 380,760 L450,760 C480,705 530,630 590,550 C670,440 715,320 720,195 Z"
              fill="url(#monumentBodyLeftGreen)"
              opacity={isDark ? 0.95 : 0.88}
            />
            {/* Structural Outer Spine Arc with Glowing Clear Green Finish */}
            <path
              d="M720,190 C705,240 640,365 520,535 C460,620 410,695 380,760"
              stroke="url(#monumentSpineGreenGrad)"
              strokeWidth="4.8"
              strokeLinecap="round"
              filter="url(#intenseGlowMakamGreen)"
            />
            {/* Inner Architectural Ribs (Nervures architecturales louvers en vert émeraude clair) */}
            <path
              d="M720,195 C710,270 670,390 590,550 C530,630 480,705 450,760"
              stroke="#6ee7b7"
              strokeWidth="2.6"
              strokeOpacity={isDark ? 0.88 : 0.78}
            />
            <path
              d="M718,225 C690,325 635,445 560,575 C510,650 465,715 440,760"
              stroke="#10b981"
              strokeWidth="1.6"
              strokeDasharray="5 5"
              strokeOpacity={isDark ? 0.78 : 0.68}
            />
            <path
              d="M716,260 C695,350 655,460 595,580 C550,655 510,715 490,760"
              stroke="#34d399"
              strokeWidth="1.3"
              strokeOpacity={isDark ? 0.68 : 0.55}
            />
            <path
              d="M715,295 C698,380 665,485 615,595 C575,665 538,720 518,760"
              stroke="#a7f3d0"
              strokeWidth="1.0"
              strokeDasharray="3 4"
              strokeOpacity={isDark ? 0.58 : 0.45}
            />

            {/* ── RIGHT PALM (FEUILLE DE PALME DROITE) ── */}
            {/* Outer Volumetric Solid Fill */}
            <path
              d="M720,195 C735,245 800,365 920,535 C980,620 1030,695 1060,760 L990,760 C960,705 910,630 850,550 C770,440 725,320 720,195 Z"
              fill="url(#monumentBodyRightGreen)"
              opacity={isDark ? 0.95 : 0.88}
            />
            {/* Structural Outer Spine Arc */}
            <path
              d="M720,190 C735,240 800,365 920,535 C980,620 1030,695 1060,760"
              stroke="url(#monumentSpineGreenGrad)"
              strokeWidth="4.8"
              strokeLinecap="round"
              filter="url(#intenseGlowMakamGreen)"
            />
            {/* Inner Architectural Ribs */}
            <path
              d="M720,195 C730,270 770,390 850,550 C910,630 960,705 990,760"
              stroke="#6ee7b7"
              strokeWidth="2.6"
              strokeOpacity={isDark ? 0.88 : 0.78}
            />
            <path
              d="M722,225 C750,325 805,445 880,575 C930,650 975,715 1000,760"
              stroke="#10b981"
              strokeWidth="1.6"
              strokeDasharray="5 5"
              strokeOpacity={isDark ? 0.78 : 0.68}
            />
            <path
              d="M724,260 C745,350 785,460 845,580 C890,655 930,715 950,760"
              stroke="#34d399"
              strokeWidth="1.3"
              strokeOpacity={isDark ? 0.68 : 0.55}
            />
            <path
              d="M725,295 C742,380 775,485 825,595 C865,665 902,720 922,760"
              stroke="#a7f3d0"
              strokeWidth="1.0"
              strokeDasharray="3 4"
              strokeOpacity={isDark ? 0.58 : 0.45}
            />

            {/* ── SUMMIT TURRET & OBSERVATION CROWN (TOURELLE DU SOMMET EN VERT ÉMERAUDE & OR) ── */}
            <path
              d="M702,195 Q720,166 738,195 L732,222 Q720,230 708,222 Z"
              fill="#064e3b"
              stroke="#34d399"
              strokeWidth="2.8"
              filter="url(#softGlowMakamGreen)"
            />
            {/* Spire Needle & Golden Emerald Jewel */}
            <line x1="720" y1="138" x2="720" y2="168" stroke="#6ee7b7" strokeWidth="4.0" strokeLinecap="round" />
            <circle cx="720" cy="135" r="5.5" fill="#10b981" filter="url(#softGlowMakamGreen)" />
            <circle cx="720" cy="135" r="2" fill="#ffffff" />

            {/* ── ALGERIAN CRESCENT & STAR EMBLEM (HILAL & NADJMA EN VERT NATIONAL AU ZÉNITH) ── */}
            <g transform="translate(720, 105) scale(0.95)" filter="url(#softGlowMakamGreen)">
              {/* Crescent */}
              <path
                d="M-2,-12 A13,13 0 1,0 -2,12 A10,10 0 1,1 -2,-12 Z"
                fill="#10b981"
                opacity="0.98"
              />
              {/* 5-pointed Star tilted authentically */}
              <polygon
                points="4,-7 6,-2 11,-2 7,1 8,6 4,3 0,6 1,1 -3,-2 2,-2"
                fill="#34d399"
                opacity="0.98"
              />
            </g>

            {/* ── CENTRAL SUSPENDED DOME PLATFORM (FLAMME ÉTERNELLE & ESPLANADE) ── */}
            {/* Outer suspended ring */}
            <ellipse
              cx="720"
              cy="475"
              rx="108"
              ry="23"
              fill="#065f46"
              fillOpacity={isDark ? 0.6 : 0.42}
              stroke="url(#monumentSpineGreenGrad)"
              strokeWidth="2.8"
            />
            {/* Intermediate dome deck */}
            <ellipse
              cx="720"
              cy="475"
              rx="68"
              ry="14"
              fill="#064e3b"
              stroke="#6ee7b7"
              strokeWidth="2.2"
            />
            {/* Eternal flame pedestal center */}
            <ellipse
              cx="720"
              cy="475"
              rx="26"
              ry="8"
              fill="#10b981"
              filter="url(#intenseGlowMakamGreen)"
            />
            <ellipse
              cx="720"
              cy="475"
              rx="12"
              ry="4"
              fill="#a7f3d0"
            />

            {/* ── BASE ESPLANADE & TRIANGULAR PEDESTAL GEOMETRY ── */}
            <path
              d="M340,760 L1100,760 L1060,788 L380,788 Z"
              fill="url(#fluidFlowGradGreen1)"
              stroke="#059669"
              strokeWidth="2.0"
              strokeOpacity={isDark ? 0.75 : 0.55}
            />
            <line x1="450" y1="760" x2="990" y2="760" stroke="#34d399" strokeWidth="2.4" strokeOpacity={isDark ? 0.88 : 0.75} />

            {/* Geometric Louver Structural Radiants */}
            <g opacity={isDark ? 0.6 : 0.45} stroke="#10b981" strokeWidth="1.2">
              <line x1="560" y1="760" x2="675" y2="485" strokeDasharray="3 5" />
              <line x1="880" y1="760" x2="765" y2="485" strokeDasharray="3 5" />
              <line x1="620" y1="760" x2="695" y2="485" strokeDasharray="3 5" />
              <line x1="820" y1="760" x2="745" y2="485" strokeDasharray="3 5" />
            </g>
          </g>
        )}

        {/* ── 3.5 FLOATING FINANCIAL & ACCOUNTING ICONS ── */}
        <g id="financial-icons" stroke="#10b981" fill="none" strokeWidth="2.5" opacity={isDark ? 0.7 : 0.65}>
          {/* 1. Bar Chart (Top Left) */}
          <g transform="translate(180, 220)">
            <animateTransform attributeName="transform" type="translate" values="180,220; 180,200; 180,220" dur="6s" repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="rotate" values="-5; 5; -5" dur="8s" repeatCount="indefinite" additive="sum"/>
            <rect x="-20" y="-20" width="40" height="40" rx="4" strokeOpacity="0.5" />
            <rect x="-10" y="0" width="6" height="12" fill="#34d399" fillOpacity="0.4" />
            <rect x="0" y="-10" width="6" height="22" fill="#34d399" fillOpacity="0.4" />
            <rect x="10" y="-5" width="6" height="17" fill="#34d399" fillOpacity="0.4" />
            <line x1="-15" y1="15" x2="25" y2="15" strokeWidth="2"/>
          </g>

          {/* 2. Calculator (Bottom Left) */}
          <g transform="translate(300, 480)">
            <animateTransform attributeName="transform" type="translate" values="300,480; 300,500; 300,480" dur="7s" repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="rotate" values="10; -5; 10" dur="9s" repeatCount="indefinite" additive="sum"/>
            <rect x="-18" y="-25" width="36" height="50" rx="4" strokeOpacity="0.5" />
            <rect x="-12" y="-18" width="24" height="10" rx="2" fill="#10b981" fillOpacity="0.2" stroke="none" />
            <circle cx="-8" cy="2" r="2" fill="#34d399" stroke="none" />
            <circle cx="0" cy="2" r="2" fill="#34d399" stroke="none" />
            <circle cx="8" cy="2" r="2" fill="#34d399" stroke="none" />
            <circle cx="-8" cy="10" r="2" fill="#34d399" stroke="none" />
            <circle cx="0" cy="10" r="2" fill="#34d399" stroke="none" />
            <circle cx="8" cy="10" r="2" fill="#34d399" stroke="none" />
            <rect x="-10" y="15" width="20" height="4" rx="1" fill="#10b981" stroke="none" />
          </g>

          {/* 3. Document / G50 / Ledger (Top Right) */}
          <g transform="translate(1180, 180)">
            <animateTransform attributeName="transform" type="translate" values="1180,180; 1180,160; 1180,180" dur="6.5s" repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="rotate" values="-10; 10; -10" dur="7.5s" repeatCount="indefinite" additive="sum"/>
            <path d="M-15,-20 L10,-20 L20,-10 L20,25 L-15,25 Z" strokeOpacity="0.5" />
            <path d="M10,-20 L10,-10 L20,-10" strokeOpacity="0.5" />
            <line x1="-8" y1="-5" x2="12" y2="-5" strokeWidth="1.5" stroke="#34d399" />
            <line x1="-8" y1="5" x2="12" y2="5" strokeWidth="1.5" stroke="#34d399" />
            <line x1="-8" y1="15" x2="5" y2="15" strokeWidth="1.5" stroke="#34d399" />
          </g>

          {/* 4. Pie Chart (Middle Right) */}
          <g transform="translate(1300, 380)">
            <animateTransform attributeName="transform" type="translate" values="1300,380; 1300,410; 1300,380" dur="8s" repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="rotate" values="0; 15; 0" dur="10s" repeatCount="indefinite" additive="sum"/>
            <circle cx="0" cy="0" r="22" strokeOpacity="0.5" />
            <path d="M0,0 L0,-22 A22,22 0 0,1 22,0 Z" fill="#10b981" fillOpacity="0.3" stroke="none" />
            <path d="M0,0 L22,0 A22,22 0 0,1 -10,19 Z" fill="#34d399" fillOpacity="0.15" stroke="none" />
          </g>

          {/* 5. Stack of Coins (Bottom Right) */}
          <g transform="translate(1120, 520)">
            <animateTransform attributeName="transform" type="translate" values="1120,520; 1120,500; 1120,520" dur="7.5s" repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="rotate" values="5; -5; 5" dur="8.5s" repeatCount="indefinite" additive="sum"/>
            <ellipse cx="0" cy="10" rx="14" ry="5" strokeOpacity="0.5" />
            <ellipse cx="0" cy="0" rx="14" ry="5" strokeOpacity="0.5" />
            <ellipse cx="0" cy="-10" rx="14" ry="5" strokeOpacity="0.5" fill="#10b981" fillOpacity="0.2"/>
            <path d="M-14,-10 L-14,10 M14,-10 L14,10" strokeOpacity="0.5" />
          </g>
          
          {/* 6. Growth Arrow / Trendline (Center Left) */}
          <g transform="translate(150, 400)">
            <animateTransform attributeName="transform" type="translate" values="150,400; 150,380; 150,400" dur="6.8s" repeatCount="indefinite" />
            <path d="M-20,15 L-5,0 L5,5 L20,-10" stroke="#34d399" strokeWidth="3" />
            <polyline points="12,-10 20,-10 20,-2" stroke="#34d399" strokeWidth="3" fill="none"/>
            <circle cx="-20" cy="15" r="3" fill="#10b981" stroke="none"/>
            <circle cx="-5" cy="0" r="3" fill="#10b981" stroke="none"/>
            <circle cx="5" cy="5" r="3" fill="#10b981" stroke="none"/>
          </g>
        </g>

        {/* ── 4. FLOATING PARTICLES, NODES & ALGERIAN OCTAGRAMS ── */}
        {showParticles && (
          <g className="floating-particles" opacity={isDark ? 0.92 : 0.8}>
            {/* Luminous Clear Green Data Nodes */}
            <circle cx="240" cy="190" r="4.5" fill="#10b981" filter="url(#softGlowMakamGreen)" />
            <circle cx="320" cy="350" r="3.2" fill="#6ee7b7" />
            <circle cx="460" cy="150" r="3.8" fill="#059669" />
            <circle cx="980" cy="170" r="4.5" fill="#10b981" filter="url(#softGlowMakamGreen)" />
            <circle cx="1140" cy="270" r="3.2" fill="#6ee7b7" />
            <circle cx="1260" cy="190" r="4.8" fill="#059669" filter="url(#softGlowMakamGreen)" />
            <circle cx="610" cy="120" r="3.2" fill="#34d399" filter="url(#softGlowMakamGreen)" />
            <circle cx="830" cy="110" r="3.2" fill="#34d399" filter="url(#softGlowMakamGreen)" />

            {/* Connecting Accounting Network Lines */}
            <line x1="240" y1="190" x2="320" y2="350" stroke="#34d399" strokeWidth="0.9" strokeDasharray="2 4" opacity="0.5" />
            <line x1="980" y1="170" x2="1140" y2="270" stroke="#34d399" strokeWidth="0.9" strokeDasharray="2 4" opacity="0.5" />

            {/* Islamic 8-Point Octagram Accents in Clear Green (Modern Khatam Star) */}
            <g transform="translate(220, 270) scale(0.75)" stroke="#10b981" strokeWidth="1.4" fill="none" opacity="0.65">
              <rect x="-11" y="-11" width="22" height="22" />
              <rect x="-11" y="-11" width="22" height="22" transform="rotate(45)" />
              <circle cx="0" cy="0" r="3.2" fill="#6ee7b7" />
            </g>
            <g transform="translate(1220, 250) scale(0.75)" stroke="#10b981" strokeWidth="1.4" fill="none" opacity="0.65">
              <rect x="-11" y="-11" width="22" height="22" />
              <rect x="-11" y="-11" width="22" height="22" transform="rotate(45)" />
              <circle cx="0" cy="0" r="3.2" fill="#6ee7b7" />
            </g>
            <g transform="translate(720, 75) scale(0.65)" stroke="#34d399" strokeWidth="1.3" fill="none" opacity="0.75">
              <rect x="-10" y="-10" width="20" height="20" />
              <rect x="-10" y="-10" width="20" height="20" transform="rotate(45)" />
              <circle cx="0" cy="0" r="2.8" fill="#10b981" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};

