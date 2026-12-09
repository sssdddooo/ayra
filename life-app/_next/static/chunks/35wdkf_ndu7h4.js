(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,12928,a=>{var b=a.i(43476),c=a.i(71645);let d=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,e=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
`,f=`${e}
uniform sampler2D uTexture;
void main() { o = texture(uTexture, vUv); }`,g=`${e}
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
}`,h=`${e}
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
}`,i=`${e}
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
}`,j=a=>{let b=parseInt(a.replace("#",""),16);return[(b>>16&255)/255,(b>>8&255)/255,(255&b)/255]};a.s(["f",0,function({lines:a,colors:e=["#0a45ff","#22d3ee","#e8321f","#ff8a1f"],spill:k=.16,linger:l=1,swirl:m=1,aberration:n=50,mark:o,outline:p="rgba(255,255,255,0.2)",className:q=""}){let r=(0,c.useRef)(null),s=(0,c.useRef)(null),t=(0,c.useRef)({colors:e,spill:k,linger:l,swirl:m,aberration:n,outline:p});(0,c.useEffect)(()=>{t.current={colors:e,spill:k,linger:l,swirl:m,aberration:n,outline:p}});let u=a.join("\n"),v=o?JSON.stringify(o):"";return(0,c.useEffect)(()=>{let a=r.current,b=s.current,c=matchMedia("(prefers-reduced-motion: reduce)").matches,e=b.getContext("webgl2",{premultipliedAlpha:!0,alpha:!0,antialias:!1});if(!e)return;let k=e.getExtension("EXT_color_buffer_float"),l=c||!k,m=u.split("\n"),n=v?JSON.parse(v):null,o=(a,b)=>{let c=e.createShader(a);return e.shaderSource(c,b),e.compileShader(c),e.getShaderParameter(c,e.COMPILE_STATUS)||console.warn("FluidType shader:",e.getShaderInfoLog(c)),c},p=o(e.VERTEX_SHADER,d),q=[p],w=a=>{let b=o(e.FRAGMENT_SHADER,a);q.push(b);let c=e.createProgram();e.attachShader(c,p),e.attachShader(c,b),e.bindAttribLocation(c,0,"aPos"),e.linkProgram(c);let d={},f=e.getProgramParameter(c,e.ACTIVE_UNIFORMS);for(let a=0;a<f;a++){let b=e.getActiveUniform(c,a).name;d[b]=e.getUniformLocation(c,b)}return{p:c,u:d}},x={copy:w(f),blur:w(g),paint:w(h),display:w(i)},y=e.createVertexArray();e.bindVertexArray(y);let z=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,z),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let A=[],B=(a,b)=>{let c=e.createTexture();e.bindTexture(e.TEXTURE_2D,c),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,a,b,0,e.RGBA,e.HALF_FLOAT,null);let d=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,d),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,c,0),e.viewport(0,0,a,b),e.clearColor(.5,.5,0,0),e.clear(e.COLOR_BUFFER_BIT);let f={tex:c,fbo:d,w:a,h:b};return A.push(f),f},C=()=>{A.forEach(a=>{e.deleteTexture(a.tex),e.deleteFramebuffer(a.fbo)}),A.length=0},D=0,E=0,F=1,G=null,H=null,I=null,J=null,K=e.createTexture(),L=a=>{a?(e.viewport(0,0,a.w,a.h),e.bindFramebuffer(e.FRAMEBUFFER,a.fbo)):(e.viewport(0,0,b.width,b.height),e.bindFramebuffer(e.FRAMEBUFFER,null)),e.drawArrays(e.TRIANGLES,0,3)},M=(a,b)=>(e.activeTexture(e.TEXTURE0+a),e.bindTexture(e.TEXTURE_2D,b.tex),a),N=()=>{let c=document.createElement("canvas");c.width=b.width,c.height=b.height;let d=c.getContext("2d"),f=getComputedStyle(a),g=f.fontFamily,h=f.fontWeight,i=parseFloat(f.letterSpacing)/parseFloat(f.fontSize)||0,j=a=>{d.font=`${h} ${a}px ${g}`,"letterSpacing"in d&&(d.letterSpacing=`${i*a}px`)},k=(a,b)=>{j(a);let c=d.measureText("H").actualBoundingBoxAscent;return d.measureText(m[b]).width+(n&&0===b?1.08*c+.2*a:0)},l=Math.max(...m.map((a,b)=>k(100,b))),o=Math.min(.92*c.width*100/Math.max(1,l),.86*c.height/(.86*m.length));j(o);let p=d.measureText("H").actualBoundingBoxAscent,q=.86*o,r=c.height/2-q*(m.length-1)/2;d.textAlign="left",d.textBaseline="alphabetic",d.fillStyle="rgb(255,0,0)",d.strokeStyle="rgb(255,0,0)",m.forEach((a,b)=>{let e=r+b*q,f=c.width/2-k(o,b)/2;if(j(o),n&&0===b){let a=1.08*p;d.save(),d.translate(f+a/2,e),d.scale(a/100,a/100),n.paths.forEach(a=>d.fill(new Path2D(a))),n.cut&&(d.globalCompositeOperation="destination-out",d.lineWidth=n.cutWidth??2.6,d.stroke(new Path2D(n.cut)),d.globalCompositeOperation="source-over",d.fill(new Path2D(n.cut))),d.restore(),f+=a+.2*o}d.fillText(a,f,e+p/2)}),e.bindTexture(e.TEXTURE_2D,K),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,c),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)},O={x:0,y:0},P={x:0,y:0},Q=!1,R=!0,S=0,T=[0,0,0,0],U=[0,0,0,0],V=[0,0],W=()=>{if(D=a.clientWidth,E=a.clientHeight,F=Math.min(1.5,window.devicePixelRatio||1),b.width=Math.max(1,Math.round(D*F)),b.height=Math.max(1,Math.round(E*F)),!l){C();let a=Math.max(16,Math.round(D/4)),b=Math.max(16,Math.round(E/4)),c=Math.max(8,Math.round(D/8)),d=Math.max(8,Math.round(E/8));G=B(a,b),H=B(a,b),I=B(c,d),J=B(c,d),V[0]=V[1]=0,R=!0}document.fonts.ready.then(()=>{ac||(N(),ah(!0))}),N()},X=document.createElement("canvas").getContext("2d"),Y=new Map,Z=0,$=performance.now(),_=!1,aa=!1,ab=0,ac=!1,ad=-1,ae=!1,af=performance.now(),ag=a=>{let c=Math.min(.05,Math.max(1/240,(a-$)/1e3));if($=a,!l){if(ad>=0&&!ae){let b=(a-ad)/2600;b<=1?(O.x=D*(.14+.72*b),O.y=E*(.5+.12*Math.sin(b*Math.PI*2.5)),Q||(P.x=O.x,P.y=O.y,Q=!0,R=!0),ab=a+3e3):(ad=-2,Q=!1)}a<ab&&(a=>{if(!G||!H||!I||!J)return;let{linger:b,swirl:c}=t.current,d=60*a,f=Math.hypot(O.x-P.x,O.y-P.y);S=f>.5?0:S+a;let g=70*Math.min(f/90,1);Q||(g=0),g=g/Math.max(1,E)*G.h;let h=Math.min(Math.max((S-.25)*2,0),1),i=1/Math.max(.2,b);T[0]=U[0],T[1]=U[1],T[2]=U[2],T[3]=U[3],U[0]=O.x/Math.max(1,D)*G.w,U[1]=(1-O.y/Math.max(1,E))*G.h,U[2]=g,U[3]=1,R&&Q&&(T[0]=U[0],T[1]=U[1],T[2]=U[2],T[3]=U[3],R=!1);let j=Math.pow(.8,d);V[0]=V[0]*j+(U[0]-T[0])*a*.8,V[1]=V[1]*j+(U[1]-T[1])*a*.8,P.x=O.x,P.y=O.y,[G,H]=[H,G],e.useProgram(x.paint.p);let k=x.paint.u;e.uniform1i(k.uPrev,M(0,H)),e.uniform1i(k.uLow,M(1,I)),e.uniform2f(k.uTexel,1/G.w,1/G.h),e.uniform4f(k.uFrom,T[0],T[1],T[2],T[3]),e.uniform4f(k.uTo,U[0],U[1],U[2],U[3]),e.uniform1f(k.uPush,22*c),e.uniform3f(k.uFade,Math.pow(.96-.06*h,d),Math.pow(.92-.1*h,d*i),Math.pow(.75-.1*h,d*i)),e.uniform2f(k.uVel,V[0],V[1]),L(G),e.useProgram(x.copy.p),e.uniform1i(x.copy.u.uTexture,M(0,G)),L(I),e.useProgram(x.blur.p);for(let a=0;a<2;a++)e.uniform1i(x.blur.u.uTexture,M(0,I)),e.uniform2f(x.blur.u.uDelta,1/I.w,0),L(J),e.uniform1i(x.blur.u.uTexture,M(0,J)),e.uniform2f(x.blur.u.uDelta,0,1/I.h),L(I)})(c)}(()=>{let{spill:a,outline:c,colors:d,aberration:f}=t.current;e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,b.width,b.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT);let g=x.display.u;e.useProgram(x.display.p),G?(e.uniform1i(g.uPaint,M(0,G)),e.uniform2f(g.uPaintTexel,1/G.w,1/G.h),I&&e.uniform1i(g.uLow,M(3,I))):e.uniform2f(g.uPaintTexel,4/Math.max(1,D),4/Math.max(1,E)),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,K),e.uniform1i(g.uMask,1),e.uniform2f(g.uMaskTexel,1/b.width,1/b.height),e.uniform1f(g.spill,a),e.uniform1f(g.uDisp,f/100*.2),e.uniform1f(g.uSeed,l?0:100*Math.random()),e.uniform1f(g.still,+!!l),e.uniform1f(g.uTime,l?2:(performance.now()-af)/1e3);let h=(a=>{if(Y.has(a))return Y.get(a);X.clearRect(0,0,1,1),X.fillStyle=a,X.fillRect(0,0,1,1);let b=X.getImageData(0,0,1,1).data,c=[b[0]/255,b[1]/255,b[2]/255,b[3]/255];return Y.set(a,c),c})(c);e.uniform3f(g.outline,h[0]*h[3],h[1]*h[3],h[2]*h[3]);let i=d.map(j);e.uniform3fv(g.c0,i[0]),e.uniform3fv(g.c1,i[1%i.length]),e.uniform3fv(g.c2,i[2%i.length]),e.uniform3fv(g.c3,i[3%i.length]),e.drawArrays(e.TRIANGLES,0,3),e.disable(e.BLEND)})(),aa&&!l?Z=requestAnimationFrame(ag):_=!1},ah=(a=!1)=>{_||(aa||a)&&(_=!0,$=performance.now(),Z=requestAnimationFrame(ag))},ai=new IntersectionObserver(([a])=>{(aa=a.isIntersecting)&&-1===ad&&!l&&(ad=performance.now()),ah()},{threshold:.25});ai.observe(a);let aj=b=>{let c=a.getBoundingClientRect();O.x=b.clientX-c.left,O.y=b.clientY-c.top,Q&&ae||(P.x=O.x,P.y=O.y,Q=!0,R=!0),ae=!0,ab=performance.now()+3e3,ah()},ak=()=>{ae=!1,Q=!1};a.addEventListener("pointermove",aj),a.addEventListener("pointerleave",ak);let al=0,am=new ResizeObserver(()=>{clearTimeout(al),al=window.setTimeout(()=>{W(),ah(!0)},100)});return am.observe(a),W(),()=>{ac=!0,cancelAnimationFrame(Z),clearTimeout(al),ai.disconnect(),am.disconnect(),a.removeEventListener("pointermove",aj),a.removeEventListener("pointerleave",ak),C(),e.deleteTexture(K),e.deleteBuffer(z),e.deleteVertexArray(y),Object.values(x).forEach(a=>e.deleteProgram(a.p)),q.forEach(a=>e.deleteShader(a))}},[u,v]),(0,b.jsxs)("div",{ref:r,className:`relative h-full w-full touch-pan-y ${q}`,children:[(0,b.jsx)("canvas",{ref:s,"aria-hidden":"true",className:"absolute inset-0 h-full w-full"}),(0,b.jsx)("h2",{className:"sr-only",children:a.join(" ")})]})}])},70904,a=>{var b=a.i(56420);let c={name:"wallet",size:24,node:[["path",{d:"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1",key:"18etb6"}],["path",{d:"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4",key:"xoc0q4"}]]};c.node;let d=(0,b.f)(c);a.s(["f",0,d],70904)},84015,a=>{a.i(65566);var b=a.i(72590),c=a.i(19928);let d=/^var\(--(?:([\w-]+)|([\w-]+), ?([a-zA-Z\d ()%#.,-]+))\)/u;a.s(["f",0,function a(e,f,g=1){let[h,i]=function(a){let b=d.exec(a);if(!b)return[,];let[,c,e,f]=b;return[`--${c??e}`,f]}(e);if(!h)return;let j=window.getComputedStyle(f).getPropertyValue(h);if(j){let a=j.trim();return(0,b.f)(a)?parseFloat(a):a}return(0,c.u)(i)?a(i,f,g+1):i}])},89026,42824,a=>{let b=a=>"object"==typeof a&&null!==a;a.s(["f",0,b],42824),a.s(["f",0,function(a){return b(a)&&"ownerSVGElement"in a}],89026)},86427,a=>{let b;var c=a.i(70596),d=a.i(96173),e=a.i(87022);class f{constructor(a,b={}){this.canTrackVelocity=null,this.hasAnimated=!1,this.setCurrent(a),this.owner=b.owner}setCurrent(a){this.current=a,this.updatedAt=d.f.now(),null===this.canTrackVelocity&&void 0!==a&&(this.canTrackVelocity=!isNaN(parseFloat(this.current)))}setPrevFrameValue(a=this.current){this.prevFrameValue=a,this.prevUpdatedAt=this.updatedAt}onChange(a){return this.on("change",a)}on(a,b){var d;return"change"===a?(this.addChangeSubscriber(b),()=>this.removeChangeSubscriber(b)):((d=this.events||(this.events={}))[a]||(d[a]=new c.f)).add(b)}addChangeSubscriber(a){var b;let d=this.events;if(d?.change||this.changeSubscriber){let d=(b=this.events||(this.events={})).change||(b.change=new c.f);this.changeSubscriber&&(d.add(this.changeSubscriber),this.changeSubscriber=void 0),d.add(a)}else this.changeSubscriber=a}removeChangeSubscriber(a){this.changeSubscriber===a?this.changeSubscriber=void 0:this.events?.change?.remove(a),this.stopIfUnobserved()}stopIfUnobserved(){e.y.read(()=>{this.changeSubscriber||this.events?.change?.getSize()||this.stop()})}clearListeners(){for(let a in this.changeSubscriber=void 0,this.events)this.events[a].clear()}attach(a,b){this.passiveEffect=a,this.stopPassiveEffect=b}set(a){this.passiveEffect?this.passiveEffect(a,this.boundUpdateAndNotify||(this.boundUpdateAndNotify=a=>this.updateAndNotify(a))):this.updateAndNotify(a)}setWithVelocity(a,b,c){this.set(b),this.prev=void 0,this.prevFrameValue=a,this.prevUpdatedAt=this.updatedAt-c}jump(a,b=!0){b&&(this.updatedAt=d.f.now(),this.stop()),this.updateAndNotify(a),this.prev=a,this.prevUpdatedAt=this.prevFrameValue=void 0,this.stopPassiveEffect?.()}dirty(){let{current:a,changeSubscriber:b}=this;b?b(a):this.events?.change?.notify(a)}addDependent(a){(this.dependents||(this.dependents=new Set)).add(a)}removeDependent(a){this.dependents?.delete(a)}updateAndNotify(a){let b=d.f.now(),c=this.prev=this.current;if(this.updatedAt!==b&&(this.prevFrameValue=c,this.prevUpdatedAt=this.updatedAt),this.current=a,this.updatedAt=b,null===this.canTrackVelocity&&void 0!==a&&(this.canTrackVelocity=!isNaN(parseFloat(a))),a!==c&&(this.dirty(),this.dependents))for(let a of this.dependents)a.dirty()}get(){b?.push(this);let a=this.animation?.liveValue?.();return void 0===a?this.current:a}getCurrent(){return this.current}getPrevious(){return this.prev}getVelocity(){let a,b=d.f.now();if(!this.canTrackVelocity||void 0===this.prevFrameValue||b-this.updatedAt>30)return 0;let c=Math.min(this.updatedAt-this.prevUpdatedAt,30),{current:e,prevFrameValue:f}=this;return a="number"==typeof e&&"number"==typeof f?e-f:parseFloat(e)-parseFloat(f),c?1e3/c*a:0}start(a){return new Promise(b=>this.run(a,b))}run(a,b){let c;this.stop(),this.hasAnimated=!0;let d=!1;c=a(()=>{d=!0,this.events?.animationComplete?.notify(),this.animation===c&&(this.animation=void 0),b?.()}),d||(this.animation=c),this.events?.animationStart?.notify()}stop(){this.animation&&(this.animation.stop(),this.events?.animationCancel?.notify()),this.animation=void 0}isAnimating(){return!!this.animation}destroy(){this.dependents?.clear(),this.events?.destroy?.notify(),this.clearListeners(),this.stop(),this.stopPassiveEffect?.()}}a.s(["f",0,function(a,b){return new f(a,b)}],86427)}]);})()