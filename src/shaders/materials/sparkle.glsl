// Sparse animated sparkle candidate: feed luminance/saturation and screen UV.
float bsSparkle(vec2 uv,float time,float lum,float sat){vec2 cell=floor(uv*vec2(190.0,108.0));float gate=bsHash21(cell);float tw=pow(max(0.0,sin(time*(3.2+gate*2.0)+gate*31.0)),18.0);return tw*smoothstep(.58,.92,max(lum,sat))*step(.82,gate);}
