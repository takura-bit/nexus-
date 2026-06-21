// Ready-to-send design style presets for MUSE. Each preset carries a precise
// TOKEN CONTRACT (exact hex, type scale, spacing, radius, shadow, motion) so the
// output is deterministic and reproducibly "studio grade" — not improvised every
// time. Full output-format rules live in MUSE's system prompt; TAIL only restates
// the essentials so a preset still works if sent to another agent.
const TAIL =
  '\n\nApply this contract EXACTLY (you may extend it, never contradict it). Redesign the attached screen — or the described NEXUS screen — fully in this aesthetic. Reply with ONE complete self-contained ```html block (full <!DOCTYPE html>…</html>, all CSS in a single inline <style>, no external deps, system/Google-safe fonts only), responsive, with real :hover/:focus-visible states and smooth transitions. One short intro line, then the code. No critique.'

export const DESIGN_STYLES = [
  {
    id: 'linear',
    label: 'Linear',
    emoji: '⚡',
    prompt:
      'STYLE: Linear — ultra-sleek dark product UI.\n' +
      '• Palette: bg #08080b, surface #0e0e12, surface-2 #15151b, border rgba(255,255,255,.06), text #f7f7f8, text-dim #8a8a94, accent #5e6ad2 (electric indigo).\n' +
      '• Type: Inter; scale 12/13/14/16/20/28/40; headings weight 600 with -0.02em tracking; body 400/14 at 1.5 line-height.\n' +
      '• Spacing: 8px base grid (4/8/12/16/24/32/48). Radius 6/8/10. Hairline 1px borders, never heavy.\n' +
      '• Depth: micro-shadows only — 0 1px 2px rgba(0,0,0,.4); one subtle radial violet glow behind the hero.\n' +
      '• Motion: 120ms ease-out on hover/focus; snappy, never bouncy. High information density done elegantly.' +
      TAIL
  },
  {
    id: 'apple',
    label: 'Apple / Premium',
    emoji: '🍎',
    prompt:
      'STYLE: Apple-grade premium.\n' +
      '• Palette (light): bg #fbfbfd, surface #ffffff, border rgba(0,0,0,.08), text #1d1d1f, text-dim #6e6e73, accent #0071e3.\n' +
      '• Type: "SF Pro Display", Inter, -apple-system; large elegant display 40–64px weight 600 tracking -0.02em; body 17/1.6 weight 400.\n' +
      '• Spacing: very generous — 8px base but sections breathe at 64–120px vertical rhythm; max content width ~980px centered.\n' +
      '• Radius: large 18/24px. Depth: soft realistic shadows 0 12px 40px rgba(0,0,0,.08), no harsh edges.\n' +
      '• Motion: calm 250ms ease. Optical alignment perfect. Restraint and luxury over decoration; one accent only.' +
      TAIL
  },
  {
    id: 'vercel',
    label: 'Vercel / Geist',
    emoji: '▲',
    prompt:
      'STYLE: Vercel / Geist — technical monochrome.\n' +
      '• Palette: true black #000 & white #fff; greys #111/#171717/#666/#888/#eaeaea; ONE accent only where needed (#0070f3).\n' +
      '• Type: Inter/Geist Sans for UI, ui-monospace ("Geist Mono", SFMono) for labels, metadata, numbers, code.\n' +
      '• Spacing: precise 4/8 grid, lots of clean negative space; strong 1px #eaeaea dividers (dark: #222).\n' +
      '• Radius: small 5–8px or sharp. Very high contrast, geometric, no gradients, no glow.\n' +
      '• Motion: 100–150ms linear. Crisp, engineered, documentation-clean.' +
      TAIL
  },
  {
    id: 'aurora',
    label: 'Glass / Aurora',
    emoji: '🔮',
    prompt:
      'STYLE: Glassmorphism over an aurora field.\n' +
      '• Backdrop: deep #0a0a12 with a vibrant aurora — overlapping radial blobs violet #7c3aed → cyan #06b6d4 → pink #ec4899, heavily blurred.\n' +
      '• Glass cards: background rgba(255,255,255,.07), backdrop-filter blur(20px) saturate(140%), 1px rgba(255,255,255,.14) border, inner highlight on top edge.\n' +
      '• Text: #f5f5ff on glass, dim #c4c4e0 — keep ≥4.5:1 (add a subtle dark scrim under text if needed).\n' +
      '• Type: Inter; scale 13/15/18/24/34; headings 600.\n' +
      '• Radius: 18/24px. Depth: layered — outer 0 20px 60px rgba(0,0,0,.4) + inner glow. Motion: 200ms ease, soft.' +
      TAIL
  },
  {
    id: 'editorial',
    label: 'Notion / Editorial',
    emoji: '📰',
    prompt:
      'STYLE: Notion-like editorial calm.\n' +
      '• Palette: bg #ffffff, surface #f7f7f5, border #e9e9e7, text #37352f, text-dim #787774, accent #2383e2 used sparingly.\n' +
      '• Type: a refined serif for headings ("Lora", Georgia) 28–40px, clean sans body (Inter) 16/1.7; excellent readability.\n' +
      '• Spacing: 8px base, comfortable 24–40px block rhythm, max text width ~720px.\n' +
      '• Radius: gentle 6/8px. Dividers: 1px #e9e9e7. No heavy color, no glow, friendly rounded controls.\n' +
      '• Motion: 150ms ease. Warm, document-like, content-first.' +
      TAIL
  },
  {
    id: 'brutalist',
    label: 'Neo-brutalist',
    emoji: '🟨',
    prompt:
      'STYLE: Neo-brutalist.\n' +
      '• Palette: paper #fffdf5, ink #111, primary blocks yellow #ffd400 / blue #2b6def / red #ff4d3d / green #16c47f.\n' +
      '• Borders: thick 2–3px solid #111 on everything; hard offset shadows 4px 4px 0 #111 (no blur).\n' +
      '• Type: huge confident display (Archivo/"Space Grotesk", system bold) 40–80px weight 800; body monospace or bold sans 16px.\n' +
      '• Spacing: chunky 16/24/32; flat surfaces, no gradients. Radius 0 or tiny.\n' +
      '• Motion: snappy 80ms; on hover translate(-2px,-2px) and grow the offset shadow. Playful yet striking, intentional.' +
      TAIL
  },
  {
    id: 'swiss',
    label: 'Swiss / Minimal',
    emoji: '⬜',
    prompt:
      'STYLE: Swiss / International Typographic.\n' +
      '• Palette: white #fff, black #111, ONE red accent #e30613. Nothing else.\n' +
      '• Type: Helvetica/Inter; strict hierarchy 12/14/16/24/48/72; tight tracking on display; flush-left, ragged right.\n' +
      '• Layout: visible strict modular grid (12 col), generous negative space, baseline rhythm; everything aligned to the grid.\n' +
      '• Radius: 0. No shadows, no gradients, no decoration — every element earns its place.\n' +
      '• Motion: minimal 120ms. Precision and typographic confidence over ornament.' +
      TAIL
  },
  {
    id: 'darkluxe',
    label: 'Dark luxe',
    emoji: '🖤',
    prompt:
      'STYLE: Dark luxe / cinematic premium.\n' +
      '• Palette: true-black canvas #050505, surface #0d0d0d, hairline border rgba(212,175,55,.18), text #f2efe6, dim #9b9789, accent gold #d4af37 (or emerald #2fbf71 — pick one).\n' +
      '• Type: elegant serif display ("Playfair Display", "Cormorant", Georgia) 40–72px weight 500; sans body (Inter) 15/1.7 with wide 0.04em tracking on labels (uppercase small-caps).\n' +
      '• Spacing: generous, unhurried 32–96px rhythm; max width ~1040px.\n' +
      '• Radius: 4/8px restrained. Depth: subtle gold glow + fine 1px borders; thin divider rules.\n' +
      '• Motion: slow 300ms ease. It must look expensive and editorial.' +
      TAIL
  },
  {
    id: 'playful',
    label: 'Playful / Friendly',
    emoji: '🎈',
    prompt:
      'STYLE: Playful & friendly.\n' +
      '• Palette: warm cream bg #fff7ed, surfaces #ffffff, pastels coral #ff8a65 / mint #4dd0a7 / sky #5aa9ff / lilac #b39ddb; text #2d2a32.\n' +
      '• Type: rounded friendly sans ("Quicksand", "Nunito", Inter) — headings 700 28–44px, body 16/1.6.\n' +
      '• Spacing: 8px base, airy 24–40px; big soft rounded corners 16/24/full.\n' +
      '• Depth: soft bouncy shadows 0 8px 24px rgba(90,60,120,.12); cheerful accent fills, subtle tilts.\n' +
      '• Motion: 200ms cubic-bezier(.34,1.56,.64,1) bounce on hover. Lively but tasteful, never childish.' +
      TAIL
  }
]
