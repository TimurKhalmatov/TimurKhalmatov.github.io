# Local dependencies

Downloaded from the published npm package tarballs without executing installation scripts. Exact versions are recorded in versions.json. The application loads these files from its own origin; visitors do not depend on a CDN.

- GSAP / ScrollTrigger: https://gsap.com/standard-license/ — license terms apply to the runtime library.
- Lenis: MIT, LICENSE included.
- Three.js: MIT, LICENSE included.

Three.js is loaded only for design 6. GSAP is loaded only for designs 4–6. Lenis is enabled only for design 4 on fine-pointer devices without a reduced-motion preference.
