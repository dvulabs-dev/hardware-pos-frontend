# Illustration style: product and spot illustrations

All drawings live in `src/components/ProductArt.tsx`.

## Style
- Modern, dimensional vector style: soft linear gradients, specular highlights, and subtle ambient drop shadows without heavy flat outlines.
- Drawn on a 100 x 100 grid, centred cleanly inside rounded gradient-tinted cards (`TINTS`).
- Unique per-instance SVG `<defs>` IDs (`useId`) prevent gradient collisions when multiple cards are rendered.
- Minimal recognizable detail: threads on a bolt, teeth on a saw, copper coil highlights.

## Colour
- **Brand**: teal `#2dd4bf` → `#0d9488`, dark teal `#0f766e` → `#134e4a`
- **Metal**: `#e2e8f0` → `#94a3b8` and `#94a3b8` → `#475569`
- **Accents**: amber `#fcd34d` → `#f59e0b`, orange `#fb923c` → `#ea580c`
- **Materials**: wood `#e6b17a` → `#b47b44`, sand `#f5deb3` → `#dfb672`, dark body `#475569` → `#1e293b`

Each product category has a soft pastel gradient background (`TINTS`) with a subtle `ring-slate-900/5` border.

## Use
| Context | Size |
|---|---|
| Product tile on the billing screen | full tile width, 4:3 |
| Table, scanner and bill rows | 44-48 px |
| Empty states | 80-96 px |

- A photo uploaded on a product replaces its illustration.
- Illustrations are decorative (`aria-hidden`); the item name is always written beside them.
