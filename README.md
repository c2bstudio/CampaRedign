# Campa website concept

Unofficial pitch concept by C2B Studio. Not affiliated with Campa or Reliance Consumer Products. Keep it private: do not deploy it without password protection.

## Run it

```
npm install
npm run dev       # http://localhost:5190
npm test
npm run build
npm run preview   # production build with the live security headers, http://localhost:5191
```

## Stack

Vite 8, plain JavaScript modules, plain CSS and three.js for the 3D. No React and no backend. Tests use Node's own test runner.

## Where things are

```
index.html            page content
src/
  main.js             starts everything: scroll, drag to spin, loader
  data/               flavours.js (names, copy, every colour: start here), artwork.json (logo outlines)
  scene/              the 3D world
    scene.js          scroll timeline and camera
    can.js            can shape, lid, tab, water beads
    water.js          the water attached to each can, and drops running down it
    props.js          fruit, ice, liquid surface, bubbles, studio lighting
    backdrop.js       background light and the ice wall
    textures.js       can labels, fruit, condensation, leaves (all drawn in code)
  ui/                 flavour picker, demo form
  styles/             index.css pulls in the rest, in order
  lib/                small maths helpers
public/images/        logo, no-WebGL poster, picker cans
tools/                can-pictures.html, draws the picker cans from the 3D model
test/                 colour contrast and motion tests
```

After changing a can's label or colour, run `npm run dev`, open http://localhost:5190/tools/can-pictures.html, click each can to save it and put the files in `public/images/cans`.

The outlines in `artwork.json` are traced from pack photos.

Fonts are Boogaloo, Saira and Montserrat (SIL Open Font License), three.js is MIT. There are no stock images or third-party 3D models.

Campa's own site uses SignPainter and LogikWide, which are commercial fonts. Boogaloo and Saira are the closest free matches. Swap them if a licence is bought.

The Campa name, logo and can designs belong to their owner. They are redrawn here for a private pitch only, and nothing in this repo gives a right to use them publicly.

## Facts used

- Can designs: retail photos on https://www.bigbasket.com/pb/campa/. The back and side panels are simplified, and the legal panel is replaced by a concept notice.
- Colours, fonts and range: https://campabeverages.com/ (without www). Campa Cricket is on that site but only sold in a bottle, so it has a card and no can.
- History: https://en.wikipedia.org/wiki/Campa_Cola
- Sizes and prices: https://www.bigbasket.com/pb/campa/ (seen December 2026, check again before pitching)

## Launch checklist (Tier 1)

| Item | Status |
|---|---|
| Ownership, approver | Open: name who approves the pitch |
| Requirements | Done: one-page concept, five cans, reference reel followed |
| Frontend and UX | Done: phone, tablet, desktop, keyboard, reduced motion, no-WebGL. Open: real iPhone and Android, screen reader |
| Contrast | Done: tested against each flavour's base colours in `test/contrast.test.js` |
| Encryption, headers | Done in `vercel.json`; TLS comes from the host |
| Rate limiting | N/A: no server, and the form sends nothing |
| Performance | Partly: see load time below |
| Privacy | N/A: no cookies, analytics or stored data |
| Password protection | Open: turn on before any deploy |
| Licences | Done: see above. Accepted risk, owner C2B Studio: the Campa name, logo and can designs are used in a private pitch |
| Pre-push gate | Done: tests, dependency audit and code review (minor findings only, fixed) |
| Client handover | N/A until there is a client |

The loader waits only for the first screen; `warmRest` in `scene.js` prepares the other flavours once the page is open. On a busy Intel UHD laptop the first visit takes about 3 seconds and later visits about 1, served locally.
