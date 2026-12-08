(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,51946,a=>{"use strict";var b=a.i(43476),c=a.i(71645),d=a.i(56420);let e={name:"download",size:24,node:[["path",{d:"M12 15V3",key:"m9g1x1"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["path",{d:"m7 10 5 5 5-5",key:"brsn70"}]]};e.node;let f=(0,d.f)(e),g={name:"upload",size:24,node:[["path",{d:"M12 3v12",key:"1x0j5s"}],["path",{d:"m17 8-5-5-5 5",key:"7q97r8"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}]]};g.node;let h=(0,d.f)(g),i=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,j=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
`,k=`${j}
uniform sampler2D uTexture;
void main() { o = texture(uTexture, vUv); }`,l=`${j}
uniform sampler2D uTexture;
uniform vec2 uDelta;
void main() {
  vec4 c = texture(uTexture, vUv) * 0.1633;
  vec2 d = uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.1531; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.12245; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.0918; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.051;
  o = c;
}`,m=`${j}
uniform sampler2D uLow, uPrev;
uniform vec2 uTexel;
uniform vec4 uFrom, uTo; // xy: pixels, z: radius, w: weight
uniform float uPush;
uniform vec3 uFade; // velocity, weight 1, weight 2
uniform vec2 uVel;
vec2 segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}
void main() {
  vec2 s = segment(gl_FragCoord.xy, uFrom.xy, uTo.xy);
  vec2 rw = mix(uFrom.zw, uTo.zw, s.y);
  float d = (1.0 - smoothstep(-0.01, max(rw.x, 1e-4), s.x)) * step(1e-4, rw.x);
  vec2 push = (0.5 - texture(uLow, vUv).xy) * uPush;
  vec4 data = texture(uPrev, vUv + push * uTexel);
  data.xy -= 0.5;
  vec4 delta = (uFade.xxyz - 1.0) * data;
  delta += vec4(uVel * d, rw.yy * d);
  delta.zw = sign(delta.zw) * max(vec2(0.004), abs(delta.zw));
  data += delta;
  data.xy += 0.5;
  o = clamp(data, 0.0, 1.0);
}`,n=`${j}
uniform sampler2D uPaint, uMask, uLow;
uniform vec2 uPaintTexel, uMaskTexel;
uniform float uDisp, uSeed, uTime, spill, still;
uniform vec3 outline, c0, c1, c2, c3;
// A chrome ramp: black, into the deep colour, up to the light one, and a white highlight at the top.
vec3 ramp(vec3 deep, vec3 light, float x) {
  vec3 c = mix(vec3(0.0), deep, smoothstep(0.08, 0.42, x));
  c = mix(c, light, smoothstep(0.42, 0.78, x));
  return mix(c, vec3(1.0), smoothstep(0.93, 1.0, x));
}
// Under reduced motion there's no paint, only the resting sweep, held still.
vec4 paint(vec2 uv) {
  if (still > 0.5) return vec4(0.5, 0.5, 0.0, 0.0);
  return texture(uPaint, uv);
}
float weightAt(vec2 p) { vec4 d = paint(p); return (d.z + d.w) * 0.5; }
// What sits behind the glass: a dark chrome, like a lit scene seen through liquid. Curved streaks of light, each one
// either cool (c0 to c1) or warm (c2 to c3) and changing only in the dark between them, so it never runs through a
// rainbow. The streaks drift slowly.
vec3 scene(vec2 p) {
  vec2 q = p * vec2(4.2, 2.6);
  q += 0.5 * sin(q.yx * 1.1 + vec2(uTime * 0.16, -uTime * 0.12));
  q += 0.22 * sin(q.yx * 2.7 - uTime * 0.1);
  // Streaks alternate warm and cool, so colours only change in the dark between them and any stroke crosses both.
  float phase = q.x * 2.6 + 1.7 * sin(q.y * 1.3 + q.x * 0.4);
  float v = 0.5 + 0.5 * sin(phase);
  float k = floor((phase - 1.5708) / 6.2832 + 0.5);
  float warm = mod(k, 2.0);
  float light = pow(v, 2.4);
  return mix(ramp(c0, c1, light), ramp(c2, c3, light), warm);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// How much of a letter edge there is at a point: where the filled letters change from in to out.
float edgeAt(vec2 p) {
  vec2 t = uMaskTexel * 1.5;
  float ex = texture(uMask, p + vec2(t.x, 0.0)).r - texture(uMask, p - vec2(t.x, 0.0)).r;
  float ey = texture(uMask, p + vec2(0.0, t.y)).r - texture(uMask, p - vec2(0.0, t.y)).r;
  return smoothstep(0.15, 0.8, length(vec2(ex, ey)));
}
void main() {
  float inside = texture(uMask, vUv).r;
  float ex = texture(uMask, vUv + vec2(uMaskTexel.x, 0.0)).r - texture(uMask, vUv - vec2(uMaskTexel.x, 0.0)).r;
  float ey = texture(uMask, vUv + vec2(0.0, uMaskTexel.y)).r - texture(uMask, vUv - vec2(0.0, uMaskTexel.y)).r;
  float edge = smoothstep(0.2, 0.8, length(vec2(ex, ey)));
  vec4 data = paint(vUv);
  float weight = (data.z + data.w) * 0.5;
  vec3 rgb = vec3(0.0);
  vec3 rim = vec3(0.0);
  float a = 0.0;
  float cover = smoothstep(0.004, 0.12, weight);
  if (weight > 0.004) {
    vec2 vel = (0.5 - data.xy - 0.001) * 2.0 * weight;
    float bn = hash(gl_FragCoord.xy + uSeed);
    // The glass body: a normal from the trail's thickness.
    vec2 e = uPaintTexel * 2.5;
    vec2 g = vec2(weightAt(vUv + vec2(e.x, 0.0)) - weightAt(vUv - vec2(e.x, 0.0)), weightAt(vUv + vec2(0.0, e.y)) - weightAt(vUv - vec2(0.0, e.y)));
    vec3 n = normalize(vec3(-g * 10.0, 1.0));
    float body = smoothstep(0.0, 0.5, weight);
    vec2 refr = n.xy * 0.09 * body;
    // Where the glass looks into the colour depends mostly on the trail itself and only a little on where it is on
    // screen: its slope, the way it's flowing, how thick it is, and how old each part of it is (the two weights fade
    // at different rates, so their difference grows from the head of a stroke to its tail). So the colours aren't
    // pinned in place: every stroke, anywhere and in any direction, runs through warm and cool along its length.
    // These are read from the paint's blurred copy, not the sharp one, so near the cursor (where the sharp paint
    // changes within a few pixels) the colour turns in soft bands instead of a knot of contour lines.
    vec4 soft = still > 0.5 ? vec4(0.5, 0.5, 0.0, 0.0) : texture(uLow, vUv);
    float softWeight = (soft.z + soft.w) * 0.5;
    float age = clamp(soft.z - soft.w, 0.0, 1.0);
    vec2 look = vUv * 0.3 + n.xy * 0.6 * body + (0.5 - soft.xy) * 2.2 + vec2(0.9, -0.5) * softWeight + vec2(age * 1.8, age * 0.45);
    // Nine taps along the motion, jittered so they never band, long enough that the colour smears in the direction
    // you moved; the channels split apart by the aberration.
    vec2 velocity = vel * 6.0 * uPaintTexel;
    vec2 p = look + bn * velocity;
    // The split grows with the trail's thickness, so a thin, slow trail never tears into separate red, green and blue.
    vec2 disp = (refr * uDisp * 4.0 + velocity * uDisp * 2.0 + n.xy * uDisp * 0.04) * mix(0.2, 1.0, body);
    vec3 col = vec3(0.0);
    for (int i = 0; i < 9; i++) {
      vec2 q = p + velocity * 2.0 * float(i);
      col.r += scene(q + disp).r;
      col.g += scene(q).g;
      col.b += scene(q - disp).b;
    }
    col /= 9.0;
    // Dark where you look straight through the glass, brighter towards its edges.
    float fres = pow(1.0 - n.z, 1.2);
    col *= 0.42 + fres * 2.2;
    // The glass itself: a dark gunmetal body wherever the trail is thick, so the letter reads as solid glass even
    // between the streaks of light.
    col += vec3(0.13, 0.15, 0.18) * body * (0.7 + fres) * (1.0 - min(1.0, max(col.r, max(col.g, col.b))));
    // A thin colour fringe where the trail is thin and fast, kept faint so it never turns into a rainbow.
    col += sin(vec3(vel.x + vel.y) * 40.0 + vec3(0.0, 2.0, 4.0) * 0.5 + bn * 0.6) * (1.0 - smoothstep(-0.9, 0.4, weight)) * max(abs(vel.x), abs(vel.y)) * 0.6;
    float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.6, 0.9))), 0.0), 28.0);
    col += vec3(1.0, 0.98, 0.95) * spec * 1.0 * body;
    col = max(col, 0.0);
    // The bevel: the letter outlines seen through the same lens, each channel bent a different amount, so the edges
    // under the glass catch a bright rim with red and blue fringes.
    // Kept to a few pixels, so the rim stays on the real edge, and fading with the trail.
    vec2 rq = vUv - n.xy * uMaskTexel * 3.0;
    vec2 rd = (n.xy * 2.0 + normalize(vel + 1e-5) * 1.5) * uMaskTexel * (0.5 + uDisp * 10.0) * mix(0.3, 1.0, body);
    vec3 rgbRim = vec3(edgeAt(rq + rd), edgeAt(rq), edgeAt(rq - rd));
    rim = mix(vec3(dot(rgbRim, vec3(0.333))), rgbRim, 0.6) * smoothstep(0.03, 0.3, weight) * (0.5 + fres);
    // Inside the letters the glass shows in full; outside it's a dark, tinted smoke (the same light, mostly drained of
    // colour) that thins out towards its edges.
    float show = mix(spill * smoothstep(0.02, 0.45, weight), 1.0, inside);
    col = mix(mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.45) * 0.7, col, inside);
    rgb = col * cover * show;
    // A little darkening under the glass, so it has a body even where it catches no light.
    a = clamp(max(max(rgb.r, rgb.g), rgb.b) + cover * 0.3 * show, 0.0, 1.0);
  }
  // At rest a band of light travels right to left across the words, measured from the original: half the width
  // wide, a quarter of the width a second, a new band every six seconds. Inside it the outline is lit, with a warm
  // tint on its soft edges; outside it the outline all but disappears.
  float w = fract((vUv.x + uTime * 0.25) / 1.5);
  float sweep = smoothstep(0.0, 0.14, w) * (1.0 - smoothstep(0.44, 0.6, w));
  vec3 tint = mix(vec3(1.0, 0.8, 0.74), vec3(1.0), sweep);
  float lineK = mix(0.1, 1.0, sweep);
  vec3 line = outline * tint * lineK;
  rgb += line * edge * (1.0 - cover);
  // Under the glass the outline becomes a lit bevel.
  rgb += rim * 0.85;
  float fill = (1.0 - sweep) * 0.004 * inside * (1.0 - cover);
  rgb += vec3(fill);
  a = max(a, max(max(line.r, line.g), line.b) * edge);
  a = max(a, fill);
  a = max(a, max(rim.r, max(rim.g, rim.b)) * 0.85);
  o = vec4(rgb, a);
}`,o=a=>{let b=parseInt(a.replace("#",""),16);return[(b>>16&255)/255,(b>>8&255)/255,(255&b)/255]};function p({lines:a,colors:d=["#0a45ff","#22d3ee","#e8321f","#ff8a1f"],spill:e=.16,linger:f=1,swirl:g=1,aberration:h=50,mark:j,outline:q="rgba(255,255,255,0.2)",className:r=""}){let s=(0,c.useRef)(null),t=(0,c.useRef)(null),u=(0,c.useRef)({colors:d,spill:e,linger:f,swirl:g,aberration:h,outline:q});(0,c.useEffect)(()=>{u.current={colors:d,spill:e,linger:f,swirl:g,aberration:h,outline:q}});let v=a.join("\n"),w=j?JSON.stringify(j):"";return(0,c.useEffect)(()=>{let a=s.current,b=t.current,c=matchMedia("(prefers-reduced-motion: reduce)").matches,d=b.getContext("webgl2",{premultipliedAlpha:!0,alpha:!0,antialias:!1});if(!d)return;let e=d.getExtension("EXT_color_buffer_float"),f=c||!e,g=v.split("\n"),h=w?JSON.parse(w):null,j=(a,b)=>{let c=d.createShader(a);return d.shaderSource(c,b),d.compileShader(c),d.getShaderParameter(c,d.COMPILE_STATUS)||console.warn("FluidType shader:",d.getShaderInfoLog(c)),c},p=j(d.VERTEX_SHADER,i),q=[p],r=a=>{let b=j(d.FRAGMENT_SHADER,a);q.push(b);let c=d.createProgram();d.attachShader(c,p),d.attachShader(c,b),d.bindAttribLocation(c,0,"aPos"),d.linkProgram(c);let e={},f=d.getProgramParameter(c,d.ACTIVE_UNIFORMS);for(let a=0;a<f;a++){let b=d.getActiveUniform(c,a).name;e[b]=d.getUniformLocation(c,b)}return{p:c,u:e}},x={copy:r(k),blur:r(l),paint:r(m),display:r(n)},y=d.createVertexArray();d.bindVertexArray(y);let z=d.createBuffer();d.bindBuffer(d.ARRAY_BUFFER,z),d.bufferData(d.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),d.STATIC_DRAW),d.enableVertexAttribArray(0),d.vertexAttribPointer(0,2,d.FLOAT,!1,0,0);let A=[],B=(a,b)=>{let c=d.createTexture();d.bindTexture(d.TEXTURE_2D,c),d.texParameteri(d.TEXTURE_2D,d.TEXTURE_MIN_FILTER,d.LINEAR),d.texParameteri(d.TEXTURE_2D,d.TEXTURE_MAG_FILTER,d.LINEAR),d.texParameteri(d.TEXTURE_2D,d.TEXTURE_WRAP_S,d.CLAMP_TO_EDGE),d.texParameteri(d.TEXTURE_2D,d.TEXTURE_WRAP_T,d.CLAMP_TO_EDGE),d.texImage2D(d.TEXTURE_2D,0,d.RGBA16F,a,b,0,d.RGBA,d.HALF_FLOAT,null);let e=d.createFramebuffer();d.bindFramebuffer(d.FRAMEBUFFER,e),d.framebufferTexture2D(d.FRAMEBUFFER,d.COLOR_ATTACHMENT0,d.TEXTURE_2D,c,0),d.viewport(0,0,a,b),d.clearColor(.5,.5,0,0),d.clear(d.COLOR_BUFFER_BIT);let f={tex:c,fbo:e,w:a,h:b};return A.push(f),f},C=()=>{A.forEach(a=>{d.deleteTexture(a.tex),d.deleteFramebuffer(a.fbo)}),A.length=0},D=0,E=0,F=1,G=null,H=null,I=null,J=null,K=d.createTexture(),L=a=>{a?(d.viewport(0,0,a.w,a.h),d.bindFramebuffer(d.FRAMEBUFFER,a.fbo)):(d.viewport(0,0,b.width,b.height),d.bindFramebuffer(d.FRAMEBUFFER,null)),d.drawArrays(d.TRIANGLES,0,3)},M=(a,b)=>(d.activeTexture(d.TEXTURE0+a),d.bindTexture(d.TEXTURE_2D,b.tex),a),N=()=>{let c=document.createElement("canvas");c.width=b.width,c.height=b.height;let e=c.getContext("2d"),f=getComputedStyle(a),i=f.fontFamily,j=f.fontWeight,k=parseFloat(f.letterSpacing)/parseFloat(f.fontSize)||0,l=a=>{e.font=`${j} ${a}px ${i}`,"letterSpacing"in e&&(e.letterSpacing=`${k*a}px`)},m=(a,b)=>{l(a);let c=e.measureText("H").actualBoundingBoxAscent;return e.measureText(g[b]).width+(h&&0===b?1.08*c+.2*a:0)},n=Math.max(...g.map((a,b)=>m(100,b))),o=Math.min(.92*c.width*100/Math.max(1,n),.86*c.height/(.86*g.length));l(o);let p=e.measureText("H").actualBoundingBoxAscent,q=.86*o,r=c.height/2-q*(g.length-1)/2;e.textAlign="left",e.textBaseline="alphabetic",e.fillStyle="rgb(255,0,0)",e.strokeStyle="rgb(255,0,0)",g.forEach((a,b)=>{let d=r+b*q,f=c.width/2-m(o,b)/2;if(l(o),h&&0===b){let a=1.08*p;e.save(),e.translate(f+a/2,d),e.scale(a/100,a/100),h.paths.forEach(a=>e.fill(new Path2D(a))),h.cut&&(e.globalCompositeOperation="destination-out",e.lineWidth=h.cutWidth??2.6,e.stroke(new Path2D(h.cut)),e.globalCompositeOperation="source-over",e.fill(new Path2D(h.cut))),e.restore(),f+=a+.2*o}e.fillText(a,f,d+p/2)}),d.bindTexture(d.TEXTURE_2D,K),d.pixelStorei(d.UNPACK_FLIP_Y_WEBGL,!0),d.texImage2D(d.TEXTURE_2D,0,d.RGBA,d.RGBA,d.UNSIGNED_BYTE,c),d.pixelStorei(d.UNPACK_FLIP_Y_WEBGL,!1),d.texParameteri(d.TEXTURE_2D,d.TEXTURE_MIN_FILTER,d.LINEAR),d.texParameteri(d.TEXTURE_2D,d.TEXTURE_MAG_FILTER,d.LINEAR),d.texParameteri(d.TEXTURE_2D,d.TEXTURE_WRAP_S,d.CLAMP_TO_EDGE),d.texParameteri(d.TEXTURE_2D,d.TEXTURE_WRAP_T,d.CLAMP_TO_EDGE)},O={x:0,y:0},P={x:0,y:0},Q=!1,R=!0,S=0,T=[0,0,0,0],U=[0,0,0,0],V=[0,0],W=()=>{if(D=a.clientWidth,E=a.clientHeight,F=Math.min(1.5,window.devicePixelRatio||1),b.width=Math.max(1,Math.round(D*F)),b.height=Math.max(1,Math.round(E*F)),!f){C();let a=Math.max(16,Math.round(D/4)),b=Math.max(16,Math.round(E/4)),c=Math.max(8,Math.round(D/8)),d=Math.max(8,Math.round(E/8));G=B(a,b),H=B(a,b),I=B(c,d),J=B(c,d),V[0]=V[1]=0,R=!0}document.fonts.ready.then(()=>{ac||(N(),ah(!0))}),N()},X=document.createElement("canvas").getContext("2d"),Y=new Map,Z=0,$=performance.now(),_=!1,aa=!1,ab=0,ac=!1,ad=-1,ae=!1,af=performance.now(),ag=a=>{let c=Math.min(.05,Math.max(1/240,(a-$)/1e3));if($=a,!f){if(ad>=0&&!ae){let b=(a-ad)/2600;b<=1?(O.x=D*(.14+.72*b),O.y=E*(.5+.12*Math.sin(b*Math.PI*2.5)),Q||(P.x=O.x,P.y=O.y,Q=!0,R=!0),ab=a+3e3):(ad=-2,Q=!1)}a<ab&&(a=>{if(!G||!H||!I||!J)return;let{linger:b,swirl:c}=u.current,e=60*a,f=Math.hypot(O.x-P.x,O.y-P.y);S=f>.5?0:S+a;let g=70*Math.min(f/90,1);Q||(g=0),g=g/Math.max(1,E)*G.h;let h=Math.min(Math.max((S-.25)*2,0),1),i=1/Math.max(.2,b);T[0]=U[0],T[1]=U[1],T[2]=U[2],T[3]=U[3],U[0]=O.x/Math.max(1,D)*G.w,U[1]=(1-O.y/Math.max(1,E))*G.h,U[2]=g,U[3]=1,R&&Q&&(T[0]=U[0],T[1]=U[1],T[2]=U[2],T[3]=U[3],R=!1);let j=Math.pow(.8,e);V[0]=V[0]*j+(U[0]-T[0])*a*.8,V[1]=V[1]*j+(U[1]-T[1])*a*.8,P.x=O.x,P.y=O.y,[G,H]=[H,G],d.useProgram(x.paint.p);let k=x.paint.u;d.uniform1i(k.uPrev,M(0,H)),d.uniform1i(k.uLow,M(1,I)),d.uniform2f(k.uTexel,1/G.w,1/G.h),d.uniform4f(k.uFrom,T[0],T[1],T[2],T[3]),d.uniform4f(k.uTo,U[0],U[1],U[2],U[3]),d.uniform1f(k.uPush,22*c),d.uniform3f(k.uFade,Math.pow(.96-.06*h,e),Math.pow(.92-.1*h,e*i),Math.pow(.75-.1*h,e*i)),d.uniform2f(k.uVel,V[0],V[1]),L(G),d.useProgram(x.copy.p),d.uniform1i(x.copy.u.uTexture,M(0,G)),L(I),d.useProgram(x.blur.p);for(let a=0;a<2;a++)d.uniform1i(x.blur.u.uTexture,M(0,I)),d.uniform2f(x.blur.u.uDelta,1/I.w,0),L(J),d.uniform1i(x.blur.u.uTexture,M(0,J)),d.uniform2f(x.blur.u.uDelta,0,1/I.h),L(I)})(c)}(()=>{let{spill:a,outline:c,colors:e,aberration:g}=u.current;d.enable(d.BLEND),d.blendFunc(d.ONE,d.ONE_MINUS_SRC_ALPHA),d.bindFramebuffer(d.FRAMEBUFFER,null),d.viewport(0,0,b.width,b.height),d.clearColor(0,0,0,0),d.clear(d.COLOR_BUFFER_BIT);let h=x.display.u;d.useProgram(x.display.p),G?(d.uniform1i(h.uPaint,M(0,G)),d.uniform2f(h.uPaintTexel,1/G.w,1/G.h),I&&d.uniform1i(h.uLow,M(3,I))):d.uniform2f(h.uPaintTexel,4/Math.max(1,D),4/Math.max(1,E)),d.activeTexture(d.TEXTURE1),d.bindTexture(d.TEXTURE_2D,K),d.uniform1i(h.uMask,1),d.uniform2f(h.uMaskTexel,1/b.width,1/b.height),d.uniform1f(h.spill,a),d.uniform1f(h.uDisp,g/100*.2),d.uniform1f(h.uSeed,f?0:100*Math.random()),d.uniform1f(h.still,+!!f),d.uniform1f(h.uTime,f?2:(performance.now()-af)/1e3);let i=(a=>{if(Y.has(a))return Y.get(a);X.clearRect(0,0,1,1),X.fillStyle=a,X.fillRect(0,0,1,1);let b=X.getImageData(0,0,1,1).data,c=[b[0]/255,b[1]/255,b[2]/255,b[3]/255];return Y.set(a,c),c})(c);d.uniform3f(h.outline,i[0]*i[3],i[1]*i[3],i[2]*i[3]);let j=e.map(o);d.uniform3fv(h.c0,j[0]),d.uniform3fv(h.c1,j[1%j.length]),d.uniform3fv(h.c2,j[2%j.length]),d.uniform3fv(h.c3,j[3%j.length]),d.drawArrays(d.TRIANGLES,0,3),d.disable(d.BLEND)})(),aa&&!f?Z=requestAnimationFrame(ag):_=!1},ah=(a=!1)=>{_||(aa||a)&&(_=!0,$=performance.now(),Z=requestAnimationFrame(ag))},ai=new IntersectionObserver(([a])=>{(aa=a.isIntersecting)&&-1===ad&&!f&&(ad=performance.now()),ah()},{threshold:.25});ai.observe(a);let aj=b=>{let c=a.getBoundingClientRect();O.x=b.clientX-c.left,O.y=b.clientY-c.top,Q&&ae||(P.x=O.x,P.y=O.y,Q=!0,R=!0),ae=!0,ab=performance.now()+3e3,ah()},ak=()=>{ae=!1,Q=!1};a.addEventListener("pointermove",aj),a.addEventListener("pointerleave",ak);let al=0,am=new ResizeObserver(()=>{clearTimeout(al),al=window.setTimeout(()=>{W(),ah(!0)},100)});return am.observe(a),W(),()=>{ac=!0,cancelAnimationFrame(Z),clearTimeout(al),ai.disconnect(),am.disconnect(),a.removeEventListener("pointermove",aj),a.removeEventListener("pointerleave",ak),C(),d.deleteTexture(K),d.deleteBuffer(z),d.deleteVertexArray(y),Object.values(x).forEach(a=>d.deleteProgram(a.p)),q.forEach(a=>d.deleteShader(a))}},[v,w]),(0,b.jsxs)("div",{ref:s,className:`relative h-full w-full touch-pan-y ${r}`,children:[(0,b.jsx)("canvas",{ref:t,"aria-hidden":"true",className:"absolute inset-0 h-full w-full"}),(0,b.jsx)("h2",{className:"sr-only",children:a.join(" ")})]})}var q=a.i(70065),r=a.i(67881),s=a.i(87336);let t={name:"external-link",size:24,node:[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"M10 14 21 3",key:"gplh6r"}],["path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",key:"a6xqqp"}]]};t.node;let u=(0,d.f)(t),v={name:"file-text",size:24,node:[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",key:"1oefj6"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5",key:"wfsgrz"}],["path",{d:"M10 9H8",key:"b1mrlr"}],["path",{d:"M16 13H8",key:"t4e002"}],["path",{d:"M16 17H8",key:"z1uh3a"}]]};v.node;let w=(0,d.f)(v),x={name:"folder-plus",size:24,node:[["path",{d:"M12 10v6",key:"1bos4e"}],["path",{d:"M9 13h6",key:"1uhe8q"}],["path",{d:"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",key:"1kt360"}]]};x.node;let y=(0,d.f)(x);var z=a.i(15281);let A={name:"share-2",size:24,node:[["circle",{cx:"18",cy:"5",r:"3",key:"gq8acd"}],["circle",{cx:"6",cy:"12",r:"3",key:"w7nqdw"}],["circle",{cx:"18",cy:"19",r:"3",key:"1xt0gg"}],["line",{x1:"8.59",x2:"15.42",y1:"13.51",y2:"17.49",key:"47mynk"}],["line",{x1:"15.41",x2:"8.59",y1:"6.51",y2:"10.49",key:"1n3mei"}]]};A.node;let B=(0,d.f)(A);var C=a.i(59659);let D={aurora:{style:"streak",colors:["#f4efe9","#e9c2b8","#c2433f","#2a1e2a","#22395e","#6f97c2","#e5edf4"],scale:.7,warp:1.4,angle:-.62,gloss:.18,veins:0},ember:{style:"marble",colors:["#07090c","#16252c","#3d5f68","#1a1416","#a3201a","#ef4a2b","#ff8a5c"],scale:.62,warp:3.2,angle:-.5,gloss:.55,veins:.6},dusk:{style:"marble",colors:["#120c18","#3e2850","#8f6c9c","#2b1a24","#b3502f","#eab08a","#fbe7d2"],scale:.75,warp:3.6,angle:.8,gloss:.5,veins:.5},glacier:{style:"streak",colors:["#f7f8fa","#d9e2ea","#9fb4c7","#e8edf2","#bccbd8","#ffffff"],scale:.7,warp:1.6,angle:.35,gloss:.25,veins:0},verdant:{style:"marble",colors:["#070b08","#173024","#4f7a5a","#141812","#a7843a","#e9cf87","#fbf3d6"],scale:.7,warp:3.4,angle:2.1,gloss:.5,veins:.5}};function E(a){let b=a>>>0;return()=>{let a=b=b+0x6d2b79f5>>>0;return a=Math.imul(a^a>>>15,1|a),(((a^=a+Math.imul(a^a>>>7,61|a))^a>>>14)>>>0)/0x100000000}}function F(a){let b=0x811c9dc5;for(let c=0;c<a.length;c++)b=Math.imul(b^a.charCodeAt(c),0x1000193);return b>>>0}let G=new Map,H=[],I=!1;function J({art:a,seed:d,w:e,h:f,density:g,priority:h,className:i}){let j=c.useRef(null),[k,l]=c.useState(!1),m=JSON.stringify("string"==typeof a?D[a]:a),n=Math.round(e*g),o=Math.round(f*g);return c.useEffect(()=>{var a;let b,c,e=!0;return l(!1),(a=JSON.parse(m),b=JSON.stringify([a,d,n,o]),!(c=G.get(b))&&(c=new Promise(b=>{let c,e,f,g,i,j,k,l,m,p,q,r,s,t,u,v,w,x,y,z,A,B,C,D,F,G,J=H.length;for(;J>1&&H[J-1].priority>h;)J--;H.splice(J,0,{job:(c=Math.max(1,Math.round(n)),e=Math.max(1,Math.round(o)),g=(f=a.colors.length>=2?a.colors:["#111111","#eeeeee"]).map((a,b)=>{let c,d;return{t:b/(f.length-1),c:(3===(c=a.trim().replace(/^#/,"")).length&&(c=c[0]+c[0]+c[1]+c[1]+c[2]+c[2]),[(d=/^[0-9a-f]{6}$/i.test(c)?parseInt(c,16):8421504)>>16&255,d>>8&255,255&d])}}),i=a.scale??.7,j=a.warp??3,k=a.gloss??.4,l=a.veins??0,m="streak"===a.style,p=function(a){let b=E(a),c=new Uint8Array(512),d=new Float32Array(512),e=[];for(let a=0;a<256;a++)e.push(a);for(let a=255;a>0;a--){let c=Math.floor(b()*(a+1)),d=e[a];e[a]=e[c],e[c]=d}for(let a=0;a<512;a++)c[a]=e[255&a];for(let a=0;a<256;a++){let c=b()*Math.PI*2;d[2*a]=Math.cos(c),d[2*a+1]=Math.sin(c)}let f=(a,b)=>{let e=Math.floor(a),f=Math.floor(b),g=a-e,h=b-f,i=255&e,j=255&f,k=2*c[i+c[j]],l=2*c[i+1+c[j]],m=2*c[i+c[j+1]],n=2*c[i+1+c[j+1]],o=d[k]*g+d[k+1]*h,p=d[l]*(g-1)+d[l+1]*h,q=d[m]*g+d[m+1]*(h-1),r=d[n]*(g-1)+d[n+1]*(h-1),s=g*g*g*(g*(6*g-15)+10);return o+s*(p-o)+h*h*h*(h*(6*h-15)+10)*(q-o+s*(r-q-p+o))};return(a,b,c)=>{let d=0,e=.5;for(let g=0;g<c;g++){d+=e*f(a,b);let c=1.6*a+1.2*b+7.1;b=-1.2*a+1.6*b+3.3,a=c,e*=.5}return d}}(977*d+13),r=50*(q=E(d+1))(),s=50*q(),u=Math.cos(t=(a.angle??0)+(q()-.5)*.5),v=Math.sin(t),w=Math.min(c,e),z=new Float32Array((x=Math.ceil(c/2)+3)*(y=Math.ceil(e/2)+3)),A=new Float32Array(x*y),B=new Float32Array(c*e),C=new Float32Array(c*e),D=new Uint8ClampedArray(c*e*4),F=0,G=a=>{for(let b=0;b<x;b++){let d=((b-1)*2-c/2)/w,f=((a-1)*2-e/2)/w,g=(d*u-f*v)*i,h=(d*v+f*u)*i;m&&(g*=.14,h*=2.2);let k=p(g+=r,h+=s,3),l=p(g+5.2,h+1.3,3),n=p(g+j*k+1.7,h+j*l+9.2,3),o=p(g+j*k+8.3,h+j*l+2.8,3);z[a*x+b]=p(g+j*n,h+j*o,4),A[a*x+b]=Math.sqrt(k*k+l*l)}},{width:c,height:e,pixels:D,step:a=>{if(F>=y)return!0;let b=Math.min(y,F+Math.max(1,a));for(;F<b;)G(F++);return!(F<y)&&((()=>{let a=(a,b,c,d)=>(-a+9*b+9*c-d)/16,b=new Float32Array(c*y);for(let d=0;d<y;d++){let e=d*x;for(let f=0;f<c;f++){let g=(f>>1)+1;b[d*c+f]=1&f?a(z[e+g-1],z[e+g],z[e+g+1],z[e+g+2]):z[e+g]}}for(let d=0;d<e;d++){let e=(d>>1)+1;for(let f=0;f<c;f++){B[d*c+f]=1&d?a(b[(e-1)*c+f],b[e*c+f],b[(e+1)*c+f],b[(e+2)*c+f]):b[e*c+f];let g=(f>>1)+1,h=A[e*x+g],i=1&f?(h+A[e*x+g+1])/2:h,j=1&d?1&f?(A[(e+1)*x+g]+A[(e+1)*x+g+1])/2:A[(e+1)*x+g]:i;C[d*c+f]=(i+j)/2}}})(),(()=>{let a=[],b=Math.max(1,Math.floor(B.length/4096));for(let c=0;c<B.length;c+=b)a.push(B[c]);a.sort((a,b)=>a-b);let d=a[Math.floor(.02*a.length)],f=1/(a[Math.floor(.98*a.length)]-d||1),h=f*w*.012;for(let a=0;a<e;a++)for(let b=0;b<c;b++){let i=a*c+b,j=(B[i]-d)*f;j=j<0?0:j>1?1:j;let m=1;for(;m<g.length-1&&g[m].t<j;)m++;let n=g[m-1],o=g[m],p=(j-n.t)/(o.t-n.t||1);p=(p=p<0?0:p>1?1:p)*p*(3-2*p);let q=(B[b<c-1?i+1:i]-B[b>0?i-1:i])*h,r=(B[a<e-1?i+c:i]-B[a>0?i-c:i])*h,s=(-(-.55*q)- -.65*r+.52)/Math.sqrt(q*q+r*r+1),t=Math.pow(s>0?s:0,24)*k*255,u=(.82+.28*s)*(1+.035*Math.sin(150*j+24*C[i]))*(1-l*Math.max(0,1-14*Math.abs(C[i]-.42))*.6);D[4*i]=(n.c[0]+(o.c[0]-n.c[0])*p)*u+t,D[4*i+1]=(n.c[1]+(o.c[1]-n.c[1])*p)*u+t,D[4*i+2]=(n.c[2]+(o.c[2]-n.c[2])*p)*u+t,D[4*i+3]=255}})(),!0)}}),priority:h,done:b}),function(){if(I)return;I=!0;let a=()=>{let b=performance.now()+7;for(;H.length&&performance.now()<b;){let a=H[0];if(a.job.step(4)){H.shift();let b=document.createElement("canvas");b.width=a.job.width,b.height=a.job.height,b.getContext("2d")?.putImageData(new ImageData(a.job.pixels,b.width,b.height),0,0),a.done(b)}}H.length?requestAnimationFrame(a):I=!1};requestAnimationFrame(a)}()}),G.set(b,c)),c).then(a=>{let b=j.current;e&&b&&(b.width=a.width,b.height=a.height,b.getContext("2d")?.drawImage(a,0,0),l(!0))}),()=>{e=!1}},[m,d,n,o,h]),(0,b.jsx)("canvas",{ref:j,"aria-hidden":"true",className:i,"data-ready":k||void 0,style:{width:e,height:f,maxWidth:"none"}})}let K="M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z",L="M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 176A22 22 0 0 1 318 198L22 198A22 22 0 0 1 0 176Z",M=[{name:"Cover — final",meta:"PNG · 4.8 MB",art:"ember"},{name:"Moodboard",meta:"24 images",art:"dusk"},{name:"Brief.pdf",meta:"PDF · 1.2 MB"}];function N({label:a="My Files",meta:d,tone:e="light",art:f="aurora",seed:g=3,image:h,files:i=M,action:j="add",onAdd:k,onFilesChange:l,menu:m=[],labelPlacement:n="bottom-left",open:o,defaultOpen:p=!1,onOpenChange:q,onFileSelect:r,width:s=340,appear:t=!0,appearDelay:u=0,className:v,style:w}){let x=c.useId().replace(/:/g,""),y=c.useRef(null),z=c.useRef(null),A=c.useRef(null),B=c.useRef(null),C=c.useRef(null),[D,G]=c.useState(i),H=c.useRef(i.map((a,b)=>b)),I=c.useRef(i.length),[P,Q]=c.useState(null),[R,S]=c.useState(0),[T,U]=c.useState(p),V=o??T,W=c.useCallback(a=>{void 0===o&&U(a),q?.(a)},[o,q]),[X,Y]=c.useState(!1),[Z,$]=c.useState(!t),_=s/340,aa=Math.min(1.5,Math.max(1,window.devicePixelRatio||1))*_;c.useEffect(()=>{if(!t)return;let a=y.current;if(!a||"u"<typeof IntersectionObserver)return void $(!0);let b=0,c=new IntersectionObserver(a=>{a.some(a=>a.isIntersecting)&&(c.disconnect(),b=window.setTimeout(()=>$(!0),u))},{threshold:.25});return c.observe(a),()=>{c.disconnect(),window.clearTimeout(b)}},[t,u]),c.useEffect(()=>{let a=y.current;if(!a)return;let b=0,c=0,d=0,e=()=>{b=0,a.style.setProperty("--gf-px",c.toFixed(3)),a.style.setProperty("--gf-py",d.toFixed(3))},f=f=>{if("touch"===f.pointerType)return;let g=a.getBoundingClientRect();c=(f.clientX-g.left)/g.width*2-1,d=(f.clientY-g.top)/g.height*2-1,b||(b=requestAnimationFrame(e))},g=()=>{c=0,d=0,b||(b=requestAnimationFrame(e))};return a.addEventListener("pointermove",f),a.addEventListener("pointerleave",g),()=>{a.removeEventListener("pointermove",f),a.removeEventListener("pointerleave",g),cancelAnimationFrame(b)}},[]),c.useEffect(()=>{z.current?.toggleAttribute("inert",!V)},[V]),c.useEffect(()=>{if(!V&&!X)return;let a=a=>{"Escape"===a.key&&(X?(Y(!1),B.current?.focus()):(W(!1),A.current?.focus()))},b=a=>{let b=a.target;!X||C.current?.contains(b)||B.current?.contains(b)||Y(!1),!V||X||y.current?.contains(b)||W(!1)};return document.addEventListener("keydown",a),document.addEventListener("pointerdown",b),()=>{document.removeEventListener("keydown",a),document.removeEventListener("pointerdown",b)}},[V,X,W]),c.useEffect(()=>{X&&C.current?.querySelector("[role=menuitem]")?.focus()},[X]);let ab=[{label:V?"Закрыть папку":"Открыть папку",onSelect:()=>W(!V)},...m],ac=Math.max(0,D.length-4),ad=D.slice(ac),ae=D.length,af=d??ae+(1===ae?" item":" items");return(0,b.jsxs)("div",{ref:y,className:"gf-root"+(v?" "+v:""),"data-tone":e,"data-open":V||void 0,"data-entered":Z||void 0,"data-place":n,style:{width:s,height:326*_,...w},children:[(0,b.jsx)("style",{children:O}),(0,b.jsx)("div",{className:"gf-stage",style:{transform:"translateY("+54*_+"px) scale("+_+")"},children:(0,b.jsxs)("div",{className:"gf-tilt",children:[(0,b.jsx)("div",{className:"gf-shadow","aria-hidden":"true"}),(0,b.jsxs)("div",{className:"gf-back",style:{clipPath:"path('"+K+"')"},"aria-hidden":"true",children:[h?(0,b.jsx)("img",{className:"gf-art",src:h,alt:"",width:364,height:296,draggable:!1}):"none"!==f?(0,b.jsx)(J,{className:"gf-art",art:f,seed:g,w:364,h:296,density:aa,priority:0}):null,(0,b.jsx)("div",{className:"gf-back-sheen"})]}),(0,b.jsx)("svg",{className:"gf-rim gf-back-rim",viewBox:"0 0 340 272","aria-hidden":"true",children:(0,b.jsx)("path",{d:K})}),(0,b.jsxs)("div",{className:"gf-front"+(R?" gf-front--bump":""),style:{clipPath:"path('"+L+"')"},children:[(0,b.jsx)("div",{className:"gf-tint","aria-hidden":"true"}),(0,b.jsx)("div",{className:"gf-spec","aria-hidden":"true"}),(0,b.jsxs)("svg",{className:"gf-rim gf-front-rim",viewBox:"0 0 340 198","aria-hidden":"true",children:[(0,b.jsx)("defs",{children:(0,b.jsxs)("linearGradient",{id:"gf-rim-"+x,x1:"0",y1:"0",x2:"0",y2:"1",children:[(0,b.jsx)("stop",{offset:"0",stopColor:"#fff",stopOpacity:"0.95"}),(0,b.jsx)("stop",{offset:"0.35",stopColor:"#fff",stopOpacity:"0.35"}),(0,b.jsx)("stop",{offset:"1",stopColor:"#fff",stopOpacity:"0.12"})]})}),(0,b.jsx)("path",{d:L,stroke:"url(#gf-rim-"+x+")"})]}),(0,b.jsx)("button",{ref:A,type:"button",className:"gf-hit","aria-expanded":V,"aria-label":(V?"Закрыть ":"Открыть ")+a+", "+ae,onClick:()=>{Y(!1),W(!V)}}),(0,b.jsxs)("div",{className:"gf-label",children:[(0,b.jsx)("span",{className:"gf-title",children:a}),(0,b.jsx)("span",{className:"gf-meta",children:af},af)]})]},R),(0,b.jsx)("div",{ref:z,className:"gf-files",role:"list","aria-label":a,children:ad.map((a,c)=>{var d;let e=H.current[ac+c],f=(d=ad.length)<=1?0:c/(d-1)*2-1,g=E(F(a.name)+e),h=!!(a.art||a.image),i=(0,b.jsxs)(b.Fragment,{children:[h?a.image?(0,b.jsx)("img",{className:"gf-sheet-art",src:a.image,alt:"",width:272,height:184,draggable:!1}):(0,b.jsx)(J,{className:"gf-sheet-art",art:a.art,seed:F(a.name)%997,w:272,h:184,density:Math.min(aa,1.25),priority:1}):(0,b.jsxs)("span",{className:"gf-lines","aria-hidden":"true",children:[(0,b.jsx)("i",{style:{width:"86%"}}),(0,b.jsx)("i",{style:{width:"92%"}}),(0,b.jsx)("i",{style:{width:"64%"}}),(0,b.jsx)("i",{style:{width:"88%"}}),(0,b.jsx)("i",{style:{width:"42%"}})]}),(0,b.jsxs)("span",{className:"gf-sheet-head",children:[(0,b.jsx)("span",{className:"gf-sheet-name",children:a.name}),a.meta?(0,b.jsx)("span",{className:"gf-sheet-meta",children:a.meta}):null]})]}),j={className:"gf-sheet"+(h?" gf-sheet--art":"")+(e===P?" gf-sheet--drop":""),style:{"--gf-slot":f,"--gf-depth":ad.length-1-c,"--gf-jx":((g()-.5)*10).toFixed(2)+"px","--gf-jr":((g()-.5)*3.2).toFixed(2)+"deg",zIndex:c+1},onAnimationEnd:e===P?()=>Q(null):void 0};return(0,b.jsx)("div",{role:"listitem",className:"gf-sheet-slot",children:a.href?(0,b.jsx)("a",{...j,href:a.href,onClick:()=>r?.(a,ac+c),children:i}):(0,b.jsx)("button",{...j,type:"button",onClick:()=>r?.(a,ac+c),children:i})},e)})}),"none"!==j?(0,b.jsx)("button",{ref:B,type:"button",className:"gf-key gf-key--"+j,"aria-label":"add"===j?"Добавить в "+a:"Меню "+a,"aria-haspopup":"more"===j?"menu":void 0,"aria-expanded":"more"===j?X:void 0,"aria-controls":"more"===j?"gf-menu-"+x:void 0,onClick:()=>{let a,b,c;return"add"===j?(a=k?.(D)||{name:"Untitled "+(D.length+1),meta:"Just now"},b=[...D,a],c=I.current++,void(H.current=[...H.current,c],G(b),Q(c),S(a=>a+1),l?.(b))):Y(a=>!a)},children:"add"===j?(0,b.jsx)("svg",{className:"gf-glyph gf-glyph--plus",viewBox:"0 0 24 24","aria-hidden":"true",children:(0,b.jsx)("path",{d:"M12 4.5v15M4.5 12h15"})},R):(0,b.jsxs)("svg",{className:"gf-glyph gf-glyph--more",viewBox:"0 0 30 12","aria-hidden":"true",children:[(0,b.jsx)("rect",{x:"1",y:"1.5",width:"8",height:"9",rx:"3.4"}),(0,b.jsx)("rect",{x:"11",y:"1.5",width:"8",height:"9",rx:"3.4"}),(0,b.jsx)("rect",{x:"21",y:"1.5",width:"8",height:"9",rx:"3.4"})]})}):null,"more"===j?(0,b.jsx)("div",{ref:C,id:"gf-menu-"+x,role:"menu","aria-label":a,className:"gf-menu","data-open":X||void 0,onKeyDown:a=>{let b=Array.from(C.current?.querySelectorAll("[role=menuitem]")??[]),c=b.indexOf(document.activeElement),d=c=>{a.preventDefault(),b[(c+b.length)%b.length]?.focus()};"ArrowDown"===a.key?d(c+1):"ArrowUp"===a.key?d(c-1):"Home"===a.key?d(0):"End"===a.key?d(b.length-1):"Tab"===a.key&&Y(!1)},children:ab.map((a,c)=>(0,b.jsx)("button",{type:"button",role:"menuitem",tabIndex:X?-1:void 0,disabled:!X,className:"gf-menu-item"+(a.danger?" gf-menu-item--danger":""),onClick:()=>{Y(!1),B.current?.focus(),a.onSelect?.()},children:a.label},a.label+c))}):null]})})]})}let O=`
.gf-root {
  --gf-px: 0;
  --gf-py: 0;
  --gf-ease: cubic-bezier(.2, .8, .2, 1);
  --gf-spring: cubic-bezier(.34, 1.36, .5, 1);
  --gf-hinge: 0deg;
  --gf-lift: 42px;
  --gf-spread: 0px;
  --gf-fan: 0deg;
  --gf-stack: 15px;
  --gf-ink: #141416;
  --gf-ink-soft: rgba(20, 20, 22, .55);
  position: relative;
  display: inline-block;
  flex: none;
  vertical-align: top;
  font-family: ui-sans-serif, system-ui, -apple-system, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
  isolation: isolate;
}
.gf-root[data-tone="dark"] { --gf-ink: #f5f5f7; --gf-ink-soft: rgba(245, 245, 247, .58); }
.gf-root:hover, .gf-root:focus-within { --gf-hinge: -11deg; --gf-lift: -34px; --gf-spread: 8px; --gf-fan: 1.4deg; --gf-stack: 10px; }
.gf-root[data-open] { --gf-hinge: -24deg; --gf-lift: -96px; --gf-spread: 40px; --gf-fan: 5deg; --gf-stack: 30px; }

.gf-stage {
  position: absolute;
  left: 0;
  top: 0;
  width: 340px;
  height: 272px;
  transform-origin: 0 0;
}
.gf-tilt {
  position: absolute;
  inset: 0;
  transform: perspective(1400px) rotateX(calc(var(--gf-py) * -3deg)) rotateY(calc(var(--gf-px) * 4deg));
  transition: transform .9s var(--gf-ease);
}

.gf-shadow {
  position: absolute;
  left: 18px;
  right: 18px;
  bottom: -6px;
  height: 60px;
  border-radius: 40px;
  background: rgba(16, 18, 24, .34);
  filter: blur(22px);
  transform: translateX(calc(var(--gf-px) * -8px));
  transition: transform .9s var(--gf-ease), opacity .9s var(--gf-ease);
}
.gf-root[data-tone="dark"] .gf-shadow { background: rgba(0, 0, 0, .62); }

.gf-back {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #f3f3f4 0%, #e3e3e6 100%);
}
.gf-root[data-tone="dark"] .gf-back { background: linear-gradient(180deg, #2a2a2e 0%, #121214 100%); }
.gf-art {
  position: absolute;
  left: -12px;
  top: -12px;
  max-width: none;
  object-fit: cover;
  transform: translate(calc(var(--gf-px) * -7px), calc(var(--gf-py) * -6px)) scale(1.02);
  transition: transform 1.1s var(--gf-ease), opacity 1.2s var(--gf-ease), filter 1.2s var(--gf-ease);
}
canvas.gf-art { opacity: 0; filter: blur(14px) saturate(.6); }
canvas.gf-art[data-ready] { opacity: 1; filter: none; }
.gf-back-sheen {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, .22) 0%, rgba(255, 255, 255, 0) 22%),
    radial-gradient(120% 80% at 80% 0%, rgba(255, 255, 255, .16), rgba(255, 255, 255, 0) 60%);
  pointer-events: none;
}

.gf-rim {
  position: absolute;
  left: 0;
  top: 0;
  max-width: none;
  overflow: visible;
  pointer-events: none;
  fill: none;
}
.gf-back-rim { width: 340px; height: 272px; }
.gf-back-rim path { stroke: rgba(255, 255, 255, .45); stroke-width: 1; }
.gf-root[data-tone="dark"] .gf-back-rim path { stroke: rgba(255, 255, 255, .16); }

/* ---- files ---------------------------------------------------------------- */
.gf-files {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  /* nothing hangs out of the bottom of the pocket, however tall the stack */
  clip-path: inset(-400px -400px 10px -400px);
}
.gf-sheet-slot { display: contents; }
.gf-sheet {
  all: unset;
  box-sizing: border-box;
  position: absolute;
  left: 34px;
  top: 96px;
  width: 272px;
  height: 184px;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  pointer-events: auto;
  background: linear-gradient(180deg, #ffffff 0%, #f2f2f0 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .9),
    0 0 0 .5px rgba(0, 0, 0, .1),
    0 10px 26px -8px rgba(10, 12, 20, .28);
  transform-origin: 50% 100%;
  transform:
    translate(calc(var(--gf-jx) + var(--gf-slot) * var(--gf-spread)), calc(var(--gf-lift) + var(--gf-depth) * var(--gf-stack) * -1))
    rotate(calc(var(--gf-jr) + var(--gf-slot) * var(--gf-fan)));
  transition:
    transform .75s var(--gf-spring) calc(var(--gf-depth) * 40ms),
    box-shadow .4s var(--gf-ease),
    translate .9s var(--gf-ease),
    opacity .9s var(--gf-ease);
}
.gf-root[data-tone="dark"] .gf-sheet { background: linear-gradient(180deg, #2c2c30 0%, #1c1c1f 100%); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .14), 0 0 0 .5px rgba(255, 255, 255, .08), 0 12px 28px -8px rgba(0, 0, 0, .7); }
.gf-sheet--art { background: #1a1a1d; }
.gf-root[data-open] .gf-sheet:hover,
.gf-root[data-open] .gf-sheet:focus-visible {
  transform:
    translate(calc(var(--gf-jx) + var(--gf-slot) * var(--gf-spread)), calc(var(--gf-lift) + var(--gf-depth) * var(--gf-stack) * -1 - 18px))
    rotate(calc(var(--gf-slot) * var(--gf-fan) * .6));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 0 0 .5px rgba(0, 0, 0, .1), 0 22px 40px -12px rgba(10, 12, 20, .42);
  transition-delay: 0s;
}
.gf-sheet:focus-visible { outline: 2px solid #4c8dff; outline-offset: 2px; }
.gf-sheet-art {
  position: absolute;
  left: 0;
  top: 0;
  width: 272px;
  height: 184px;
  max-width: none;
  object-fit: cover;
  transition: opacity .9s var(--gf-ease), filter .9s var(--gf-ease);
}
canvas.gf-sheet-art { opacity: 0; filter: blur(10px); }
canvas.gf-sheet-art[data-ready] { opacity: 1; filter: none; }
.gf-sheet--art::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(180deg, rgba(0, 0, 0, .42) 0%, rgba(0, 0, 0, 0) 34%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .2);
  pointer-events: none;
}
.gf-sheet-head {
  position: absolute;
  left: 14px;
  right: 14px;
  top: 11px;
  z-index: 1;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  white-space: nowrap;
}
.gf-sheet-name {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12.5px;
  font-weight: 560;
  letter-spacing: -.005em;
  color: #18181b;
}
.gf-sheet-meta {
  flex: none;
  font-family: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
  letter-spacing: .02em;
  color: rgba(24, 24, 27, .5);
}
.gf-root[data-tone="dark"] .gf-sheet-name, .gf-sheet--art .gf-sheet-name { color: #fafafa; }
.gf-root[data-tone="dark"] .gf-sheet-meta, .gf-sheet--art .gf-sheet-meta { color: rgba(250, 250, 250, .66); }
.gf-lines {
  position: absolute;
  left: 14px;
  right: 14px;
  top: 40px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.gf-lines i {
  display: block;
  height: 5px;
  border-radius: 3px;
  background: rgba(24, 24, 27, .08);
}
.gf-lines i:first-child { height: 9px; margin-bottom: 4px; background: rgba(24, 24, 27, .14); }
.gf-root[data-tone="dark"] .gf-lines i { background: rgba(255, 255, 255, .08); }
.gf-root[data-tone="dark"] .gf-lines i:first-child { background: rgba(255, 255, 255, .16); }

.gf-sheet--drop { animation: gf-drop .85s var(--gf-ease) both; }
@keyframes gf-drop {
  0% { translate: 0 -190px; rotate: -9deg; opacity: 0; }
  35% { opacity: 1; }
  72% { translate: 0 10px; rotate: 1deg; }
  100% { translate: 0 0; rotate: 0deg; opacity: 1; }
}

/* ---- front glass ----------------------------------------------------------- */
.gf-front {
  position: absolute;
  left: 0;
  top: 74px;
  width: 340px;
  height: 198px;
  z-index: 10;
  -webkit-backdrop-filter: blur(22px) saturate(1.5);
  backdrop-filter: blur(22px) saturate(1.5);
  transform-origin: 50% 100%;
  transform: perspective(760px) rotateX(var(--gf-hinge));
  transition: transform .8s var(--gf-spring), translate 1s var(--gf-ease), opacity 1s var(--gf-ease);
}
.gf-front--bump { animation: gf-bump .7s var(--gf-ease) .38s both; }
@keyframes gf-bump {
  0% { scale: 1; }
  35% { scale: 1.018 .975; }
  70% { scale: .996 1.006; }
  100% { scale: 1; }
}
.gf-tint {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, .16) 0%, rgba(255, 255, 255, .5) 42%, rgba(252, 252, 252, .93) 100%);
}
.gf-root[data-tone="dark"] .gf-tint {
  background: linear-gradient(180deg, rgba(18, 18, 20, .18) 0%, rgba(14, 14, 16, .62) 46%, rgba(8, 8, 10, .94) 100%);
}
.gf-spec {
  position: absolute;
  inset: 0;
  background: radial-gradient(260px 200px at calc(50% + var(--gf-px) * 46%) calc(30% + var(--gf-py) * 40%), rgba(255, 255, 255, .5), rgba(255, 255, 255, 0) 70%);
  mix-blend-mode: soft-light;
  opacity: .9;
  transition: background-position .6s var(--gf-ease);
  pointer-events: none;
}
.gf-root[data-tone="dark"] .gf-spec { mix-blend-mode: screen; opacity: .16; }
.gf-front-rim { width: 340px; height: 198px; }
.gf-front-rim path { stroke-width: 2.4; transition: stroke-width .3s var(--gf-ease); }
.gf-root[data-tone="dark"] .gf-front-rim { opacity: .55; }

.gf-hit {
  all: unset;
  position: absolute;
  inset: 0;
  z-index: 1;
  cursor: pointer;
}
.gf-hit:focus-visible ~ .gf-label .gf-title { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; }
.gf-front:has(.gf-hit:focus-visible) .gf-front-rim path { stroke-width: 5; }

.gf-label {
  position: absolute;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 200px;
  pointer-events: none;
  color: var(--gf-ink);
}
.gf-root[data-place="bottom-left"] .gf-label { left: 28px; bottom: 32px; }
.gf-root[data-place="top-left"] .gf-label { left: 28px; top: 34px; }
.gf-root[data-place="top-right"] .gf-label { right: 32px; top: 52px; align-items: flex-start; }
.gf-title {
  font-size: 18px;
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -.012em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gf-meta {
  font-family: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  letter-spacing: .03em;
  color: var(--gf-ink-soft);
  white-space: nowrap;
  animation: gf-roll .5s var(--gf-ease) both;
}
@keyframes gf-roll {
  from { opacity: 0; translate: 0 7px; filter: blur(3px); }
  to { opacity: 1; translate: 0 0; filter: blur(0); }
}

/* ---- the key: + or \xb7\xb7\xb7 ------------------------------------------------------ */
.gf-key {
  all: unset;
  box-sizing: border-box;
  position: absolute;
  right: 22px;
  bottom: 22px;
  z-index: 12;
  width: 58px;
  height: 58px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: transform .35s var(--gf-spring), box-shadow .35s var(--gf-ease), background .35s var(--gf-ease);
}
.gf-key:hover { transform: translateY(-2px); }
.gf-key:active { transform: translateY(0) scale(.93); transition-duration: .12s; }
.gf-key:focus-visible { outline: 2px solid #4c8dff; outline-offset: 3px; }
.gf-key--add {
  color: #fff;
  background: radial-gradient(120% 90% at 50% 0%, #3a3a3f 0%, #121214 55%, #050506 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .22),
    inset 0 -3px 8px rgba(0, 0, 0, .7),
    0 0 0 1px rgba(0, 0, 0, .75),
    0 14px 22px -8px rgba(0, 0, 0, .55),
    0 3px 6px -2px rgba(0, 0, 0, .35);
}
.gf-root[data-tone="dark"] .gf-key--add {
  color: #111113;
  background: radial-gradient(120% 90% at 50% 0%, #ffffff 0%, #ececee 55%, #d2d2d6 100%);
  box-shadow: inset 0 1px 0 #fff, inset 0 -3px 8px rgba(0, 0, 0, .14), 0 0 0 1px rgba(0, 0, 0, .4), 0 14px 22px -8px rgba(0, 0, 0, .7);
}
.gf-key--more {
  color: #111113;
  background: linear-gradient(180deg, rgba(255, 255, 255, .92) 0%, rgba(226, 226, 230, .82) 100%);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow:
    inset 0 1px 0 #fff,
    inset 0 -2px 4px rgba(0, 0, 0, .06),
    0 0 0 1px rgba(0, 0, 0, .16),
    0 10px 18px -8px rgba(0, 0, 0, .3);
}
.gf-root[data-tone="dark"] .gf-key--more {
  color: #f5f5f7;
  background: linear-gradient(180deg, rgba(255, 255, 255, .16) 0%, rgba(255, 255, 255, .06) 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .22), 0 0 0 1px rgba(255, 255, 255, .1), 0 10px 18px -8px rgba(0, 0, 0, .6);
}
.gf-key--more[aria-expanded="true"] { transform: scale(.96); }
.gf-glyph { display: block; max-width: none; fill: none; stroke: currentColor; stroke-linecap: round; }
.gf-glyph--plus { width: 26px; height: 26px; stroke-width: 1.6; animation: gf-turn .6s var(--gf-spring); }
.gf-glyph--more { width: 30px; height: 12px; stroke-width: 1.7; }
@keyframes gf-turn { from { rotate: -90deg; } to { rotate: 0deg; } }

/* ---- menu ------------------------------------------------------------------- */
.gf-menu {
  position: absolute;
  right: 22px;
  bottom: 90px;
  z-index: 20;
  min-width: 176px;
  padding: 6px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  background: rgba(252, 252, 253, .72);
  -webkit-backdrop-filter: blur(24px) saturate(1.6);
  backdrop-filter: blur(24px) saturate(1.6);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 0 0 .5px rgba(0, 0, 0, .14), 0 24px 48px -16px rgba(10, 12, 20, .4);
  transform-origin: 100% 100%;
  opacity: 0;
  visibility: hidden;
  transform: translateY(6px) scale(.94);
  transition: opacity .2s var(--gf-ease), transform .32s var(--gf-spring), visibility 0s .32s;
}
.gf-menu[data-open] { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
.gf-root[data-tone="dark"] .gf-menu { background: rgba(30, 30, 34, .72); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .1), 0 0 0 .5px rgba(255, 255, 255, .1), 0 24px 48px -16px rgba(0, 0, 0, .8); }
.gf-menu-item {
  all: unset;
  box-sizing: border-box;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 13.5px;
  font-weight: 450;
  color: #18181b;
  cursor: pointer;
}
.gf-root[data-tone="dark"] .gf-menu-item { color: #f4f4f5; }
.gf-menu-item:hover, .gf-menu-item:focus-visible { background: rgba(24, 24, 27, .07); }
.gf-root[data-tone="dark"] .gf-menu-item:hover, .gf-root[data-tone="dark"] .gf-menu-item:focus-visible { background: rgba(255, 255, 255, .09); }
.gf-menu-item--danger { color: #d92d20; }
.gf-root[data-tone="dark"] .gf-menu-item--danger { color: #ff6b5e; }

/* ---- entrance: the folder assembles itself ---------------------------------- */
.gf-root:not([data-entered]) .gf-back,
.gf-root:not([data-entered]) .gf-back-rim { translate: 0 22px; opacity: 0; }
.gf-root:not([data-entered]) .gf-sheet { translate: 0 -120px; opacity: 0; }
.gf-root:not([data-entered]) .gf-front { translate: 0 46px; opacity: 0; }
.gf-root:not([data-entered]) .gf-key { opacity: 0; scale: .6; }
.gf-root:not([data-entered]) .gf-shadow { opacity: 0; }
.gf-back, .gf-back-rim { transition: translate 1s var(--gf-ease), opacity .9s var(--gf-ease); }
.gf-root[data-entered] .gf-sheet { transition-delay: calc(var(--gf-depth) * 40ms), 0s, calc(.18s + var(--gf-depth) * 90ms), calc(.18s + var(--gf-depth) * 90ms); }
.gf-root[data-entered] .gf-front { transition-delay: 0s, .42s, .42s; }
.gf-key { transition: transform .35s var(--gf-spring), box-shadow .35s var(--gf-ease), opacity .6s var(--gf-ease) .7s, scale .7s var(--gf-spring) .7s; }

@media (prefers-reduced-motion: reduce) {
  .gf-root *, .gf-root *::before, .gf-root *::after {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    animation: none !important;
  }
  .gf-tilt { transform: none; }
}
`;var P=a.i(74080);let Q={name:"x",size:24,node:[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]};Q.node;let R=(0,d.f)(Q);var S=a.i(47163);function T({open:a,onClose:d,title:e,children:f,className:g}){return((0,c.useEffect)(()=>{if(!a)return;let b=a=>"Escape"===a.key&&d();document.addEventListener("keydown",b);let c=document.body.style.overflow;return document.body.style.overflow="hidden",()=>{document.removeEventListener("keydown",b),document.body.style.overflow=c}},[a,d]),a)?(0,P.createPortal)((0,b.jsxs)("div",{className:"fixed inset-0 z-[100] flex items-end justify-center",role:"dialog","aria-modal":"true","aria-label":e,children:[(0,b.jsx)("button",{"aria-label":"Закрыть",className:"absolute inset-0 bg-black/60 backdrop-blur-sm",onClick:d}),(0,b.jsxs)("div",{className:(0,S.f)("relative max-h-[88svh] w-full max-w-xl overflow-y-auto rounded-t-xl border border-white/10 bg-[#121213] p-4 pb-[calc(env(safe-area-inset-bottom)+20px)]",g),children:[(0,b.jsxs)("div",{className:"mb-3 flex items-center justify-between gap-3",children:[(0,b.jsx)("h2",{className:"truncate text-[17px] font-semibold",children:e}),(0,b.jsx)("button",{"aria-label":"Закрыть",onClick:d,className:"grid size-9 place-items-center rounded-full bg-secondary",children:(0,b.jsx)(R,{className:"size-4"})})]}),f]})]}),document.body):null}var U=a.i(23750),V=a.i(4421);let W="files";async function X(a,b){let c=await new Promise((a,b)=>{let c=indexedDB.open("ayra-life-files",1);c.onupgradeneeded=()=>c.result.createObjectStore(W),c.onsuccess=()=>a(c.result),c.onerror=()=>b(c.error)});return new Promise((d,e)=>{let f=c.transaction(W,a),g=b(f.objectStore(W));f.oncomplete=()=>d(g.result),f.onerror=()=>e(f.error)})}let Y=(a,b)=>X("readwrite",c=>c.put(b,a)),Z=a=>X("readonly",b=>b.get(a)),$=a=>X("readwrite",b=>b.delete(a));function _(a){return a<1024?`${a} Б`:a<1048576?`${Math.round(a/1024)} КБ`:`${(a/1024/1024).toLocaleString("ru-RU",{maximumFractionDigits:1})} МБ`}function aa(a,b){if(a.startsWith("image/"))return"Фото";if("application/pdf"===a||b.toLowerCase().endsWith(".pdf"))return"PDF";let c=b.split(".").pop();return c&&c!==b?c.toUpperCase():"Файл"}var ab=a.i(79220),ac=a.i(91392);let ad=["aurora","ember","verdant","dusk","glacier"];function ae(a){let b=a%10,c=a%100;return 1===b&&11!==c?"файл":b>=2&&b<=4&&(c<10||c>=20)?"файла":"файлов"}function af({folders:a}){let d=function(){let[a,b]=(0,c.useState)(320);return(0,c.useEffect)(()=>{let a=()=>b(Math.min(340,window.innerWidth-40));return a(),window.addEventListener("resize",a),()=>window.removeEventListener("resize",a)},[]),a}(),e=function(a){let[b,d]=(0,c.useState)({}),e=a.flatMap(a=>a.files.filter(a=>a.type.startsWith("image/")).map(a=>a.id)).join(",");return(0,c.useEffect)(()=>{let a=!0,b=[];return(async()=>{let c={};for(let a of e?e.split(","):[]){let d=await Z(a).catch(()=>void 0);d&&(c[a]=URL.createObjectURL(d),b.push(c[a]))}a&&d(c)})(),()=>{a=!1,b.forEach(a=>URL.revokeObjectURL(a))}},[e]),b}(a),f=(0,c.useRef)(null),g=(0,c.useRef)(""),[i,j]=(0,c.useState)(null),k=(0,c.useRef)(null),[l,m]=(0,c.useState)(null),[n,o]=(0,c.useState)(null),[p,q]=(0,c.useState)(null),[s,t]=(0,c.useState)(!1),u=a=>{g.current=a,f.current?.click()},v=a.find(a=>a.id===l);return(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("input",{ref:f,type:"file",multiple:!0,accept:"image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.txt",className:"hidden",onChange:a=>{(async a=>{if(!a?.length)return;let b=g.current;t(!0),navigator.storage?.persist?.().catch(()=>{});let c=[];try{for(let b of Array.from(a)){let a=(0,ac.e)();await Y(a,b),c.push({id:a,name:b.name||"Файл",type:b.type,size:b.size,date:(0,ab.e)()})}}catch{alert("Не удалось сохранить файл. Возможно, на телефоне закончилось место.")}(0,V.j)(a=>({...a,folders:a.folders.map(a=>a.id===b?{...a,files:[...a.files,...c]}:a)})),k.current=b,j(b),t(!1)})(a.target.files),a.target.value=""}}),(0,b.jsx)("div",{className:"flex flex-col items-center gap-2",children:a.map((a,c)=>{let f=a.files.map(a=>({name:a.name,meta:a.type.startsWith("image/")?(0,ab.E)(a.date):aa(a.type,a.name),image:e[a.id]})),g=a.id+"|"+a.files.map(a=>a.id+(e[a.id]?"+":"")).join(",")+"|"+a.name+"|"+d;return(0,b.jsx)(N,{label:a.name,meta:a.files.length?`${a.files.length} ${ae(a.files.length)}`:"пусто",art:"none",className:"gf-clear",seed:a.seed,tone:"dark",files:f,width:d,action:"more",appear:c<3,appearDelay:120*c,open:i===a.id,onOpenChange:b=>{b&&(k.current=a.id),j(b?a.id:null)},menu:[{label:"Добавить файл или фото",onSelect:()=>u(a.id)},...a.files.length?[{label:`Все файлы (${a.files.length})`,onSelect:()=>m(a.id)}]:[],{label:"Переименовать",onSelect:()=>q({folder:a.id,name:a.name})},{label:"Удалить папку",danger:!0,onSelect:()=>(async a=>{if(confirm(`Удалить папку \xab${a.name}\xbb${a.files.length?` и ${a.files.length} ${ae(a.files.length)} в ней`:""}?`)){for(let b of a.files)await $(b.id).catch(()=>{});(0,V.j)(b=>({...b,folders:b.folders.filter(b=>b.id!==a.id)}))}})(a)}],onFileSelect:(b,c)=>o({folder:a.id,file:a.files[c]})},g)})}),(0,b.jsxs)("div",{className:"mt-2 grid grid-cols-2 gap-2",children:[(0,b.jsxs)(r.f,{variant:"secondary",onClick:()=>{let a=prompt("Название папки","Новая папка")?.trim();a&&(0,V.j)(b=>({...b,folders:[...b.folders,{id:(0,ac.e)(),name:a,art:ad[b.folders.length%ad.length],seed:3+4*b.folders.length,files:[]}]}))},children:[(0,b.jsx)(y,{})," Новая папка"]}),(0,b.jsxs)(r.f,{variant:"secondary",disabled:!a.length||s,onClick:()=>u(a.find(a=>a.id===k.current)?.id??a[0].id),children:[(0,b.jsx)(h,{})," ",s?"Сохраняю…":"Добавить файл"]})]}),(0,b.jsx)("p",{className:"px-1 text-[12px] text-muted-foreground",children:"Нажмите на папку, чтобы открыть, на «···» — чтобы добавить файл, переименовать или удалить. «Добавить файл» кладёт файл в последнюю открытую папку."}),(0,b.jsxs)(T,{open:!!v,onClose:()=>m(null),title:v?.name,children:[(0,b.jsx)("ul",{className:"divide-y divide-border",children:v?.files.map(a=>(0,b.jsx)("li",{children:(0,b.jsxs)("button",{className:"flex w-full items-center gap-3 py-3 text-left",onClick:()=>o({folder:v.id,file:a}),children:[e[a.id]?(0,b.jsx)("img",{src:e[a.id],alt:"",className:"size-11 rounded-lg object-cover"}):(0,b.jsx)("span",{className:"grid size-11 place-items-center rounded-lg bg-secondary",children:(0,b.jsx)(w,{className:"size-5 text-muted-foreground"})}),(0,b.jsxs)("span",{className:"min-w-0 flex-1",children:[(0,b.jsx)("span",{className:"block truncate text-[15px]",children:a.name}),(0,b.jsxs)("span",{className:"block text-[12px] text-muted-foreground",children:[aa(a.type,a.name)," · ",_(a.size)," · ",(0,ab.E)(a.date)]})]})]})},a.id))}),v?(0,b.jsxs)(r.f,{className:"mt-3 w-full",onClick:()=>u(v.id),children:[(0,b.jsx)(h,{})," Добавить файл"]}):null]}),(0,b.jsx)(ag,{viewing:n,onClose:()=>o(null),onDelete:a=>(async(a,b)=>{confirm(`Удалить \xab${b.name}\xbb?`)&&(await $(b.id).catch(()=>{}),(0,V.j)(c=>({...c,folders:c.folders.map(c=>c.id===a?{...c,files:c.files.filter(a=>a.id!==b.id)}:c)})),o(null))})(a.folder,a.file),onRename:a=>q({folder:a.folder,file:a.file.id,name:a.file.name})}),(0,b.jsx)(T,{open:!!p,onClose:()=>q(null),title:"Новое название",children:p?(0,b.jsxs)("form",{className:"space-y-3",onSubmit:a=>{a.preventDefault();let b=p.name.trim();b&&((0,V.j)(a=>({...a,folders:a.folders.map(a=>a.id!==p.folder?a:p.file?{...a,files:a.files.map(a=>a.id===p.file?{...a,name:b}:a)}:{...a,name:b})})),p.file&&n&&o({...n,file:{...n.file,name:b}}),q(null))},children:[(0,b.jsx)(U.e,{autoFocus:!0,value:p.name,onChange:a=>q({...p,name:a.target.value})}),(0,b.jsx)(r.f,{type:"submit",className:"w-full",children:"Сохранить"})]}):null})]})}function ag({viewing:a,onClose:d,onDelete:e,onRename:f}){let[g,h]=(0,c.useState)(null),[i,j]=(0,c.useState)(null),k=a?.file.id;if((0,c.useEffect)(()=>{if(!k)return;let a=!0,b="";return Z(k).then(c=>{a&&c&&(b=URL.createObjectURL(c),j(c),h(b))}).catch(()=>{}),()=>{a=!1,b&&URL.revokeObjectURL(b),h(null),j(null)}},[k]),!a)return null;let l=a.file,m=l.type.startsWith("image/"),n="u">typeof navigator&&!!navigator.share;return(0,b.jsxs)(T,{open:!0,onClose:d,title:l.name,children:[(0,b.jsxs)("p",{className:"mb-3 text-[12px] text-muted-foreground",children:[aa(l.type,l.name)," · ",_(l.size)," · добавлен ",(0,ab.E)(l.date)]}),m&&g?(0,b.jsx)("img",{src:g,alt:l.name,className:"mb-3 max-h-[55svh] w-full rounded-lg object-contain"}):g?null:(0,b.jsx)("p",{className:"mb-3 rounded-lg border border-dashed border-white/15 p-4 text-center text-[13px] text-muted-foreground",children:"Файл не найден на этом устройстве."}),(0,b.jsxs)("div",{className:"grid grid-cols-2 gap-2",children:[g?(0,b.jsxs)("a",{href:g,target:"_blank",rel:"noreferrer",download:m?void 0:l.name,className:"inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary text-sm font-medium text-primary-foreground",children:[(0,b.jsx)(u,{className:"size-4"})," Открыть"]}):null,n&&i?(0,b.jsxs)(r.f,{variant:"secondary",onClick:()=>{let a=new File([i],l.name,{type:l.type||i.type});navigator.share({files:[a],title:l.name}).catch(()=>{})},children:[(0,b.jsx)(B,{})," Поделиться"]}):null,(0,b.jsxs)(r.f,{variant:"secondary",onClick:()=>f(a),children:[(0,b.jsx)(z.f,{})," Переименовать"]}),(0,b.jsxs)(r.f,{variant:"destructive",onClick:()=>e(a),children:[(0,b.jsx)(C.f,{})," Удалить"]})]})]})}var ah=a.i(50144);function ai({label:a,value:c,pct:d}){return(0,b.jsxs)("div",{children:[(0,b.jsxs)("div",{className:"mb-1 flex justify-between",children:[(0,b.jsx)("span",{className:"text-muted-foreground",children:a}),(0,b.jsx)("span",{className:"num font-medium",children:c})]}),(0,b.jsx)(s.f,{value:d,tone:d>=100?"good":"default"})]})}a.s(["HomeView",0,function(){let a,d=(0,V.Z)(),e=(0,V.L)(),g=(0,c.useRef)(null),i=(0,ab.e)(),j=(0,ah.dayCompletion)(d,i),k=d.water[i]??0,l=d.steps[i]??0;return(0,b.jsxs)("div",{children:[(0,b.jsxs)("div",{className:"relative h-[38svh] min-h-[260px]",children:[(0,b.jsxs)("div",{className:"pointer-events-none absolute inset-x-0 top-0 z-10 px-5 pt-[calc(env(safe-area-inset-top)+18px)]",children:[(0,b.jsxs)("p",{className:"text-[13px] text-white/60",children:[(0,ab.f)(i),", ",(0,ab.E)(i)]}),(0,b.jsx)("p",{className:"text-[22px] font-semibold tracking-tight",children:(a=new Date().getHours())<5?"Доброй ночи":a<12?"Доброе утро":a<18?"Добрый день":"Добрый вечер"})]}),(0,b.jsx)("div",{className:"absolute inset-x-0 bottom-4 top-16","data-no-swipe":!0,children:(0,b.jsx)(p,{lines:["ayra"],className:"font-bold tracking-[-0.04em]",outline:"rgba(255,255,255,0.28)"})})]}),(0,b.jsxs)("section",{className:"space-y-3 px-4",children:[(0,b.jsxs)(q.N,{children:[(0,b.jsx)(q.v,{className:"mb-3",children:"Сегодня"}),(0,b.jsxs)("div",{className:"space-y-3 text-[13px]",children:[(0,b.jsx)(ai,{label:"Задачи и привычки",value:null==j?"нет планов":`${j}%`,pct:j??0}),(0,b.jsx)(ai,{label:"Вода",value:`${(0,ac.v)(k)} / ${(0,ac.v)(d.profile.waterGoal)} мл`,pct:k/d.profile.waterGoal*100}),(0,b.jsx)(ai,{label:"Шаги",value:`${(0,ac.v)(l)} / ${(0,ac.v)(d.profile.stepsGoal)}`,pct:l/d.profile.stepsGoal*100})]})]}),(0,b.jsx)("h2",{className:"px-1 pt-3 text-[20px] font-semibold tracking-tight",children:"Мои папки"}),e?(0,b.jsx)(af,{folders:d.folders}):(0,b.jsx)("div",{className:"h-[900px]"}),(0,b.jsxs)(q.N,{children:[(0,b.jsx)(q.v,{children:"Ваши данные"}),(0,b.jsx)(q.u,{className:"mb-3",children:"Всё хранится только на этом устройстве, в браузере. Иногда скачивайте копию записей — она пригодится при смене телефона. Файлы из папок в копию не входят: храните оригиналы важных документов."}),(0,b.jsxs)("div",{className:"grid grid-cols-2 gap-2",children:[(0,b.jsxs)(r.f,{variant:"secondary",onClick:()=>{let a=new Blob([(0,V.r)()],{type:"application/json"}),b=document.createElement("a");b.href=URL.createObjectURL(a),b.download=`ayra-life-${(0,ab.e)()}.json`,b.click(),setTimeout(()=>URL.revokeObjectURL(b.href),1e3)},children:[(0,b.jsx)(f,{})," Скачать копию"]}),(0,b.jsxs)(r.f,{variant:"secondary",onClick:()=>g.current?.click(),children:[(0,b.jsx)(h,{})," Загрузить"]}),(0,b.jsx)("input",{ref:g,type:"file",accept:"application/json,.json",className:"hidden",onChange:async a=>{let b=a.target.files?.[0];if((a.target.value="",b)&&confirm("Заменить текущие данные данными из файла?"))try{(0,V.I)(await b.text()),alert("Готово! Данные загружены.")}catch{alert("Не получилось прочитать файл. Нужен файл, скачанный из ayra life.")}}})]})]})]})]})}],51946)}]);