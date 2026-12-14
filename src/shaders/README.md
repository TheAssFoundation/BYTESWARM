# Byte Swarm shader/material source

Runtime rendering stays batching-friendly: the native WebGL2 presenter owns the shared fullscreen material math, while `src/modules/53-effects-material-pass.js` adds deterministic world-space material overlays without creating persistent entities.

`vendor/` is intentionally reserved for the locally vendored `pixi-filters` and `glsl-noise` source trees. They are reference/source inputs, not runtime PixiJS dependencies. GLSLify belongs under `tools/vendor/glslify/` as build tooling.

The game does not require the vendor trees to boot. This keeps offline/runtime behavior first-party and avoids shader-program churn or a PixiJS dependency while retaining the downloaded libraries as shader Lego/reference material.
