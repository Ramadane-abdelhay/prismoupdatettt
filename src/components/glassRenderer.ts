const vertex = `#version 300 es
in vec3 position;
in vec3 normal;
uniform vec3 angle;
out vec3 point;
out vec3 surface;
void main(){
  vec3 c=cos(angle), s=sin(angle);
  mat3 spin=mat3(c.z,s.z,0, -s.z,c.z,0, 0,0,1)
    * mat3(c.y,0,-s.y, 0,1,0, s.y,0,c.y)
    * mat3(1,0,0, 0,c.x,s.x, 0,-s.x,c.x);
  point=spin*position;
  surface=spin*normalize(normal+vec3(position.xy*.085*abs(normal.z),0.));
  float w=1.-point.z*.24;
  gl_Position=vec4(point.xy*.81,-point.z*.25,w);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 point;
in vec3 surface;
uniform float light;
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
  float alpha=.34+.42*abs(r.x)+shine;
  if(!gl_FrontFacing) {
    color=mix(color,vec3(.12,.21,.34),.29);
    alpha=.52+shine;
  }
  pixel=vec4(color,min(alpha,1.));
}`;

// The mark is star-shaped about its center. Join concentric rings along its
// actual outline, rounding both shoulders between the faces and the sidewall.
function buildMesh(path: SVGPathElement) {
  const length = path.getTotalLength();
  const count = 320;
  const vertices: number[] = [];
  const rings = [
    [0, .20, 0, 1], [.93, .20, 0, 1], [.966, .193, .35, .94],
    [.99, .174, .7, .7], [1, .14, 1, 0], [1, -.14, 1, 0],
    [.99, -.174, .7, -.7], [.966, -.193, .35, -.94],
    [.93, -.20, 0, -1], [0, -.20, 0, -1],
  ];
  const points = Array.from({ length: count }, (_, i) => {
    const p = path.getPointAtLength((i / count) * length);
    return [(p.x - 2500) / 1140, (2500 - p.y) / 1140];
  });
  const rows = rings.map(([scale, z, side, front]) => points.map(([x, y], i) => {
    const prev = points[(i + count - 1) % count];
    const next = points[(i + 1) % count];
    const dx = next[0] - prev[0], dy = next[1] - prev[1];
    const k = side / Math.hypot(dx, dy);
    return [x * scale, y * scale, z, -dy * k, dx * k, front];
  }));
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1], b = rows[j];
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count;
      vertices.push(...a[i], ...b[i], ...b[next], ...a[i], ...b[next], ...a[next]);
    }
  }
  return new Float32Array(vertices);
}

export function mountGlass(canvas: HTMLCanvasElement, path: SVGPathElement) {
  const gl = canvas.getContext("webgl2")!;
  const stage = canvas.parentElement!;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  const data = buildMesh(path);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (const [index, name] of ["position", "normal"].entries()) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, index * 12);
  }
  const angle = gl.getUniformLocation(program, "angle");
  const light = gl.getUniformLocation(program, "light");
  gl.frontFace(gl.CW);
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0, visible = false, time = 0, last = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  function draw(now: number) {
    frame = 0;
    if (!visible) return;
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (!reduced.matches) time += dt;
    x += (targetX - x) * (1 - Math.exp(-4 * dt));
    y += (targetY - y) * (1 - Math.exp(-4 * dt));
    const t = reduced.matches ? 0 : time;
    const yaw = -.53 + .33 * Math.sin(.65 * t) + (reduced.matches ? 0 : x);
    const pitch = .22 * Math.cos(.82 * t) + (reduced.matches ? 0 : y);
    const roll = .09 * Math.sin(.56 * t + 1);
    gl.uniform3f(angle, pitch, yaw, roll);
    gl.uniform1f(light, Number(document.documentElement.classList.contains("light")));
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const side of [gl.FRONT, gl.BACK]) {
      gl.cullFace(side);
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 6);
    }
    if (!stage.hasAttribute("data-ready")) stage.dataset.ready = "";
    stage.style.setProperty("--turn", `${-roll}rad`);
    if (!reduced.matches) schedule();
  }
  function schedule() {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(() => {
    const size = Math.round(canvas.clientWidth * Math.min(Math.max(1.5, devicePixelRatio), 2));
    canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
    schedule();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  const theme = new MutationObserver(schedule);
  function move(e: PointerEvent) {
    if (e.pointerType !== "mouse") return;
    targetX = (e.clientX / innerWidth - .5) * .69;
    targetY = (e.clientY / innerHeight - .5) * .48;
  }
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  observer.observe(canvas);
  resize.observe(canvas);
  window.addEventListener("pointermove", move);
  reduced.addEventListener("change", schedule);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move);
    reduced.removeEventListener("change", schedule);
    theme.disconnect();
    observer.disconnect();
    resize.disconnect();
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    delete stage.dataset.ready;
  };
}
