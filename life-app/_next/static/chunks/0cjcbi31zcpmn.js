(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,12928,6999,a=>{var b=a.i(43476),c=a.i(71645);let d=`#version 300 es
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
}`,j=a=>{let b=parseInt(a.replace("#",""),16);return[(b>>16&255)/255,(b>>8&255)/255,(255&b)/255]};a.s(["f",0,function({lines:a,colors:e=["#0a45ff","#22d3ee","#e8321f","#ff8a1f"],spill:k=.16,linger:l=1,swirl:m=1,aberration:n=50,mark:o,outline:p="rgba(255,255,255,0.2)",className:q=""}){let r=(0,c.useRef)(null),s=(0,c.useRef)(null),t=(0,c.useRef)({colors:e,spill:k,linger:l,swirl:m,aberration:n,outline:p});(0,c.useEffect)(()=>{t.current={colors:e,spill:k,linger:l,swirl:m,aberration:n,outline:p}});let u=a.join("\n"),v=o?JSON.stringify(o):"";return(0,c.useEffect)(()=>{let a=r.current,b=s.current,c=matchMedia("(prefers-reduced-motion: reduce)").matches,e=b.getContext("webgl2",{premultipliedAlpha:!0,alpha:!0,antialias:!1});if(!e)return;let k=e.getExtension("EXT_color_buffer_float"),l=c||!k,m=u.split("\n"),n=v?JSON.parse(v):null,o=(a,b)=>{let c=e.createShader(a);return e.shaderSource(c,b),e.compileShader(c),e.getShaderParameter(c,e.COMPILE_STATUS)||console.warn("FluidType shader:",e.getShaderInfoLog(c)),c},p=o(e.VERTEX_SHADER,d),q=[p],w=a=>{let b=o(e.FRAGMENT_SHADER,a);q.push(b);let c=e.createProgram();e.attachShader(c,p),e.attachShader(c,b),e.bindAttribLocation(c,0,"aPos"),e.linkProgram(c);let d={},f=e.getProgramParameter(c,e.ACTIVE_UNIFORMS);for(let a=0;a<f;a++){let b=e.getActiveUniform(c,a).name;d[b]=e.getUniformLocation(c,b)}return{p:c,u:d}},x={copy:w(f),blur:w(g),paint:w(h),display:w(i)},y=e.createVertexArray();e.bindVertexArray(y);let z=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,z),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let A=[],B=(a,b)=>{let c=e.createTexture();e.bindTexture(e.TEXTURE_2D,c),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,a,b,0,e.RGBA,e.HALF_FLOAT,null);let d=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,d),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,c,0),e.viewport(0,0,a,b),e.clearColor(.5,.5,0,0),e.clear(e.COLOR_BUFFER_BIT);let f={tex:c,fbo:d,w:a,h:b};return A.push(f),f},C=()=>{A.forEach(a=>{e.deleteTexture(a.tex),e.deleteFramebuffer(a.fbo)}),A.length=0},D=0,E=0,F=1,G=null,H=null,I=null,J=null,K=e.createTexture(),L=a=>{a?(e.viewport(0,0,a.w,a.h),e.bindFramebuffer(e.FRAMEBUFFER,a.fbo)):(e.viewport(0,0,b.width,b.height),e.bindFramebuffer(e.FRAMEBUFFER,null)),e.drawArrays(e.TRIANGLES,0,3)},M=(a,b)=>(e.activeTexture(e.TEXTURE0+a),e.bindTexture(e.TEXTURE_2D,b.tex),a),N=()=>{let c=document.createElement("canvas");c.width=b.width,c.height=b.height;let d=c.getContext("2d"),f=getComputedStyle(a),g=f.fontFamily,h=f.fontWeight,i=parseFloat(f.letterSpacing)/parseFloat(f.fontSize)||0,j=a=>{d.font=`${h} ${a}px ${g}`,"letterSpacing"in d&&(d.letterSpacing=`${i*a}px`)},k=(a,b)=>{j(a);let c=d.measureText("H").actualBoundingBoxAscent;return d.measureText(m[b]).width+(n&&0===b?1.08*c+.2*a:0)},l=Math.max(...m.map((a,b)=>k(100,b))),o=Math.min(.92*c.width*100/Math.max(1,l),.86*c.height/(.86*m.length));j(o);let p=d.measureText("H").actualBoundingBoxAscent,q=.86*o,r=c.height/2-q*(m.length-1)/2;d.textAlign="left",d.textBaseline="alphabetic",d.fillStyle="rgb(255,0,0)",d.strokeStyle="rgb(255,0,0)",m.forEach((a,b)=>{let e=r+b*q,f=c.width/2-k(o,b)/2;if(j(o),n&&0===b){let a=1.08*p;d.save(),d.translate(f+a/2,e),d.scale(a/100,a/100),n.paths.forEach(a=>d.fill(new Path2D(a))),n.cut&&(d.globalCompositeOperation="destination-out",d.lineWidth=n.cutWidth??2.6,d.stroke(new Path2D(n.cut)),d.globalCompositeOperation="source-over",d.fill(new Path2D(n.cut))),d.restore(),f+=a+.2*o}d.fillText(a,f,e+p/2)}),e.bindTexture(e.TEXTURE_2D,K),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,c),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)},O={x:0,y:0},P={x:0,y:0},Q=!1,R=!0,S=0,T=[0,0,0,0],U=[0,0,0,0],V=[0,0],W=()=>{if(D=a.clientWidth,E=a.clientHeight,F=Math.min(1.5,window.devicePixelRatio||1),b.width=Math.max(1,Math.round(D*F)),b.height=Math.max(1,Math.round(E*F)),!l){C();let a=Math.max(16,Math.round(D/4)),b=Math.max(16,Math.round(E/4)),c=Math.max(8,Math.round(D/8)),d=Math.max(8,Math.round(E/8));G=B(a,b),H=B(a,b),I=B(c,d),J=B(c,d),V[0]=V[1]=0,R=!0}document.fonts.ready.then(()=>{ac||(N(),ah(!0))}),N()},X=document.createElement("canvas").getContext("2d"),Y=new Map,Z=0,$=performance.now(),_=!1,aa=!1,ab=0,ac=!1,ad=-1,ae=!1,af=performance.now(),ag=a=>{let c=Math.min(.05,Math.max(1/240,(a-$)/1e3));if($=a,!l){if(ad>=0&&!ae){let b=(a-ad)/2600;b<=1?(O.x=D*(.14+.72*b),O.y=E*(.5+.12*Math.sin(b*Math.PI*2.5)),Q||(P.x=O.x,P.y=O.y,Q=!0,R=!0),ab=a+3e3):(ad=-2,Q=!1)}a<ab&&(a=>{if(!G||!H||!I||!J)return;let{linger:b,swirl:c}=t.current,d=60*a,f=Math.hypot(O.x-P.x,O.y-P.y);S=f>.5?0:S+a;let g=70*Math.min(f/90,1);Q||(g=0),g=g/Math.max(1,E)*G.h;let h=Math.min(Math.max((S-.25)*2,0),1),i=1/Math.max(.2,b);T[0]=U[0],T[1]=U[1],T[2]=U[2],T[3]=U[3],U[0]=O.x/Math.max(1,D)*G.w,U[1]=(1-O.y/Math.max(1,E))*G.h,U[2]=g,U[3]=1,R&&Q&&(T[0]=U[0],T[1]=U[1],T[2]=U[2],T[3]=U[3],R=!1);let j=Math.pow(.8,d);V[0]=V[0]*j+(U[0]-T[0])*a*.8,V[1]=V[1]*j+(U[1]-T[1])*a*.8,P.x=O.x,P.y=O.y,[G,H]=[H,G],e.useProgram(x.paint.p);let k=x.paint.u;e.uniform1i(k.uPrev,M(0,H)),e.uniform1i(k.uLow,M(1,I)),e.uniform2f(k.uTexel,1/G.w,1/G.h),e.uniform4f(k.uFrom,T[0],T[1],T[2],T[3]),e.uniform4f(k.uTo,U[0],U[1],U[2],U[3]),e.uniform1f(k.uPush,22*c),e.uniform3f(k.uFade,Math.pow(.96-.06*h,d),Math.pow(.92-.1*h,d*i),Math.pow(.75-.1*h,d*i)),e.uniform2f(k.uVel,V[0],V[1]),L(G),e.useProgram(x.copy.p),e.uniform1i(x.copy.u.uTexture,M(0,G)),L(I),e.useProgram(x.blur.p);for(let a=0;a<2;a++)e.uniform1i(x.blur.u.uTexture,M(0,I)),e.uniform2f(x.blur.u.uDelta,1/I.w,0),L(J),e.uniform1i(x.blur.u.uTexture,M(0,J)),e.uniform2f(x.blur.u.uDelta,0,1/I.h),L(I)})(c)}(()=>{let{spill:a,outline:c,colors:d,aberration:f}=t.current;e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,b.width,b.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT);let g=x.display.u;e.useProgram(x.display.p),G?(e.uniform1i(g.uPaint,M(0,G)),e.uniform2f(g.uPaintTexel,1/G.w,1/G.h),I&&e.uniform1i(g.uLow,M(3,I))):e.uniform2f(g.uPaintTexel,4/Math.max(1,D),4/Math.max(1,E)),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,K),e.uniform1i(g.uMask,1),e.uniform2f(g.uMaskTexel,1/b.width,1/b.height),e.uniform1f(g.spill,a),e.uniform1f(g.uDisp,f/100*.2),e.uniform1f(g.uSeed,l?0:100*Math.random()),e.uniform1f(g.still,+!!l),e.uniform1f(g.uTime,l?2:(performance.now()-af)/1e3);let h=(a=>{if(Y.has(a))return Y.get(a);X.clearRect(0,0,1,1),X.fillStyle=a,X.fillRect(0,0,1,1);let b=X.getImageData(0,0,1,1).data,c=[b[0]/255,b[1]/255,b[2]/255,b[3]/255];return Y.set(a,c),c})(c);e.uniform3f(g.outline,h[0]*h[3],h[1]*h[3],h[2]*h[3]);let i=d.map(j);e.uniform3fv(g.c0,i[0]),e.uniform3fv(g.c1,i[1%i.length]),e.uniform3fv(g.c2,i[2%i.length]),e.uniform3fv(g.c3,i[3%i.length]),e.drawArrays(e.TRIANGLES,0,3),e.disable(e.BLEND)})(),aa&&!l?Z=requestAnimationFrame(ag):_=!1},ah=(a=!1)=>{_||(aa||a)&&(_=!0,$=performance.now(),Z=requestAnimationFrame(ag))},ai=new IntersectionObserver(([a])=>{(aa=a.isIntersecting)&&-1===ad&&!l&&(ad=performance.now()),ah()},{threshold:.25});ai.observe(a);let aj=b=>{let c=a.getBoundingClientRect();O.x=b.clientX-c.left,O.y=b.clientY-c.top,Q&&ae||(P.x=O.x,P.y=O.y,Q=!0,R=!0),ae=!0,ab=performance.now()+3e3,ah()},ak=()=>{ae=!1,Q=!1};a.addEventListener("pointermove",aj),a.addEventListener("pointerleave",ak);let al=0,am=new ResizeObserver(()=>{clearTimeout(al),al=window.setTimeout(()=>{W(),ah(!0)},100)});return am.observe(a),W(),()=>{ac=!0,cancelAnimationFrame(Z),clearTimeout(al),ai.disconnect(),am.disconnect(),a.removeEventListener("pointermove",aj),a.removeEventListener("pointerleave",ak),C(),e.deleteTexture(K),e.deleteBuffer(z),e.deleteVertexArray(y),Object.values(x).forEach(a=>e.deleteProgram(a.p)),q.forEach(a=>e.deleteShader(a))}},[u,v]),(0,b.jsxs)("div",{ref:r,className:`relative h-full w-full touch-pan-y ${q}`,children:[(0,b.jsx)("canvas",{ref:s,"aria-hidden":"true",className:"absolute inset-0 h-full w-full"}),(0,b.jsx)("h2",{className:"sr-only",children:a.join(" ")})]})}],12928),a.s(["f",0,["#ffffff","#9a9aa0","#d8d8dc","#5c5c61"]],6999)},4421,a=>{var b=a.i(71645);let c=a=>!!a&&"object"==typeof a&&!Array.isArray(a),d=a=>"string"==typeof a&&a.length>0&&a.length<=200,e=a=>"number"==typeof a&&Number.isFinite(a)&&1e12>Math.abs(a),f=a=>"string"==typeof a&&/^\d{4}-\d{2}-\d{2}$/.test(a),g=a=>void 0===a||"string"==typeof a,h=a=>Math.round(100*a)/100;function i(a,b){var i,j,k,l,m,n,o;if(!c(a)||1!==a.version)throw Error("Это не файл копии ayra");let p=b=>Array.isArray(a[b])?a[b].length:0,q={...b,...a,version:1,accounts:Array.isArray(i=a.accounts)?i.filter(a=>c(a)&&d(a.id)&&d(a.name)).map(a=>({...a,id:a.id,name:a.name,start:e(a.start)?h(a.start):0,video:e(a.video)?a.video:0,kind:["card","cash","savings","other"].includes(a.kind)?a.kind:void 0})):[],transactions:Array.isArray(j=a.transactions)?j.filter(a=>c(a)&&d(a.id)&&["expense","income","transfer"].includes(a.type)&&e(a.amount)&&a.amount>0&&f(a.date)&&"string"==typeof a.accountId&&"string"==typeof a.category&&g(a.note)&&g(a.toAccountId)&&g(a.goalId)).map(a=>({...a,amount:h(a.amount)})):[],recurring:Array.isArray(k=a.recurring)?k.filter(a=>c(a)&&d(a.id)&&d(a.name)&&["expense","income"].includes(a.type)&&e(a.amount)&&a.amount>0&&e(a.day)&&"string"==typeof a.accountId).map(a=>({...a,amount:h(a.amount),day:Math.min(31,Math.max(1,Math.round(a.day))),category:"string"==typeof a.category?a.category:"Другое",paid:Array.isArray(a.paid)?a.paid.filter(a=>"string"==typeof a):[],createdAt:f(a.createdAt)?a.createdAt:void 0})):[],savings:Array.isArray(l=a.savings)?l.filter(a=>c(a)&&d(a.id)&&d(a.name)&&e(a.target)).map(a=>({id:a.id,name:a.name,target:h(a.target),deadline:f(a.deadline)?a.deadline:void 0})):[],budgets:Array.isArray(m=a.budgets)?m.filter(a=>c(a)&&d(a.category)&&e(a.limit)&&a.limit>0):[],folders:(n=a.folders,o=b.folders,Array.isArray(n)?n.filter(a=>c(a)&&d(a.id)&&d(a.name)).map(a=>({...a,files:Array.isArray(a.files)?a.files.filter(a=>c(a)&&d(a.id)):[]})):o),currency:"string"==typeof a.currency&&a.currency.length<=6?a.currency:b.currency,dismissed:c(a.dismissed)?a.dismissed:void 0};q.accounts.length||(q.accounts=b.accounts);let r=p("accounts")-(Array.isArray(a.accounts)?q.accounts.length:0)+p("transactions")-q.transactions.length+p("recurring")-q.recurring.length+p("savings")-q.savings.length+p("budgets")-q.budgets.length;return{state:q,report:{transactions:q.transactions.length,dropped:Math.max(0,r)}}}let j={version:1,goals:[],tasks:[],habits:[],profile:{sex:"m",waterGoal:2e3,stepsGoal:1e4,sleepGoal:8},weights:[],measures:[],sleep:[],water:{},steps:{},accounts:[{id:"cash",name:"Наличные",start:0,video:2},{id:"card",name:"Карта",start:0,video:0}],transactions:[],budgets:[],recurring:[],savings:[],folders:[{id:"docs",name:"Документы",art:"aurora",seed:3,files:[]},{id:"receipts",name:"Чеки",art:"ember",seed:11,files:[]},{id:"misc",name:"Договоры",art:"verdant",seed:7,files:[]}],currency:"₽"},k="ayra-life-v1",l=j,m=!1,n=new Set;function o(){if(!m){m=!0;try{let a=localStorage.getItem(k);if(a){let{state:b,report:c}=i(JSON.parse(a),j);l=b,c.dropped&&localStorage.setItem(`${k}-raw-${Date.now()}`,a)}}catch{}}}function p(a){n.add(a);let b=a=>{if(a.key===k&&a.newValue)try{l=i(JSON.parse(a.newValue),j).state,n.forEach(a=>a())}catch{}};return window.addEventListener("storage",b),()=>{n.delete(a),window.removeEventListener("storage",b)}}function q(){return o(),l}let r=()=>j;function s(a){o(),l=a(l);try{localStorage.setItem(k,JSON.stringify(l))}catch{}n.forEach(a=>a())}let t="ayra-life-before-import";a.s(["F",0,["Продукты","Кафе","Транспорт","Жильё","Связь","Здоровье","Одежда","Развлечения","Подписки","Образование","Красота","Подарки","Другое"],"I",0,function(a){let{state:b,report:c}=i(JSON.parse(a),j);try{localStorage.setItem(t,JSON.stringify(l))}catch{}return s(()=>b),c},"K",0,["Зарплата","Подработка","Подарки","Кэшбэк","Проценты","Другое"],"L",0,function(){return(0,b.useSyncExternalStore)(p,()=>!0,()=>!1)},"Z",0,function(){return(0,b.useSyncExternalStore)(p,q,r)},"j",0,function(){let a=localStorage.getItem(t);if(!a)return!1;let{state:b}=i(JSON.parse(a),j);return s(()=>b),localStorage.removeItem(t),!0},"k",0,s,"r",0,function(){return o(),JSON.stringify(l,null,2)},"s",0,()=>{try{return!!localStorage.getItem(t)}catch{return!1}}],4421)},56420,a=>{var b=a.i(71645);let c=(...a)=>{let b=new Set;for(let c of a)if("string"==typeof c)for(let a of c.split(/\s+/))a&&b.add(a);return[...b].join(" ")},d={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"},e=(0,b.createContext)({}),f=(0,b.forwardRef)(({color:a,size:f,width:g,height:h,strokeWidth:i,absoluteStrokeWidth:j,nonScalingStroke:k,className:l="",children:m,iconNode:n=[],icon:o={node:n,aliases:[],size:24},...p},q)=>{let{size:r=24,strokeWidth:s=2,absoluteStrokeWidth:t=!1,nonScalingStroke:u=!1,color:v="currentColor",className:w=""}=(0,b.useContext)(e)??{},x=(a=>{if(null==a||"object"!=typeof a)return!1;for(let b in a)if(Object.prototype.hasOwnProperty.call(a,b)&&(b.startsWith("aria-")||"role"===b||"title"===b)&&null!=a[b])return!0;return!1})(p),[y,z,A=[]]=function(a,b={}){return function(a,b={}){let e=b.attributeNames??{},f=a=>e[a]??a,g=a.size??a.width??d.width,h=a.size??a.height??d.height,i=a.aliases?.filter(a=>"string"==typeof a&&""!==a.trim()).map(a=>`lucide-${a}`)??[],j=[...a.name?[`lucide-${a.name}`]:[],...i],k=b.className?.split(" ").filter(Boolean)??[],l=!1===b.includeDefaultClasses?c(...k):c("lucide",...j,...k),m=b.strokeWidth??d["stroke-width"];if(b.absoluteStrokeWidth){let c=Number(m)*Number(a.size??a.width??d.width)/Number(b.size??b.width??d.width);Number.isFinite(c)&&(m=c)}return["svg",{...Object.entries(d).reduce((a,[b,c])=>(a[f(b)]=c,a),{}),..."color"in b&&b.color&&{[f("stroke")]:b.color},..."size"in b&&null!=b.size&&{[f("width")]:b.size,[f("height")]:b.size},..."width"in b&&null!=b.width&&{[f("width")]:b.width},..."height"in b&&null!=b.height&&{[f("height")]:b.height},[f("stroke-width")]:m,...l&&{[f("class")]:l},[f("viewBox")]:`0 0 ${g} ${h}`,...!1===b.hasA11yProp?{[f("aria-hidden")]:"true"}:{},..."attributes"in b&&b.attributes},a.node.map(a=>{let[c,d,e]=a,g=b.nonScalingStroke?{[f("vector-effect")]:"non-scaling-stroke",...d}:d;return e?[c,g,e]:[c,g]})]}(a,{...b,attributeNames:{...b.attributeNames,class:"className","stroke-width":"strokeWidth","stroke-linecap":"strokeLinecap","stroke-linejoin":"strokeLinejoin","vector-effect":"vectorEffect"}})}(o,{color:a??v,width:g??f??r,height:h??f??r,strokeWidth:i??s,absoluteStrokeWidth:j??t,nonScalingStroke:k??u,className:c(w,l),hasA11yProp:x,attributes:p});return(0,b.createElement)(y,{ref:q,...z},[...A.map(([a,c])=>(0,b.createElement)(a,c)),...Array.isArray(m)?m:[m]])});a.s(["f",0,function(a,c=[],d=[]){let e,g="string"==typeof a?function(a,b,c=[]){if(null==b)throw Error("[lucide]: iconNode is required when icon name is used");return{name:(a.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g)??[]).join("-").toLowerCase(),size:24,node:b,...c.length>0?{aliases:c}:{}}}(a,c,d):a,h=(0,b.forwardRef)(({className:a,...c},d)=>(0,b.createElement)(f,{ref:d,icon:g,className:a,...c}));return g.name&&(h.displayName=(e=(a=>{let b="",c=!1;for(let d of a){if("-"===d||"_"===d||d<=" "){c=b.length>0;continue}0===b.length?b+=d.toLowerCase():b+=c?d.toUpperCase():d,c=!1}return b})(g.name)).charAt(0).toUpperCase()+e.slice(1)),h}],56420)},26909,a=>{var b=a.i(56420);let c={name:"arrow-left-right",size:24,node:[["path",{d:"M8 3 4 7l4 4",key:"9rb6wj"}],["path",{d:"M4 7h16",key:"6tx8e3"}],["path",{d:"m16 21 4-4-4-4",key:"siv7j2"}],["path",{d:"M20 17H4",key:"h6l3hr"}]]};c.node;let d=(0,b.f)(c);a.s(["f",0,d],26909)},49817,a=>{var b=a.i(56420);let c={name:"house",size:24,node:[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"r6nss1"}]],aliases:["home"]};c.node;let d=(0,b.f)(c);a.s(["f",0,d],49817)},22016,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0});var d={default:function(){return r},useLinkStatus:function(){return t}};for(var e in d)Object.defineProperty(c,e,{enumerable:!0,get:d[e]});let f=a.r(90809),g=a.r(43476),h=f._(a.r(71645)),i=a.r(95057),j=a.r(8372),k=a.r(18581),l=a.r(18967),m=a.r(5550),n=a.r(88540),o=a.r(91949),p=a.r(73668),q=a.r(9396);function r(b){var c;let d,e,f,r,[t,u]=(0,h.useOptimistic)(o.IDLE_LINK_STATUS),v=(0,h.useRef)(null),{href:w,as:x,children:y,prefetch:z=null,passHref:A,replace:B,shallow:C,scroll:D,onClick:E,onMouseEnter:F,onTouchStart:G,legacyBehavior:H=!1,onNavigate:I,transitionTypes:J,ref:K,unstable_dynamicOnHover:L,...M}=b;d=y,H&&("string"==typeof d||"number"==typeof d)&&(d=(0,g.jsx)("a",{children:d}));let N=h.default.useContext(j.AppRouterContext),O=!1!==z;switch(z){case!0:case"prefetch":e=q.AppStage.Prefetch;break;case"navigation":e=q.AppStage.Navigation;break;default:e=q.AppStage.Shell}let P="string"==typeof(c=x||w)?c:(0,i.formatUrl)(c);if(H){if(d?.$$typeof===Symbol.for("react.lazy"))throw Error("`<Link legacyBehavior>` received a direct child that is either a Server Component, or JSX that was loaded with React.lazy(). This is not supported. Either remove legacyBehavior, or make the direct child a Client Component that renders the Link's `<a>` tag.");f=h.default.Children.only(d)}let Q=H?f&&"object"==typeof f&&f.ref:K,R,S=h.default.useCallback(a=>(null!==N&&(v.current=(0,o.mountLinkInstance)(a,P,N,e,O,u,R)),()=>{v.current&&((0,o.unmountLinkForCurrentNavigation)(v.current),v.current=null),(0,o.unmountPrefetchableInstance)(a)}),[O,P,N,e,u,R]),T={ref:(0,k.useMergedRef)(S,Q),onClick(b){H||"function"!=typeof E||E(b),H&&f.props&&"function"==typeof f.props.onClick&&f.props.onClick(b),!N||b.defaultPrevented||function(b,c,d,e,f,g,h,i="none"){if("u">typeof window){let j,{nodeName:k}=b.currentTarget;if("A"===k.toUpperCase()&&((j=b.currentTarget.getAttribute("target"))&&"_self"!==j||b.metaKey||b.ctrlKey||b.shiftKey||b.altKey||b.nativeEvent&&2===b.nativeEvent.which)||b.currentTarget.hasAttribute("download"))return;if(!(0,p.isLocalURL)(c)){e&&(b.preventDefault(),location.replace(c));return}if(b.preventDefault(),g){let a=!1;if(g({preventDefault:()=>{a=!0}}),a)return}let{navigate:l}=a.r(32916);l(c,e?"replace":"push",!1===f?n.ScrollBehavior.NoScroll:n.ScrollBehavior.Default,d.current,h,i)}}(b,P,v,B,D,I,J,!1===z?"none":!0===z||"prefetch"===z||"navigation"===z?"full":"auto")},onMouseEnter(a){H||"function"!=typeof F||F(a),H&&f.props&&"function"==typeof f.props.onMouseEnter&&f.props.onMouseEnter(a),N&&O&&(0,o.onNavigationIntent)(a.currentTarget,!0===L)},onTouchStart:function(a){H||"function"!=typeof G||G(a),H&&f.props&&"function"==typeof f.props.onTouchStart&&f.props.onTouchStart(a),N&&O&&(0,o.onNavigationIntent)(a.currentTarget,!0===L)}};return(0,l.isAbsoluteUrl)(P)?T.href=P:H&&!A&&("a"!==f.type||"href"in f.props)||(T.href=(0,m.addBasePath)(P)),r=H?h.default.cloneElement(f,T):(0,g.jsx)("a",{...M,...T,children:d}),(0,g.jsx)(s.Provider,{value:t,children:r})}let s=(0,h.createContext)(o.IDLE_LINK_STATUS),t=()=>(0,h.useContext)(s);("function"==typeof c.default||"object"==typeof c.default&&null!==c.default)&&void 0===c.default.__esModule&&(Object.defineProperty(c.default,"__esModule",{value:!0}),Object.assign(c.default,c),b.exports=c.default)},18581,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0}),Object.defineProperty(c,"useMergedRef",{enumerable:!0,get:function(){return e}});let d=a.r(71645);function e(a,b){let c=(0,d.useRef)(null),e=(0,d.useRef)(null);return(0,d.useCallback)(d=>{if(null===d){let a=c.current;a&&(c.current=null,a());let b=e.current;b&&(e.current=null,b())}else a&&(c.current=f(a,d)),b&&(e.current=f(b,d))},[a,b])}function f(a,b){if("function"!=typeof a)return a.current=b,()=>{a.current=null};{let c=a(b);return"function"==typeof c?c:()=>a(null)}}("function"==typeof c.default||"object"==typeof c.default&&null!==c.default)&&void 0===c.default.__esModule&&(Object.defineProperty(c.default,"__esModule",{value:!0}),Object.assign(c.default,c),b.exports=c.default)},95057,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0});var d={formatUrl:function(){return h},formatWithValidation:function(){return j},urlObjectKeys:function(){return i}};for(var e in d)Object.defineProperty(c,e,{enumerable:!0,get:d[e]});let f=a.r(90809)._(a.r(98183)),g=/https?|ftp|gopher|file/;function h(a){let{auth:b,hostname:c}=a,d=a.protocol||"",e=a.pathname||"",h=a.hash||"",i=a.query||"",j=!1;b=b?encodeURIComponent(b).replace(/%3A/i,":")+"@":"",a.host?j=b+a.host:c&&(j=b+(~c.indexOf(":")?`[${c}]`:c),a.port&&(j+=":"+a.port)),i&&"object"==typeof i&&(i=String(f.urlQueryToSearchParams(i)));let k=a.search||i&&`?${i}`||"";return d&&!d.endsWith(":")&&(d+=":"),a.slashes||(!d||g.test(d))&&!1!==j?(j="//"+(j||""),e&&"/"!==e[0]&&(e="/"+e)):j||(j=""),h&&"#"!==h[0]&&(h="#"+h),k&&"?"!==k[0]&&(k="?"+k),e=e.replace(/[?#]/g,encodeURIComponent),k=k.replace("#","%23"),`${d}${j}${e}${k}${h}`}let i=["auth","hash","host","hostname","href","path","pathname","port","protocol","query","search","slashes"];function j(a){return h(a)}},73668,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0}),Object.defineProperty(c,"isLocalURL",{enumerable:!0,get:function(){return f}});let d=a.r(18967),e=a.r(52817);function f(a){if(!(0,d.isAbsoluteUrl)(a))return!0;try{let b=(0,d.getLocationOrigin)(),c=new URL(a,b);return c.origin===b&&(0,e.hasBasePath)(c.pathname)}catch(a){return!1}}},18967,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0});var d={DecodeError:function(){return q},MiddlewareNotFoundError:function(){return u},MissingStaticPage:function(){return t},NormalizeError:function(){return r},PageNotFoundError:function(){return s},SP:function(){return o},ST:function(){return p},WEB_VITALS:function(){return f},execOnce:function(){return g},getDisplayName:function(){return l},getLocationOrigin:function(){return j},getURL:function(){return k},isAbsoluteUrl:function(){return i},isResSent:function(){return m},loadGetInitialProps:function(){return async function a(b,c){let d=c.res||c.ctx&&c.ctx.res;if(!b.getInitialProps)return c.ctx&&c.Component?{pageProps:await a(c.Component,c.ctx)}:{};let e=await b.getInitialProps(c);if(d&&m(d))return e;if(!e)throw Error(`"${l(b)}.getInitialProps()" should resolve to an object. But found "${e}" instead.`);return e}},normalizeRepeatedSlashes:function(){return n},stringifyError:function(){return v}};for(var e in d)Object.defineProperty(c,e,{enumerable:!0,get:d[e]});let f=["CLS","FCP","INP","LCP","TTFB"];function g(a){let b,c=!1;return(...d)=>(c||(c=!0,b=a(...d)),b)}let h=/^[a-zA-Z][a-zA-Z\d+\-.]*?:/,i=a=>{let b=a.charCodeAt(0);return!!(b>=65&&b<=90||b>=97&&b<=122)&&h.test(a)};function j(){let{protocol:a,hostname:b,port:c}=window.location;return`${a}//${b}${c?":"+c:""}`}function k(){let{href:a}=window.location,b=j();return a.substring(b.length)}function l(a){return"string"==typeof a?a:a.displayName||a.name||"Unknown"}function m(a){return a.finished||a.headersSent}function n(a){let b=a.split("?");return b[0].replace(/\\/g,"/").replace(/\/\/+/g,"/")+(b[1]?`?${b.slice(1).join("?")}`:"")}let o="u">typeof performance,p=o&&["mark","measure","getEntriesByName"].every(a=>"function"==typeof performance[a]);class q extends Error{}class r extends Error{}class s extends Error{constructor(a){super(),this.code="ENOENT",this.name="PageNotFoundError",this.message=`Cannot find module for page: ${a}`}}class t extends Error{constructor(a,b){super(),this.message=`Failed to load static file for page: ${a} ${b}`}}class u extends Error{constructor(){super(),this.code="ENOENT",this.message="Cannot find the middleware module"}}function v(a){return JSON.stringify({message:a.message,stack:a.stack})}}]);})()