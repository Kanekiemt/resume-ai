import { useState } from 'react';

const BG_IMAGE = '/36e753fcdc407779440d726f16d20241.jpg';

/* ── Comet fragments — Your Name style ── */
// Generated once at module load, not during render: Math.random() in a
// component body both violates purity and reshuffles the comets on every
// re-render.
const COMET_FRAGMENTS = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: `${2 + Math.random() * 96}%`,
  top: `${Math.random() * 100}%`,
  size: 1.5 + Math.random() * 5,
  duration: 6 + Math.random() * 14,
  delay: Math.random() * 10,
}));

function CometFragments() {
  const fragments = COMET_FRAGMENTS;

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none" style={{ zIndex: 2 }}>
      {fragments.map((f) => (
        <div
          key={f.id}
          className="comet-fragment"
          style={{
            left: f.left,
            top: f.top,
            width: f.size,
            height: f.size,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            boxShadow: `0 0 ${f.size * 4}px rgba(190,175,255,0.55), 0 0 ${f.size * 8}px rgba(232,230,245,0.25)`,
          }}
        />
      ))}
    </div>
  );
}

export default function CinematicBackground() {
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <div aria-hidden="true" className="fixed inset-0 overflow-hidden" style={{ zIndex: 0 }}>
      {/* Layer 0: Base image — softer blur for dreamy feel */}
      <img
        src={BG_IMAGE}
        alt=""
        onLoad={() => setImgLoaded(true)}
        style={{
          position: 'absolute', inset: 0,
          width: '100%', height: '100%',
          objectFit: 'cover', objectPosition: 'center',
          filter: 'blur(2px) brightness(0.75) saturate(1.2)',
          transform: 'scale(1.05)',
          opacity: imgLoaded ? 1 : 0,
          transition: 'opacity 1.5s ease-in-out',
        }}
      />

      {/* Layer 0b: Starfield — 爱蜜莉雅的星空（SVG 点阵平铺） */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cg fill='white'%3E%3Ccircle cx='20' cy='30' r='1' opacity='.8'/%3E%3Ccircle cx='80' cy='12' r='.7' opacity='.5'/%3E%3Ccircle cx='150' cy='60' r='1.2' opacity='.9'/%3E%3Ccircle cx='210' cy='24' r='.8' opacity='.6'/%3E%3Ccircle cx='40' cy='120' r='.7' opacity='.5'/%3E%3Ccircle cx='120' cy='100' r='1' opacity='.7'/%3E%3Ccircle cx='190' cy='140' r='.7' opacity='.5'/%3E%3Ccircle cx='60' cy='200' r='1.1' opacity='.8'/%3E%3Ccircle cx='170' cy='210' r='.8' opacity='.6'/%3E%3Ccircle cx='220' cy='180' r='1' opacity='.7'/%3E%3Ccircle cx='10' cy='170' r='.6' opacity='.4'/%3E%3Ccircle cx='100' cy='160' r='.6' opacity='.4'/%3E%3C/g%3E%3C/svg%3E")`,
        backgroundSize: '240px 240px',
        opacity: 0.5,
      }} />

      {/* Layer 0c: Wall texture — 进击的巨人之墙（淡淡的砖缝） */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `
          repeating-linear-gradient(90deg, transparent 0 159px, rgba(255,255,255,0.03) 159px 160px),
          repeating-linear-gradient(0deg, transparent 0 89px, rgba(255,255,255,0.02) 89px 90px)
        `,
      }} />

      {/* Layer 1: Twilight gradient — 紫罗兰深空，上紫下红 */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `
          linear-gradient(175deg,
            rgba(16,12,40,0.55) 0%,
            rgba(46,36,96,0.28) 30%,
            rgba(70,60,140,0.12) 55%,
            rgba(160,60,70,0.10) 80%,
            rgba(198,54,44,0.18) 100%
          )
        `,
        mixBlendMode: 'overlay',
      }} />

      {/* Layer 2: Soft vignette */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `radial-gradient(ellipse at 50% 45%, transparent 35%, rgba(20,20,50,0.2) 65%, rgba(15,15,35,0.5) 100%)`,
      }} />

      {/* Layer 3: Violet bloom — 右上紫罗兰辉光 + 左下调查兵团红晕 */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `
          radial-gradient(ellipse 600px 400px at 70% 20%, rgba(150,130,255,0.16) 0%, transparent 55%),
          radial-gradient(ellipse 350px 250px at 25% 75%, rgba(111,177,232,0.08) 0%, transparent 50%),
          radial-gradient(ellipse 400px 300px at 85% 90%, rgba(198,54,44,0.07) 0%, transparent 55%)
        `,
      }} />

      {/* Layer 4: Atmospheric haze at horizon */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: '30%',
        background: `linear-gradient(180deg, transparent 0%, rgba(180,160,200,0.06) 50%, rgba(120,100,160,0.15) 100%)`,
      }} />

      {/* Layer 5: Top cool gradient */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: '40%',
        background: `linear-gradient(180deg, rgba(15,20,50,0.4) 0%, rgba(25,35,70,0.1) 50%, transparent 100%)`,
      }} />

      {/* Comet fragments */}
      <CometFragments />
    </div>
  );
}
