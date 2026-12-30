/* GODWIT GLOBAL — the realistic earth beside the destination list

   Draws the surface only; globe.js draws the routes, pins and bird on top.
   The graphics chip does the work, so it costs the page almost nothing.
   assets/earth.jpg is the map (longitude -180 to 180, north at the top) and
   assets/clouds.jpg the clouds. Any map laid out that way can replace them.

   createEarth(canvas, onload) puts its own canvas behind `canvas` and returns
   { place, draw }, or null if the browser cannot do it. */

const EARTH_VERTEX = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0., 1.); }`;

const EARTH_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 centre;      // in pixels
uniform float radius, drift;
uniform vec4 turn;        // sine and cosine of the longitude, then the latitude
uniform sampler2D map, clouds;
out vec4 colour;
const float PI = 3.14159265;

/* The map's edges meet at the date line. Of two ways to number the columns,
   use the one without a jump here, or a thin seam would show. */
vec2 onMap(vec3 p, float shift) {
  float u = atan(p.x, p.z) / (2. * PI) + .5 + shift;
  float a = fract(u), b = fract(u + .5) - .5;
  return vec2(fwidth(a) <= fwidth(b) + .0001 ? a : b, .5 - asin(clamp(p.y, -1., 1.)) / PI);
}

void main() {
  vec2 q = (gl_FragCoord.xy - centre) / radius;
  float r = length(q);
  vec3 sun = normalize(vec3(-.5, .52, .72));

  // Air: a blue glow outside the edge, stronger on the sunny side.
  float glow = exp(-max(r - 1., 0.) * 15.) * .6 * (.55 + .45 * dot(q / max(r, .001), normalize(sun.xy)));
  glow *= smoothstep(1.27, 1.1, r);
  vec4 air = vec4(vec3(.22, .55, .96) * glow, glow);

  vec3 n = vec3(q, sqrt(max(0., 1. - r * r)));
  float z0 = n.z * turn.w - n.y * turn.z;
  vec3 p = vec3(n.x * turn.y + z0 * turn.x, n.y * turn.w + n.z * turn.z, z0 * turn.y - n.x * turn.x);

  vec3 ground = texture(map, onMap(p, 0.)).rgb;
  float cloud = texture(clouds, onMap(p, drift)).r;
  float shade = texture(clouds, onMap(normalize(p + vec3(.012, -.012, 0.)), drift)).r;
  float water = smoothstep(.06, .2, ground.b - ground.r) * (1. - cloud);

  float lit = dot(n, sun);
  float day = .2 + .95 * smoothstep(-.25, .85, lit);
  vec3 c = pow(ground, vec3(.92)) * 1.08 * (1. - shade * .35);
  c = mix(c, vec3(1.), cloud * .88) * day;
  vec3 half_ = normalize(sun + vec3(0., 0., 1.));
  c += vec3(1., .95, .84) * water * pow(max(dot(n, half_), 0.), 42.) * .42;
  c = mix(c, vec3(.42, .7, 1.), pow(1. - n.z, 2.6) * .75 * smoothstep(-.4, .6, lit));

  float edge = smoothstep(1. + 1. / radius, 1. - 1. / radius, r);
  colour = mix(air, vec4(c, 1.), edge);
}`;

function createEarth(canvas, onload) {
  const back = document.createElement('canvas');
  const gl = back.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const images = [['map', 'assets/earth.jpg', [14, 52, 106]], ['clouds', 'assets/clouds.jpg', [0, 0, 0]]]
    .map(([name, src, plain]) => ({ name, src, plain, img: new Image() }));
  let at = null, wide = 0;

  /* A plain blue sea stands in until the pictures have arrived. */
  function upload(entry, i) {
    const ready = entry.img.complete && entry.img.naturalWidth;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    if (ready) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, entry.img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(entry.plain));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.uniform1i(at[entry.name], i);
  }

  function setup() {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, EARTH_VERTEX], [gl.FRAGMENT_SHADER, EARTH_FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'at');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = {};
    for (const name of ['centre', 'radius', 'drift', 'turn', 'map', 'clouds']) at[name] = gl.getUniformLocation(program, name);
    images.forEach(upload);
    return true;
  }
  if (!setup()) return null;

  // Computers short of memory may take the graphics away and give it back.
  back.addEventListener('webglcontextlost', ev => { ev.preventDefault(); at = null; });
  back.addEventListener('webglcontextrestored', () => { if (setup()) onload(); });

  images.forEach((entry, i) => {
    entry.img.onload = () => { if (at) { upload(entry, i); onload(); } };
    entry.img.fetchPriority = 'low';
    entry.img.src = entry.src;
  });
  canvas.before(back);

  return {
    place(transform, size, radius, dpr) {
      back.style.transform = transform;
      back.style.width = back.style.height = size + 'px';
      wide = Math.round(size * dpr);
      if (back.width !== wide) back.width = back.height = wide;
      this.radius = radius * dpr;
    },
    draw(sinLon, cosLon, sinLat, cosLat, drift) {
      if (!at || !wide) return;
      gl.viewport(0, 0, wide, wide);
      gl.uniform2f(at.centre, wide / 2, wide / 2);
      gl.uniform1f(at.radius, this.radius);
      gl.uniform1f(at.drift, drift);
      gl.uniform4f(at.turn, sinLon, cosLon, sinLat, cosLat);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}