import React, { useId } from 'react';
import { ArtKind, Product } from '../types';

/*
 * Modern layered vector product illustrations.
 * Uses subtle linear gradients, specular highlights, and refined edge strokes
 * for a crisp, dimensional tablet POS look.
 */

const ART_RENDERERS: Record<ArtKind, (p: string) => React.ReactNode> = {
  bolt: (p) => (
    <g transform="rotate(-35 50 50)">
      <rect x="35" y="40" width="49" height="20" rx="4" fill={`url(#${p}-steel)`} />
      <path
        d="M46 40l-4 20M55 40l-4 20M64 40l-4 20M73 40l-4 20"
        stroke="#475569"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <rect x="16" y="29" width="21" height="42" rx="6" fill={`url(#${p}-steelD)`} />
      <path d="M17 42h19M17 58h19" stroke="#334155" strokeWidth="1.6" opacity="0.45" />
      <path d="M20 34h12" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    </g>
  ),
  screw: (p) => (
    <g transform="rotate(-35 50 50)">
      <path d="M30 42h42l14 8-14 8H30z" fill={`url(#${p}-steel)`} />
      <path
        d="M41 40l-5 20M51 40l-5 20M61 40l-5 20M71 42l-4 16"
        stroke="#475569"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path d="M18 32h9l5 10v16l-5 10h-9a2 2 0 01-2-2V34a2 2 0 012-2z" fill={`url(#${p}-steelD)`} />
      <path d="M21 37v26" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
    </g>
  ),
  nail: (p) => (
    <g>
      {[28, 50, 72].map((x, i) => (
        <g key={x} transform={`rotate(${(i - 1) * 12} ${x} 50)`}>
          <path d={`M${x - 3.5} 22h7v50l-3.5 13-3.5-13z`} fill={`url(#${p}-steel)`} />
          <rect x={x - 10} y="15" width="20" height="7.5" rx="3.5" fill={`url(#${p}-steelD)`} />
          <path d={`M${x - 6} 17.5h12`} stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
        </g>
      ))}
    </g>
  ),
  nut: (p) => (
    <g>
      <path d="M50 15l31 17.5v35L50 85 19 67.5v-35z" fill={`url(#${p}-steel)`} />
      <path d="M50 19l27 15v31L50 81" stroke="#ffffff" strokeWidth="1.6" fill="none" opacity="0.5" />
      <circle cx="50" cy="50" r="18" fill={`url(#${p}-steelD)`} />
      <circle cx="50" cy="50" r="10.5" fill="#ffffff" />
      <circle cx="50" cy="50" r="13.5" fill="none" stroke="#334155" strokeWidth="1.4" strokeDasharray="3 2.5" opacity="0.45" />
    </g>
  ),
  hammer: (p) => (
    <g transform="rotate(35 50 50)">
      <rect x="44" y="34" width="12" height="52" rx="5.5" fill={`url(#${p}-wood)`} />
      <rect x="43.5" y="61" width="13" height="25" rx="5.5" fill={`url(#${p}-teal)`} />
      <path d="M26 18h42a8 8 0 018 8v12H26z" fill={`url(#${p}-steelD)`} />
      <path d="M26 18c-8 2-12 10-12 20 6-8 8-9 12-8z" fill={`url(#${p}-steelD)`} />
      <path d="M30 22h36" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
    </g>
  ),
  wrench: (p) => (
    <g transform="rotate(45 50 50)">
      <rect x="43" y="34" width="14" height="47" rx="7" fill={`url(#${p}-steel)`} />
      <path d="M38 12c-8 4-12 12-9 20 3 7 10 10 21 10s18-3 21-10c3-8-1-16-9-20v17H38z" fill={`url(#${p}-steelD)`} />
      <path d="M47 41v32" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
      <circle cx="50" cy="73" r="4" fill="#ffffff" />
    </g>
  ),
  screwdriver: (p) => (
    <g transform="rotate(45 50 50)">
      <rect x="46.5" y="10" width="7" height="42" rx="2" fill={`url(#${p}-steel)`} />
      <rect x="39" y="48" width="22" height="40" rx="9" fill={`url(#${p}-orange)`} />
      <rect x="43" y="54" width="4" height="28" rx="2" fill="#ffffff" opacity="0.35" />
      <rect x="53" y="54" width="4" height="28" rx="2" fill="#7c2d12" opacity="0.2" />
    </g>
  ),
  pliers: (p) => (
    <g>
      <path d="M38 17l10 33-20 36-10-6 20-34-8-26z" fill={`url(#${p}-teal)`} />
      <path d="M62 17L52 50l20 36 10-6-20-34 8-26z" fill={`url(#${p}-teal)`} />
      <path d="M38 14l12 28 12-28-8-3-4 12-4-12z" fill={`url(#${p}-steelD)`} />
      <circle cx="50" cy="50" r="6" fill={`url(#${p}-steel)`} />
      <circle cx="50" cy="50" r="2.2" fill="#334155" />
    </g>
  ),
  saw: (p) => (
    <g transform="rotate(-20 50 50)">
      <path d="M36 38h54l-4 18-5-6-5 7-5-6-5 7-5-6-5 7-5-6-5 7-5-6z" fill={`url(#${p}-steel)`} />
      <path d="M40 42h44" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      <path d="M10 32h28v34H14a6 6 0 01-6-6V36z" fill={`url(#${p}-wood)`} />
      <rect x="16" y="41" width="12" height="15" rx="5" fill="#ffffff" />
    </g>
  ),
  tape: (p) => (
    <g>
      <path d="M64 70h26v10H52z" fill={`url(#${p}-amber)`} />
      <path d="M71 70v5M78 70v5M85 70v5" stroke="#78350f" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="16" y="22" width="58" height="58" rx="18" fill={`url(#${p}-teal)`} />
      <circle cx="45" cy="51" r="17" fill="#ffffff" />
      <circle cx="45" cy="51" r="7" fill={`url(#${p}-amber)`} />
      <path d="M24 31h24" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
    </g>
  ),
  trowel: (p) => (
    <g>
      <path d="M14 76l34-52 22 32z" fill={`url(#${p}-steel)`} />
      <path d="M26 67l20-31" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <path d="M48 46l16-10" stroke="#475569" strokeWidth="5.5" strokeLinecap="round" />
      <rect x="60" y="22" width="30" height="14" rx="7" transform="rotate(-32 75 29)" fill={`url(#${p}-wood)`} />
    </g>
  ),
  drill: (p) => (
    <g>
      <rect x="14" y="19" width="53" height="29" rx="11" fill={`url(#${p}-teal)`} />
      <path d="M23 26h26" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
      <rect x="24" y="32" width="18" height="5" rx="2.5" fill="#134e4a" opacity="0.4" />
      <rect x="67" y="24" width="12" height="19" rx="3.5" fill={`url(#${p}-dark)`} />
      <rect x="79" y="30.5" width="15" height="6" rx="2.5" fill={`url(#${p}-steel)`} />
      <path d="M28 48h21l-7 27H25z" fill={`url(#${p}-dark)`} />
      <rect x="49" y="50" width="7" height="12" rx="2.5" fill={`url(#${p}-amber)`} />
      <rect x="18" y="72" width="34" height="14" rx="5" fill={`url(#${p}-tealD)`} />
    </g>
  ),
  grinder: (p) => (
    <g>
      <rect x="10" y="38" width="46" height="26" rx="12" fill={`url(#${p}-teal)`} />
      <path d="M18 44h26" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
      <rect x="52" y="32" width="24" height="34" rx="7" fill={`url(#${p}-dark)`} />
      <ellipse cx="64" cy="72" rx="28" ry="9" fill={`url(#${p}-steel)`} />
      <rect x="58" y="14" width="12" height="20" rx="5" fill={`url(#${p}-amber)`} />
    </g>
  ),
  cable: (p) => (
    <g fill="none">
      <circle cx="47" cy="53" r="30" fill={`url(#${p}-orange)`} />
      <circle cx="47" cy="53" r="20" stroke="#7c2d12" strokeWidth="1.6" opacity="0.25" />
      <circle cx="47" cy="53" r="11" fill="#ffffff" />
      <path d="M71 37c10-6 9-14 17-19" stroke={`url(#${p}-orange)`} strokeWidth="7.5" strokeLinecap="round" />
      <path d="M86 19l6-4" stroke={`url(#${p}-amber)`} strokeWidth="4" strokeLinecap="round" />
      <path d="M29 36a24 24 0 0120-8" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />
    </g>
  ),
  bulb: (p) => (
    <g>
      <path d="M50 12c-17 0-29 12-29 28 0 12 9 17 12 28h34c3-11 12-16 12-28 0-16-12-28-29-28z" fill={`url(#${p}-amber)`} opacity="0.9" />
      <path d="M32 30c2-7 8-11 14-12" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" fill="none" />
      <path d="M40 42l10 12 10-12M50 54v14" stroke="#92400e" strokeWidth="2" strokeLinecap="round" fill="none" />
      <rect x="35" y="68" width="30" height="16" rx="5" fill={`url(#${p}-steel)`} />
      <path d="M37 76h26" stroke="#475569" strokeWidth="1.6" />
    </g>
  ),
  switch: (p) => (
    <g>
      <rect x="20" y="14" width="60" height="72" rx="12" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="37" y="30" width="26" height="40" rx="6" fill={`url(#${p}-steel)`} />
      <path d="M38 52h24" stroke="#64748b" strokeWidth="1.6" />
      <circle cx="50" cy="41" r="3.5" fill={`url(#${p}-teal)`} />
    </g>
  ),
  socket: (p) => (
    <g>
      <rect x="16" y="16" width="68" height="68" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="45" y="29" width="10" height="15" rx="2.5" fill={`url(#${p}-dark)`} />
      <rect x="29" y="56" width="15" height="9" rx="2.5" fill={`url(#${p}-dark)`} />
      <rect x="56" y="56" width="15" height="9" rx="2.5" fill={`url(#${p}-dark)`} />
      <circle cx="70" cy="30" r="4" fill={`url(#${p}-teal)`} />
    </g>
  ),
  elbow: (p) => (
    <g>
      <path d="M22 18h26v26a10 10 0 0010 10h24v26H58a36 36 0 01-36-36z" fill={`url(#${p}-steel)`} />
      <path d="M32 24v19a24 24 0 0024 24h18" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.55" />
      <rect x="17" y="13" width="36" height="12" rx="4" fill={`url(#${p}-steelD)`} />
      <rect x="75" y="49" width="12" height="36" rx="4" fill={`url(#${p}-steelD)`} />
    </g>
  ),
  pipe: (p) => (
    <g transform="rotate(-30 50 50)">
      {[30, 50].map((y) => (
        <g key={y}>
          <rect x="10" y={y} width="76" height="17" rx="2" fill={`url(#${p}-steel)`} />
          <ellipse cx="86" cy={y + 8.5} rx="5" ry="8.5" fill={`url(#${p}-dark)`} />
          <rect x="10" y={y} width="11" height="17" rx="3" fill={`url(#${p}-steelD)`} />
        </g>
      ))}
    </g>
  ),
  tap: (p) => (
    <g>
      <rect x="14" y="40" width="46" height="18" rx="5" fill={`url(#${p}-amber)`} />
      <path d="M52 40h14a18 18 0 0118 18v10H68V58H52z" fill={`url(#${p}-amber)`} />
      <rect x="34" y="26" width="10" height="14" fill={`url(#${p}-steel)`} />
      <rect x="22" y="18" width="34" height="10" rx="5" fill={`url(#${p}-teal)`} />
      <path d="M76 74c-5 7-7 9-7 12a7 7 0 0014 0c0-3-2-5-7-12z" fill="#38bdf8" />
    </g>
  ),
  tank: (p) => (
    <g>
      <path d="M22 28h56v52a6 6 0 01-6 6H28a6 6 0 01-6-6z" fill={`url(#${p}-dark)`} />
      <path d="M22 28c4-12 52-12 56 0z" fill={`url(#${p}-steelD)`} />
      <rect x="40" y="12" width="20" height="8" rx="3" fill={`url(#${p}-teal)`} />
      <path d="M24 46h52M24 66h52" stroke="#94a3b8" strokeWidth="1.8" opacity="0.5" />
    </g>
  ),
  paint: (p) => (
    <g>
      <path d="M26 30c0-24 48-24 48 0" fill="none" stroke="#64748b" strokeWidth="3" />
      <path d="M22 30h56v50c0 8-56 8-56 0z" fill={`url(#${p}-steel)`} />
      <rect x="22" y="46" width="56" height="24" fill={`url(#${p}-teal)`} />
      <ellipse cx="50" cy="30" rx="28" ry="7" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <path d="M62 31v18a5 5 0 0010 0V30" fill="#ffffff" />
    </g>
  ),
  brush: (p) => (
    <g transform="rotate(35 50 50)">
      <rect x="45" y="48" width="10" height="38" rx="5" fill={`url(#${p}-wood)`} />
      <rect x="30" y="36" width="40" height="16" rx="3" fill={`url(#${p}-steel)`} />
      <path d="M30 36V16c8-6 32-6 40 0v20z" fill={`url(#${p}-teal)`} />
      <path d="M40 18v18M50 16v20M60 18v18" stroke="#ffffff" strokeWidth="1.6" opacity="0.45" />
    </g>
  ),
  roller: (p) => (
    <g>
      <rect x="14" y="18" width="60" height="24" rx="10" fill={`url(#${p}-teal)`} />
      <path d="M22 24h40" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />
      <path d="M74 30h10v26H48v14" fill="none" stroke="#475569" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="41" y="64" width="14" height="24" rx="5" fill={`url(#${p}-wood)`} />
    </g>
  ),
  tube: (p) => (
    <g transform="rotate(25 50 50)">
      <path d="M44 20l4-12h4l4 12z" fill={`url(#${p}-orange)`} />
      <rect x="40" y="20" width="20" height="9" rx="2" fill={`url(#${p}-steelD)`} />
      <rect x="32" y="29" width="36" height="52" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.8" />
      <rect x="32" y="43" width="36" height="22" fill={`url(#${p}-teal)`} />
      <rect x="36" y="81" width="28" height="7" rx="2" fill={`url(#${p}-steel)`} />
    </g>
  ),
  cement: (p) => (
    <g>
      <path d="M24 20c10 5 42 5 52 0l-4 14 6 46c-12 8-44 8-56 0l6-46z" fill="#e2ded5" stroke="#b8b2a6" strokeWidth="1.5" />
      <rect x="29" y="44" width="42" height="24" rx="5" fill={`url(#${p}-teal)`} />
      <path d="M37 53h26M41 60h18" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  ),
  sand: (p) => (
    <g>
      <path d="M8 82c14-6 22-48 40-52 20 2 28 44 44 52z" fill={`url(#${p}-sand)`} />
      <circle cx="37" cy="60" r="2" fill="#b45309" opacity="0.45" />
      <circle cx="52" cy="48" r="2" fill="#b45309" opacity="0.45" />
      <circle cx="60" cy="68" r="2" fill="#b45309" opacity="0.45" />
      <path d="M62 14l14 22" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
      <path d="M70 34l12-8 8 14-12 8z" fill={`url(#${p}-steelD)`} />
    </g>
  ),
  brick: (p) => (
    <g>
      <rect x="12" y="56" width="36" height="24" rx="3" fill={`url(#${p}-steel)`} />
      <rect x="52" y="56" width="36" height="24" rx="3" fill={`url(#${p}-steel)`} />
      <rect x="32" y="28" width="36" height="24" rx="3" fill={`url(#${p}-steel)`} />
      {[20, 60, 40].map((x, i) => (
        <path key={x} d={`M${x} ${i === 2 ? 34 : 62}h6v12h-6zM${x + 14} ${i === 2 ? 34 : 62}h6v12h-6z`} fill={`url(#${p}-steelD)`} />
      ))}
    </g>
  ),
  rebar: (p) => (
    <g transform="rotate(-35 50 50)">
      {[34, 48, 62].map((y) => (
        <g key={y}>
          <rect x="8" y={y} width="84" height="9" rx="4.5" fill={`url(#${p}-steelD)`} />
          <path d={`M22 ${y}l-4 9M38 ${y}l-4 9M54 ${y}l-4 9M70 ${y}l-4 9M86 ${y}l-4 9`} stroke="#1e293b" strokeWidth="1.5" opacity="0.4" />
        </g>
      ))}
      <rect x="44" y="30" width="9" height="45" rx="4" fill={`url(#${p}-teal)`} />
    </g>
  ),
  sheet: (p) => (
    <g>
      <path d="M12 32l12-10 12 10 12-10 12 10 12-10 16 10v46L72 68 60 78 48 68 36 78 24 68 12 78z" fill={`url(#${p}-teal)`} />
      <path d="M24 22v46M36 32v46M48 22v46M60 32v46M72 22v46" stroke="#ffffff" strokeWidth="1.6" opacity="0.45" />
    </g>
  ),
  wire: (p) => (
    <g fill="none">
      <ellipse cx="50" cy="54" rx="34" ry="26" fill={`url(#${p}-steel)`} />
      <ellipse cx="50" cy="54" rx="24" ry="17" stroke="#64748b" strokeWidth="1.8" />
      <ellipse cx="50" cy="54" rx="14" ry="9" fill="#ffffff" />
      <path d="M50 28V15M42 30l-6-10M58 30l6-10" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  ),
  helmet: (p) => (
    <g>
      <path d="M18 66c0-24 13-40 32-40s32 16 32 40z" fill={`url(#${p}-amber)`} />
      <path d="M42 28V18h16v10" fill={`url(#${p}-amber)`} />
      <path d="M50 28v38" stroke="#ffffff" strokeWidth="2" opacity="0.4" />
      <rect x="10" y="64" width="80" height="12" rx="6" fill={`url(#${p}-amber)`} />
    </g>
  ),
  gloves: (p) => (
    <g>
      <path d="M34 62L22 46c-3-6 4-10 9-5l7 8V22c0-7 10-7 10 0v18-24c0-7 10-7 10 0v24-20c0-7 10-7 10 0v24-14c0-7 10-7 10 0v36L70 72H40z" fill={`url(#${p}-orange)`} />
      <rect x="39" y="72" width="33" height="14" rx="4" fill={`url(#${p}-dark)`} />
    </g>
  ),
  goggles: () => (
    <g>
      <path d="M12 46c-6-2-6-8-6-8M88 46c6-2 6-8 6-8" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
      <path d="M12 38c10-6 66-6 76 0v18c0 8-6 14-16 14-12 0-12-12-22-12s-10 12-22 12c-10 0-16-6-16-14z" fill="#bae6fd" stroke="#0284c7" strokeWidth="2" />
      <path d="M22 46h12" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
    </g>
  ),
  lock: (p) => (
    <g>
      <path d="M32 46V32a18 18 0 0136 0v14" fill="none" stroke={`url(#${p}-steelD)`} strokeWidth="9" strokeLinecap="round" />
      <rect x="22" y="44" width="56" height="42" rx="11" fill={`url(#${p}-amber)`} />
      <circle cx="50" cy="61" r="6" fill="#1e293b" />
      <path d="M50 64v10" stroke="#1e293b" strokeWidth="4.5" strokeLinecap="round" />
    </g>
  ),
  hinge: (p) => (
    <g>
      <rect x="14" y="20" width="32" height="62" rx="4" fill={`url(#${p}-steel)`} />
      <rect x="54" y="20" width="32" height="62" rx="4" fill={`url(#${p}-steel)`} />
      <rect x="44" y="14" width="12" height="74" rx="6" fill={`url(#${p}-steelD)`} />
      {[32, 51, 70].map((y) => (
        <g key={y}>
          <circle cx="29" cy={y} r="4" fill="#ffffff" />
          <circle cx="71" cy={y} r="4" fill="#ffffff" />
        </g>
      ))}
    </g>
  ),
  box: (p) => (
    <g>
      <path d="M50 16l34 16-34 16-34-16z" fill={`url(#${p}-sand)`} />
      <path d="M16 32l34 16v38L16 70z" fill={`url(#${p}-wood)`} />
      <path d="M84 32L50 48v38l34-16z" fill="#b98250" />
      <path d="M33 24l34 16v12" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
    </g>
  ),
};

export const ART_KINDS = Object.keys(ART_RENDERERS) as ArtKind[];

const TINTS: Record<string, string> = {
  Fasteners: 'bg-gradient-to-br from-slate-100 to-slate-200/70',
  'Hand Tools': 'bg-gradient-to-br from-amber-50 to-orange-100/60',
  'Power Tools': 'bg-gradient-to-br from-teal-50 to-emerald-100/60',
  Electrical: 'bg-gradient-to-br from-amber-50 to-yellow-100/70',
  Plumbing: 'bg-gradient-to-br from-sky-50 to-blue-100/60',
  Paint: 'bg-gradient-to-br from-violet-50 to-purple-100/60',
  Building: 'bg-gradient-to-br from-stone-100 to-amber-100/50',
  Roofing: 'bg-gradient-to-br from-emerald-50 to-teal-100/60',
  Safety: 'bg-gradient-to-br from-rose-50 to-orange-100/60',
  'Locks & Fittings': 'bg-gradient-to-br from-indigo-50 to-slate-100/80',
};

export const Illustration: React.FC<{ kind: ArtKind; className?: string }> = ({
  kind,
  className,
}) => {
  const uid = useId().replace(/:/g, '');
  const renderer = ART_RENDERERS[kind] || ART_RENDERERS.box;

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-teal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
        <linearGradient id={`${uid}-tealD`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#134e4a" />
        </linearGradient>
        <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={`${uid}-steelD`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={`${uid}-amber`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={`${uid}-orange`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e6b17a" />
          <stop offset="100%" stopColor="#b47b44" />
        </linearGradient>
        <linearGradient id={`${uid}-sand`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5deb3" />
          <stop offset="100%" stopColor="#dfb672" />
        </linearGradient>
        <linearGradient id={`${uid}-dark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0f172a" floodOpacity="0.14" />
        </filter>
      </defs>
      <g filter={`url(#${uid}-shadow)`}>{renderer(uid)}</g>
    </svg>
  );
};

/** A product photo when one was uploaded, otherwise its modern layered illustration. */
export const ProductArt: React.FC<{
  product: Pick<Product, 'name' | 'category' | 'art' | 'imageDataUrl'>;
  className?: string;
}> = ({ product, className = '' }) => (
  <div
    className={`flex items-center justify-center overflow-hidden rounded-xl ring-1 ring-slate-900/5 ${
      TINTS[product.category] || 'bg-gradient-to-br from-slate-50 to-slate-100'
    } ${className}`}
  >
    {product.imageDataUrl ? (
      <img src={product.imageDataUrl} alt="" className="h-full w-full object-cover" />
    ) : (
      <Illustration kind={product.art || 'box'} className="h-full w-full p-1.5" />
    )}
  </div>
);
