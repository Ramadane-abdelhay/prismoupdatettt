import { sampleOutline, type Point } from "../../lib/star";

// One WebGL canvas draws every 3D part of the home page: the glass star, the
// star-shaped tunnel inside it, and the particles that become a brand.
// Everything is generated from the logo outline, so there are no models to download.

export type StageState = {
  time: number;
  /** 0 = dark theme, 1 = light theme */
  light: number;
  star: {
    x: number; // center, in CSS px
    y: number;
    size: number; // in CSS px
    alpha: number;
    angle: [number, number, number];
    /** Colour lit inside each quarter of the glass, 0 to 1. */
    fill?: [number, number, number, number];
  } | null;
  tunnel: {
    x: number;
    y: number;
    travel: number;
    alpha: number;
    tint: [number, number, number];
    tintAmount: number;
    /** 1 = clear the bright middle so words can be read there. */
    clear: number;
    /** Only show the tunnel through the star, like a window. */
    masked: boolean;
  } | null;
  particles: {
    x: number;
    y: number;
    size: number;
    phase: number;
    gather: number;
    alpha: number;
  } | null;
};

const SPECTRUM = `
vec3 spectrum(float t){
  return .56+.44*cos(6.28318*(t+vec3(0.,.67,.33)));
}`;

const starVertex = `#version 300 es
in vec3 position;
in vec3 normal;
uniform vec3 angle;
uniform vec2 scale;
uniform vec2 center;
out vec3 point;
out vec3 surface;
out vec2 place;
void main(){
  place=position.xy;
  vec3 c=cos(angle), s=sin(angle);
  mat3 spin=mat3(c.z,s.z,0, -s.z,c.z,0, 0,0,1)
    * mat3(c.y,0,-s.y, 0,1,0, s.y,0,c.y)
    * mat3(1,0,0, 0,c.x,s.x, 0,-s.x,c.x);
  point=spin*position;
  surface=spin*normalize(normal+vec3(position.xy*.085*abs(normal.z),0.));
  float w=1.-point.z*.24;
  gl_Position=vec4(point.xy*.81*scale+center*w,-point.z*.25,w);
}`;

const starFragment = `#version 300 es
precision highp float;
in vec3 point;
in vec3 surface;
in vec2 place;
uniform vec4 fill;
uniform float light;
uniform float alpha;
out vec4 pixel;

float panel(float x, float width, float soft) {
  return 1.-smoothstep(width,width+soft,abs(x));
}
void main(){
  vec3 view=normalize(vec3(0,0,4.17)-point);
  vec3 n=normalize(surface);
  if(dot(view,n)<0.) n=-n;
  vec3 r=reflect(-view,n);
  float edge=pow(1.-abs(dot(n,view)),3.);
  float u=r.x+.48*r.y+.32*point.x;
  float v=r.y-.35*r.x+.22*point.y;
  float key=panel(u+.68,.045,.15);
  float strip=panel(v-.59,.014,.04);
  float rim=panel(u-.6,.08,.32);
  float shine=key*.48+strip*.53+rim*.32+edge*.62;
  vec3 base=mix(vec3(.045,.065,.10),vec3(.27,.36,.48),light);
  vec3 tint=mix(vec3(.27,.44,.74),vec3(.94,.99,1.),.5+.5*r.y);
  vec3 color=base+tint*(.15+.24*r.y+.12*r.x);
  color+=vec3(.91,.96,1.)*shine;
  float band=point.y+.16*r.y+.14*point.x;
  vec3 dispersion=.5+.5*cos(7.*band+vec3(0.,2.1,4.2));
  color+=dispersion*exp(-5.*abs(band))*smoothstep(-.4,.82,point.x)*.85;
  color+=vec3(.82,.92,1.)*exp(-6.*length(point.xy+vec2(.76,0.)));
  float a=.34+.42*abs(r.x)+shine;
  if(!gl_FrontFacing) {
    color=mix(color,vec3(.12,.21,.34),.29);
    a=.52+shine;
  }
  vec2 q=smoothstep(-.45,.45,place);
  vec4 part=vec4((1.-q.x)*q.y,q.x*q.y,q.x*(1.-q.y),(1.-q.x)*(1.-q.y))*fill;
  float lit=part.x+part.y+part.z+part.w;
  if(lit>.001) {
    vec3 ink=(part.x*vec3(.30,.78,1.)+part.y*vec3(1.,.27,.64)
      +part.z*vec3(1.,.76,.16)+part.w*vec3(.54,.38,1.))/lit;
    vec3 glass=ink*(.62+.3*r.y+.2*r.x)+ink*shine*.5+vec3(shine*.55);
    color=mix(color,glass,.86*lit);
    a=mix(a,max(a,.8),lit);
  }
  pixel=vec4(color,min(a,1.)*alpha);
}`;

const RINGS = 26;
const tunnelVertex = `#version 300 es
in vec3 position; // xy = outline, z = inner or outer edge
uniform vec2 unit;
uniform vec2 center;
uniform float travel;
uniform float light;
uniform float tintAmount;
uniform float clear;
uniform vec3 tint;
out vec4 color;
${SPECTRUM}
void main(){
  float id=float(gl_InstanceID);
  float depth=mod(id*.62-travel,${(RINGS * 0.62).toFixed(2)})+.18;
  float turn=depth*.11+travel*.05;
  float c=cos(turn), s=sin(turn);
  // Widen far rings a little so they never thin out below a pixel and flicker.
  float width=(.012+.005*depth)*(mod(id,4.)<.5?1.9:1.);
  vec2 p=mat2(c,s,-s,c)*position.xy*(1.-position.z*width)*1.55;
  gl_Position=vec4(p*unit/depth+center,0.,1.);
  vec3 hue=spectrum(id*.077);
  hue=mix(hue,tint*1.25,tintAmount*(mod(id,3.)<.5?.35:.85));
  hue=mix(hue,hue*.72,light);
  float fog=smoothstep(${(RINGS * 0.62).toFixed(2)},3.,depth)*smoothstep(.2,.8,depth);
  fog*=1.-clear*(.35+.6*smoothstep(1.4,3.4,depth));
  hue=mix(hue,vec3(dot(hue,vec3(.33))),.18);
  color=vec4(hue,fog*(mod(id,4.)<.5?.7:.36));
}`;

const flatFragment = `#version 300 es
precision mediump float;
in vec4 color;
uniform float alpha;
out vec4 pixel;
void main(){ pixel=vec4(color.rgb,color.a*alpha); }`;

const glowVertex = `#version 300 es
in vec2 position;
out vec2 at;
void main(){ at=position; gl_Position=vec4(position,0.,1.); }`;

const glowFragment = `#version 300 es
precision mediump float;
in vec2 at;
uniform vec2 unit;
uniform vec2 center;
uniform vec3 tint;
uniform float alpha;
uniform float clear;
out vec4 pixel;
void main(){
  float d=length((at-center)/unit);
  float core=exp(-d*d*38.)*(1.-clear);
  float halo=exp(-d*d*1.5)*.42;
  pixel=vec4(mix(tint,vec3(1.),core*.8),(core*.75+halo)*alpha);
}`;

const particleVertex = `#version 300 es
in vec3 a0;
in vec3 a1;
in vec3 a2;
in vec3 a3;
in vec3 a4;
in vec4 scatter; // xyz = start position, w = random
uniform vec2 unit;
uniform vec2 center;
uniform float phase;
uniform float gather;
uniform float time;
uniform float light;
uniform float dotSize;
out vec4 color;
${SPECTRUM}
vec3 shape(int i){
  return i<=0?a0:i==1?a1:i==2?a2:i==3?a3:a4;
}
void main(){
  float seed=scatter.w;
  int from=int(floor(phase));
  float t=smoothstep(seed*.45,seed*.45+.55,fract(phase));
  vec3 p=mix(shape(from),shape(min(from+1,4)),t);
  // Loosen the flight between shapes into a small arc.
  p+=scatter.yzx*.1*sin(t*3.1416);
  float signal=1.-clamp(phase,0.,1.);
  float meaning=1.-clamp(abs(phase-1.),0.,1.);
  float world=clamp(phase-3.,0.,1.);
  float r=length(p.xy);
  p*=1.+signal*.35*sin(time*2.4)+meaning*.07*sin(r*11.-time*3.);
  p=mix(scatter.xyz,p,smoothstep(seed*.4,seed*.4+.6,gather));
  float yaw=.3*sin(time*.5)*(1.-signal)*(1.-world)+world*time*.28;
  float c=cos(yaw), s=sin(yaw);
  p.xz=mat2(c,s,-s,c)*p.xz;
  float w=1.-p.z*.32;
  gl_Position=vec4(p.xy*unit+center*w,0.,w);
  gl_PointSize=dotSize*(1.+seed*1.3)/w;
  vec3 plain=mix(vec3(.93,.97,1.),vec3(.10,.13,.22),light);
  vec3 hue=spectrum(p.y*.42+p.x*.18+.1);
  hue=mix(hue,hue*.68,light);
  color=vec4(mix(plain,hue,smoothstep(.6,3.6,phase)*.9),(.5+.5*seed)*mix(1.,clamp(.55+p.z*.6,.12,1.),world));
}`;

const particleFragment = `#version 300 es
precision mediump float;
in vec4 color;
uniform float alpha;
out vec4 pixel;
void main(){
  float d=length(gl_PointCoord-.5);
  pixel=vec4(color.rgb,color.a*alpha*smoothstep(.5,.18,d));
}`;

// Join concentric rings along the outline, rounding both shoulders between the
// faces and the sidewall.
function starMesh(points: Point[]) {
  const count = points.length;
  const vertices: number[] = [];
  const rings = [
    [0, 0.2, 0, 1],
    [0.93, 0.2, 0, 1],
    [0.966, 0.193, 0.35, 0.94],
    [0.99, 0.174, 0.7, 0.7],
    [1, 0.14, 1, 0],
    [1, -0.14, 1, 0],
    [0.99, -0.174, 0.7, -0.7],
    [0.966, -0.193, 0.35, -0.94],
    [0.93, -0.2, 0, -1],
    [0, -0.2, 0, -1],
  ];
  const rows = rings.map(([scale, z, side, front]) =>
    points.map(([x, y], i) => {
      const prev = points[(i + count - 1) % count];
      const next = points[(i + 1) % count];
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const k = side / Math.hypot(dx, dy);
      return [x * scale, y * scale, z, -dy * k, dx * k, front];
    }),
  );
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1];
    const b = rows[j];
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count;
      vertices.push(...a[i], ...b[i], ...b[next], ...a[i], ...b[next], ...a[next]);
    }
  }
  return new Float32Array(vertices);
}

function ringMesh(points: Point[]) {
  const vertices: number[] = [];
  for (let i = 0; i <= points.length; i++) {
    const [x, y] = points[i % points.length];
    vertices.push(x, y, 0, x, y, 1);
  }
  return new Float32Array(vertices);
}

function random(index: number) {
  const value = Math.sin((index + 1) * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

// Five formations: a pulse, its ripples, the mark, a system of marks, a world.
function particleMesh(points: Point[], count: number) {
  const outline = (t: number) => points[Math.floor((t % 1) * points.length)];
  const data: number[] = [];
  const grid = 5;
  const perStar = Math.ceil(count / (grid * grid));
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const r1 = random(i * 3);
    const r2 = random(i * 3 + 1);
    const r3 = random(i * 3 + 2);
    const turn = r1 * Math.PI * 2;

    const pulse = 0.17 * r2 ** 1.6;
    data.push(Math.cos(turn) * pulse, Math.sin(turn) * pulse, 0);

    const ripple = 0.16 + 0.17 * (i % 6);
    data.push(Math.cos(turn) * ripple, Math.sin(turn) * ripple, 0.12 * (r3 - 0.5));

    const [sx, sy] = outline(t * 3);
    const layer = i % 10 < 7 ? 0.97 + 0.03 * r2 : 0.55;
    data.push(sx * layer, sy * layer, 0.1 * (r3 - 0.5));

    const cell = i % (grid * grid);
    const [gx, gy] = outline(Math.floor(i / (grid * grid)) / perStar);
    data.push(
      ((cell % grid) - 2) * 0.43 + gx * 0.17,
      (Math.floor(cell / grid) - 2) * 0.43 + gy * 0.17,
      0,
    );

    const lat = 1 - 2 * ((i + 0.5) / count);
    const round = Math.sqrt(1 - lat * lat);
    const golden = i * 2.39996;
    data.push(Math.cos(golden) * round * 0.95, lat * 0.95, Math.sin(golden) * round * 0.95);

    const far = 1.4 + r2 * 1.8;
    data.push(Math.cos(turn) * far, Math.sin(turn) * far, r3 * 1.6 - 0.8, r3);
  }
  return new Float32Array(data);
}

export function createStage(canvas: HTMLCanvasElement, path: SVGPathElement, small: boolean, starOnly = false) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    stencil: true,
    depth: false,
    powerPreference: "low-power",
  });
  if (!context) return null;
  const gl = context;

  function build(vertex: string, fragment: string, data: Float32Array, layout: [string, number][]) {
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const shaders = gl.getAttachedShaders(program) ?? [];
      throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join("\n") || "WebGL link failed");
    }
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = layout.reduce((sum, [, size]) => sum + size, 0);
    let offset = 0;
    for (const [name, size] of layout) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
      offset += size;
    }
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      count: data.length / stride,
      use() {
        gl.useProgram(program);
        gl.bindVertexArray(array);
      },
      set(name: string, ...v: number[]) {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
        const at = cache.get(name)!;
        if (v.length === 1) gl.uniform1f(at, v[0]);
        else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
        else if (v.length === 3) gl.uniform3f(at, v[0], v[1], v[2]);
        else gl.uniform4f(at, v[0], v[1], v[2], v[3]);
      },
    };
  }

  const fine = sampleOutline(path, 480);
  const coarse = fine.filter((_, i) => i % 3 === 0);
  const star = build(starVertex, starFragment, starMesh(fine), [
    ["position", 3],
    ["normal", 3],
  ]);
  const tunnel = starOnly ? null : build(tunnelVertex, flatFragment, ringMesh(coarse), [["position", 3]]);
  const glow = starOnly ? null : build(glowVertex, glowFragment, new Float32Array([-1, -1, 3, -1, -1, 3]), [
    ["position", 2],
  ]);
  const particles = starOnly ? null : build(
    particleVertex,
    particleFragment,
    particleMesh(fine, small ? 1100 : 2000),
    [
      ["a0", 3],
      ["a1", 3],
      ["a2", 3],
      ["a3", 3],
      ["a4", 3],
      ["scatter", 4],
    ],
  );

  gl.frontFace(gl.CW);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let width = 1;
  let height = 1;
  let ratio = 1;

  return {
    resize(quality: number) {
      width = canvas.clientWidth || 1;
      height = canvas.clientHeight || 1;
      ratio = Math.min(devicePixelRatio || 1, small ? 1.6 : 2) * quality;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    render(state: StageState) {
      const clip = (x: number, y: number): [number, number] => [
        (x / width) * 2 - 1,
        1 - (y / height) * 2,
      ];
      gl.stencilMask(0xff);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

      const s = state.star;
      if (s) {
        star.use();
        star.set("angle", ...s.angle);
        star.set("light", state.light);
        star.set("scale", s.size / width, s.size / height);
        star.set("center", ...clip(s.x, s.y));
        star.set("alpha", s.alpha);
        star.set("fill", ...(s.fill ?? [0, 0, 0, 0]));
      }

      const t = state.tunnel;
      if (t && tunnel && glow && t.alpha > 0.003) {
        const masked = t.masked && s;
        if (masked) {
          gl.enable(gl.STENCIL_TEST);
          gl.stencilFunc(gl.ALWAYS, 1, 0xff);
          gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
          gl.colorMask(false, false, false, false);
          gl.drawArrays(gl.TRIANGLES, 0, star.count);
          gl.colorMask(true, true, true, true);
          gl.stencilFunc(gl.EQUAL, 1, 0xff);
          gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        }
        const span = Math.sqrt(width * height);
        for (const layer of [glow, tunnel]) {
          layer.use();
          layer.set("unit", span / width, span / height);
          layer.set("center", ...clip(t.x, t.y));
          layer.set("tint", ...t.tint);
          layer.set("clear", t.clear);
          layer.set("alpha", layer === glow ? t.alpha * (state.light ? 0.6 : 0.8) : t.alpha);
        }
        glow.use();
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        tunnel.use();
        tunnel.set("travel", t.travel);
        tunnel.set("light", state.light);
        tunnel.set("tintAmount", t.tintAmount);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, tunnel.count, RINGS);
        if (masked) gl.disable(gl.STENCIL_TEST);
      }

      if (s && s.alpha > 0.003) {
        star.use();
        gl.enable(gl.CULL_FACE);
        for (const side of [gl.FRONT, gl.BACK]) {
          gl.cullFace(side);
          gl.drawArrays(gl.TRIANGLES, 0, star.count);
        }
        gl.disable(gl.CULL_FACE);
      }

      const p = state.particles;
      if (p && particles && p.alpha > 0.003) {
        particles.use();
        particles.set("unit", p.size / width, p.size / height);
        particles.set("center", ...clip(p.x, p.y));
        particles.set("phase", p.phase);
        particles.set("gather", p.gather);
        particles.set("time", state.time);
        particles.set("light", state.light);
        particles.set("dotSize", (small ? 2 : 2.4) * ratio);
        particles.set("alpha", p.alpha);
        gl.drawArrays(gl.POINTS, 0, particles.count);
      }
    },
    clear() {
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
  };
}
