float bsElectricCrawl(vec2 uv,float time){float n=bsValueNoise(uv*34.0+vec2(time*1.3,-time*.7));return smoothstep(.77,.92,n)*(.5+.5*sin((uv.x+uv.y)*180.0-time*26.0));}
