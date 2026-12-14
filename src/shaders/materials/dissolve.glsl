// Byte Swarm material helper: deterministic noise-threshold dissolve mask.
// Runtime 0.9.124 uses pooled death flecks for enemy deaths; this helper is reusable
// when per-material sprite routing grows a direct GPU mask channel.
float bsDissolveMask(float noiseValue,float progress,float edgeWidth){
  float body=step(progress,noiseValue);
  float edge=1.0-smoothstep(0.0,max(0.0001,edgeWidth),abs(noiseValue-progress));
  return clamp(body+edge*0.35,0.0,1.0);
}
