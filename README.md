# Rift Run

Rift Run is an original Three.js arcade runner for phones and desktop browsers. Reinforce a squad of robots, cross an industrial bridge, and take down the guardian at the far end.

## Play

- Tap **Deploy squad**, then drag left or right over the playfield. On a keyboard, use **←** and **→** or **A** and **D**.
- Steer through mint reinforcement gates and amber multiplier gates. Your squad fires automatically. Line up with a target to concentrate fire.
- Tap pause or press **Esc** to take a break. Sound and personal best are saved in the browser.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
npm test
npm run build
```

The track, robots, gates, and combat effects are procedural Three.js assets. The renderer uses instanced geometry and caps the drawing buffer for mobile. The desktop canyon backdrop was generated with ImageGen. The bundled typefaces are Barlow Condensed and Space Mono, with their OFL licenses in `public`.
