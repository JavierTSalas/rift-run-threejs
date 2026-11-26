# Rift Run

Rift Run is an original Three.js squad runner for phones and desktop browsers. Build an army across The Divide, Furnace Pass, and Rift Core. Defeat each guardian to unlock the next mission.

## Play

- Tap **Deploy squad**, then drag left or right over the playfield. On a keyboard, use **←** and **→** or **A** and **D**.
- Steer through reinforcement and multiplier gates. Line up with vaults to shoot them open and recruit the extra robots inside. Red gates cost units.
- Keep collecting upgrades and clearing waves to build a score chain. Overdrive kicks in automatically when the meter fills, increasing firepower and hitting multiple lanes.
- Tap pause or press **Esc** to take a break. Campaign progress, mission records, and sound preferences save in the browser.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
npm test
npm run build
```

The track, robots, gates, and combat effects are procedural Three.js assets. The renderer uses instanced geometry and caps the drawing buffer for mobile. Web Audio synthesizes the soundtrack and combat sounds after the first interaction. The desktop canyon backdrop was generated with ImageGen. The bundled typefaces are Barlow Condensed and Space Mono, with their OFL licenses in `public`.
