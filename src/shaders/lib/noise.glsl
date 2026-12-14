// Byte Swarm compact deterministic value-noise helpers for WebGL2 material work.
float bsHash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bsValueNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(bsHash21(i),bsHash21(i+vec2(1,0)),f.x),mix(bsHash21(i+vec2(0,1)),bsHash21(i+vec2(1,1)),f.x),f.y);}
