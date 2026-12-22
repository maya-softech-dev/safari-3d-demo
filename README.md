# Safari 3D Demo

The ready-to-serve website is in `dist/`. From the project folder, run `npm start` with Python 3 installed to preview it at http://127.0.0.1:5182. Use a local server because browsers impose security restrictions on JavaScript modules opened from disk.

HTML, styles, sound, the scroll controller and the day planner live in `dist/`. To change the WebGL scene, edit the root JS modules, then run `npm install` and `npm run build`. Three.js and esbuild are pinned in package.json. Serving the existing bundle requires neither Node nor an internet connection.

## How it works

- field-src.js draws the opening grass and airborne particles. The hero uses layered photography and perspective.
- safari.js controls the orbit, assembly, driving and running shots, using a portable WebGL canvas behind the other page sections.
- truck.js generates the mechanical assemblies, driver and turning wheels. runners.js builds the animal meshes and animates the gallops. terrain.js builds the road, acacias, grassland and camp.
- Scrolling frames the journey. Within the drive and chase, time advances independently so motion continues if the visitor rests. Visitors using reduced motion see a still scene. Without WebGL, the visitor sections remain available over a photographic background.
- Sound is synthesized locally on request. The planner downloads a text file on the visitor’s device. It takes no payment and creates no reservation.

## Editorial research

This is a fictional safari and zoo. Names of locations, operating hours, accessibility options and schedules are examples. Replace these with confirmed details before using the site for a real venue.

[San Diego Zoo Safari Park](https://sdzsafaripark.org/safaris/wildlife-safari) informed the vehicle, duration and safari descriptions. [Chester Zoo](https://www.chesterzoo.org/tickets-membership-experiences/plan-your-visit/animal-talks) informed the times and locations for the keeper talk. The field notes link directly to San Diego Zoo Wildlife Alliance’s [elephant](https://animals.sandiegozoo.org/animals/elephant), [lion](https://animals.sandiegozoo.org/animals/lion) and [zebra](https://animals.sandiegozoo.org/animals/zebra) accounts.

[ART.md](ART.md) lists all generated artwork and its prompts. Font and Three.js licences are included with the bundled assets.
