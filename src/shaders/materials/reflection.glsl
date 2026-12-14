// Byte Swarm material helper: cheap hologram/neon floor reflection shaping.
// Runtime 0.9.124 currently uses the equivalent bounded CPU geometry overlay;
// this source is kept reusable for future per-material GPU routing.
float bsReflectionFade(vec2 uv){
  float edge=1.0-smoothstep(0.0,1.0,abs(uv.x*2.0-1.0));
  float depth=1.0-smoothstep(0.0,1.0,uv.y);
  return edge*depth*depth;
}
