# Bad Character Studio

Procedural, game-ready humanoid character generator. Everything — mesh, rig, clothes,
attachment sockets and animations — is generated from one JSON recipe and exported as GLB.

*Bad Ideas Works — where bad ideas receive suspiciously serious engineering.*

## Run

```bash
npm install
npm run dev        # the studio UI at http://localhost:5173
npm run generate -- --species Orc --outfit Knight --out out/orc.glb   # headless
npm run generate -- --list                                           # catalogue of every id (for AIs)
```

`dev.html` is a developer sandbox (`window.dbg`) for previewing items and animation filmstrips.
In the studio, `window.studio` exposes `getSpec / setSpec / patch / preset / randomize / play / exportGLB`.

## How it fits together

| File | Job |
| --- | --- |
| `src/core/spec.ts` | `CharacterSpec` — the recipe. Sliders, features, outfit, attachments, export options. |
| `src/core/skeleton.ts` | Metrics from sliders + the 29-bone rig (Unity/Godot/VRM humanoid names, identity rest rotations, T-pose). |
| `src/core/loft.ts` | Lofting: superellipse rings skinned to bones. The mesh primitive everything organic is made of. |
| `src/core/body.ts`, `hair.ts` | Body parts, face, ears, horns, tail, hair, beards. |
| `src/core/garments.ts` | Clothes = body rings offset outward, so they fit every body and never poke through. One mesh per garment. |
| `src/core/slots.ts`, `items/` | Attachment sockets (`slot_*` nodes) and the item library built with the `Kit` DSL. |
| `src/core/anim/` | Pose language + IK solver + baker. Clips are authored in body-relative units and solved per character. |
| `src/core/export.ts`, `cli/` | GLB export (browser and Node). |
| `src/ui/` | The studio interface (plain TypeScript, no framework). |

Conventions: metres, Y up, character faces +Z, left is +X. Colours are vertex colours (no textures yet).
