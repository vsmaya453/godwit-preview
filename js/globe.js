/* GODWIT GLOBAL — the globe
   An earth drawn on a 2D canvas, with routes from Dubai, in two designs:
   dotted at night, or realistic with the surface from earth.js. The bird from the logo flies
   the selected route. No libraries and no map downloads: the land outlines
   below are deliberately coarse, because they are only used to decide which
   dots and lines are land.

   createGlobe(canvas, bird, look) returns:
     setRoutes(codes)   destinations to show, as country codes
     select(code)       turn to a destination and fly there
     place(x, y, r, a)  centre, radius and opacity, in CSS pixels
     look(x, y)         small tilt that follows the pointer, -1 to 1
     run(on) / draw()   start or stop the animation, or draw one still frame
     scrolled()         say that the page is scrolling, to draw less often
     onframe            called after each frame with the destination's position */

const LAND = [
  // North America, then Baja, Greenland and the Arctic islands, Caribbean
  [-168,66,-162,70,-156,71,-141,70,-128,70,-115,68,-108,68,-96,68,-94,72,-88,69,-82,69,-87,65,-94,61,-94,58,-88,56.5,-82,55,-80,51,-79,55,-77,58,-78,62,-72,61,-68,58.5,-65,60,-61,56,-56,52,-60,50,-66,50,-70,47,-65,48.5,-64,46,-60,46,-66,43.5,-70,43,-70,41.5,-74,40,-76,37,-76,35,-81,31.5,-80,27,-80.5,25.2,-82,27,-83,30,-89,30,-94,29.5,-97,27.5,-97.5,22,-95,18.5,-91,18.5,-90,21,-87,21.3,-88,16,-83.5,15,-83.5,11,-81,9,-77.5,9,-77.5,7.5,-80,7.5,-83,8.5,-86,11,-88,13,-94,16,-97,15.8,-102,18,-105.5,20,-106,23,-109,26,-112.5,30,-114.7,31.7,-117,32.5,-120.5,34.5,-124,39.5,-124,46,-123,49,-128,51,-131,55,-136,58.5,-140,60,-146,61,-152,59.5,-154,58,-160,55.5,-164,54.7,-158,58.5,-162,59,-166,61.5,-161,64,-166,64.5],
  [-117,32.5,-114.8,31.5,-112.5,28,-109.5,23.2,-110.5,24,-112.5,26.5,-115,29,-116.5,31],
  [-73,78,-60,82,-35,83.5,-20,81,-20,75,-23,70,-33,68,-40,65,-43,60,-48,61,-53,66,-52,70,-58,75,-68,76],
  [-80,73.5,-72,71,-62,66.5,-65,63,-72,64.5,-78,65,-73,68,-85,70,-89,73],
  [-117,73,-105,73,-102,69,-115,69,-125,72], [-90,77,-78,76.5,-76,79,-62,82.5,-90,82],
  [-59,48,-53,47,-55.5,51.5], [-85,22,-80,23.2,-74.2,20.2,-77.5,20], [-74.4,18.4,-73,20,-68.5,18.6],
  // South America
  [-77.5,8.5,-72,12,-62,10.7,-57,6,-51,4.5,-50,0,-44,-2.5,-37,-5,-35,-8,-39,-13,-39,-18,-41,-22,-48,-26,-49,-29,-53,-34,-58,-34.5,-57,-38,-62,-39,-65,-42,-67,-46,-69,-50,-68,-53,-71,-54,-75,-50,-73.5,-42,-73.5,-37,-71.5,-30,-70.3,-18.5,-76,-14,-81,-5,-80,0,-77.5,4],
  // Africa, Madagascar
  [-6,35.8,10,37.2,11,33.5,20,31,22,32.8,32,31.2,34,27,37.3,21,39.5,15.5,43,11.8,51,11.8,48,5,42,-1.5,39,-6,40.5,-15,35,-20,35.3,-24,32.7,-27,30,-31.5,26,-34,18.5,-34.3,15,-27,12,-18,13.5,-11,12,-5.5,9,-1,9.5,4,5,5.5,2,6.3,-4,5.2,-8,4.4,-13,8.5,-17,14.5,-16.5,21,-13,27.7,-9.8,30],
  [49.3,-12,50.3,-16,47,-25,44,-25,44,-17],
  // Europe and Asia
  [-9,43,-9.3,38.7,-8.8,37,-5.6,36,-2,36.8,0,39,3,42,4.5,43.4,8.5,44.3,10.5,43,12.5,41.5,15.8,40,16,38,17,39,18.4,40,15,42,12.5,44.5,13.8,45.5,16,43.5,19.5,41.5,20,39.5,21.5,37,23.5,37,24,40,26.5,40.8,29,41.2,28,43.5,30.5,46.3,33.5,46,33.5,44.5,36.5,45.3,39,47,37.5,44.7,41.5,42,38,41,33,42,29,41,26.5,39.5,27.5,37,30.5,36.7,33,36.1,36,36.5,35,33,34.3,31.3,35,29.5,35,28,39,21.5,42.7,16.5,43.3,12.7,48,14,52,15.7,55.5,17.5,59.5,22.5,56.5,26,54,24.2,51.5,24.3,51.3,26,50,26.5,48,29.8,50.5,30,52,27.8,56.5,27,58,25.5,66.5,25.2,68,23.5,70.5,20.8,72.8,21,73,17,74.5,13,77.5,8.1,80,12,80.3,15.5,86.5,20.5,90.5,22,92.5,21,94.3,16,97.5,16.5,98.5,10,100.3,6,103.5,1.4,103.3,4.5,100,9,100.5,13.4,102.5,12,105,8.7,109,11.5,108.5,15.5,106,19,108.5,21.6,114,22.3,119,25.5,122,30,119.5,35,122.5,37,118,39,121.5,40.8,125,39.8,126.5,37,126.4,34.5,129.3,35.3,128,39,131,42.8,137,47,141,53,135.5,54.7,142,59,155,59.5,163,62,156.5,57,156.5,51.2,162,56,163.5,59.8,170,60,179.5,62.5,179.9,69,170,70,160,69.8,140,72.5,128,73,113,74,104,77.5,90,75.5,80,73,70,73,67,69,60,69,44,68,44,66,40,64.5,35,64,33,66.5,41,66.5,40,67.8,31,70,25,71,15,68.5,12,65,5,62,5.5,59,8,58,11,59,13,55.5,16.5,56.5,18.5,60,17,61.5,22,65.7,25,65,21.5,61,23,60,30,60,24,59.3,21.5,57,20,54.5,14,54,10.5,54.5,10.5,57.5,8.2,56.5,8.7,53.8,4.5,52.5,1.6,50.9,-1.5,49.5,-4.7,48.5,-1.2,46,-1.8,43.4],
  [-180,69,-180,65,-172,64.3,-170,66],
  // Islands of Europe
  [-5.5,50,1.4,51.2,1.6,52.8,-1.5,55,-2,57.5,-3.5,58.6,-6,57.5,-4.8,55,-3,53.8,-4.8,52], [-10,52,-6.3,52.2,-6,54.5,-8,55.3,-10,54],
  [-24,65.5,-18,66.3,-14,65,-19,63.4,-22.5,64], [12,79.5,25,80,20,77.5,15,77], [52,71,56,74,68,77,58,73,57,70.7],
  [12.5,38,15.5,38.2,15,36.7], [8.4,39,9.6,39.2,9.5,43,8.6,42],
  // Islands of Asia
  [80,9.7,81.8,7.5,80.5,6,79.8,7.5], [130,33.5,131,31.2,132,33.5,136,33.6,140,35,142,39.5,141.3,41.3,140,40,137,37,133,35.5],
  [140.2,41.8,141.7,45.4,145.3,43.4,143,42], [142,46,143,49.5,143,54,142,52], [120.2,23,121.5,25.2,121,22], [108.7,19.2,110.8,20,109.5,18.2],
  [120,16,121,18.5,122.3,17.5,121.7,14.2,124,12.7,120.7,13.8], [122,7,125.5,9.8,126.5,7.3,125.4,5.7], [122,11.8,125,12.3,125,10,122.5,10],
  [95.3,5.6,100.5,2,106,-3,105.7,-5.9,102,-4,98.5,1.5], [105.2,-6.7,108.5,-6.7,114.4,-7.6,114.4,-8.7,108,-7.8],
  [109,1.5,113,3.2,117,7,119,5,117.5,1,116,-4,110.2,-3], [119,-5.5,120.5,-3,122.5,-5,121,-1,125,1.5,120,1,119,-3], [115,-8.3,125,-8.3,127,-8.5,123.5,-10.2,119,-9],
  // Oceania
  [131,-1,135,-3.3,141,-2.6,147.5,-6,150.5,-10.5,146,-8.5,143,-9,138,-8,137.8,-5,133,-4],
  [113.7,-22.5,114,-26,115.7,-32,115,-34.3,118,-35,124,-33.5,131,-31.5,135.5,-34.8,138,-33,138,-35.6,141,-38.3,146,-39,150,-37.3,153,-31,153.3,-25.5,149,-21,146,-18.8,145,-15,142.5,-10.8,141.5,-13.5,140.8,-17.5,136,-15.5,136.8,-12.2,131,-12,129.5,-15,126,-14,122,-18],
  [144.7,-40.8,148.3,-41,147,-43.6,145.5,-43], [172.8,-34.5,175.5,-36.7,178.4,-37.8,176,-41.3,174,-39.3], [172.7,-40.6,174.2,-41.7,171,-45.8,168.5,-46.6,166.5,-45.8],
];
const CASPIAN = [48,46,53,46.5,51,44.5,53.5,41,54,37,50,37.3,49,40.5,47.5,43];

/* Capital cities, [latitude, longitude], by country code. A destination whose
   code is not listed still works everywhere else; it just has no route. EU is
   used for Schengen, which has no code of its own. */
const CAPITALS = {
  AE:[24.5,54.4],AF:[34.5,69.2],AL:[41.3,19.8],AM:[40.2,44.5],AO:[-8.8,13.2],AR:[-34.6,-58.4],AT:[48.2,16.4],AU:[-35.3,149.1],AZ:[40.4,49.9],
  BA:[43.9,18.4],BD:[23.8,90.4],BE:[50.8,4.4],BG:[42.7,23.3],BH:[26.2,50.6],BN:[4.9,114.9],BR:[-15.8,-47.9],BT:[27.5,89.6],BW:[-24.6,25.9],BY:[53.9,27.6],
  CA:[45.4,-75.7],CH:[46.9,7.4],CI:[6.8,-5.3],CL:[-33.4,-70.7],CM:[3.9,11.5],CN:[39.9,116.4],CO:[4.7,-74.1],CR:[9.9,-84.1],CU:[23.1,-82.4],CY:[35.2,33.4],CZ:[50.1,14.4],
  DE:[52.5,13.4],DK:[55.7,12.6],DO:[18.5,-69.9],DZ:[36.8,3.1],EC:[-0.2,-78.5],EE:[59.4,24.8],EG:[30,31.2],ES:[40.4,-3.7],ET:[9,38.7],EU:[50.8,4.4],
  FI:[60.2,24.9],FJ:[-18.1,178.4],FR:[48.9,2.4],GB:[51.5,-0.1],GE:[41.7,44.8],GH:[5.6,-0.2],GR:[38,23.7],HK:[22.3,114.2],HR:[45.8,16],HU:[47.5,19],
  ID:[-6.2,106.8],IE:[53.3,-6.3],IL:[31.8,35.2],IN:[28.6,77.2],IQ:[33.3,44.4],IR:[35.7,51.4],IS:[64.1,-21.9],IT:[41.9,12.5],JM:[18,-76.8],JO:[31.9,35.9],JP:[35.7,139.7],
  KE:[-1.3,36.8],KG:[42.9,74.6],KH:[11.6,104.9],KR:[37.6,127],KW:[29.4,48],KZ:[51.2,71.4],LA:[18,102.6],LB:[33.9,35.5],LK:[6.9,79.9],LT:[54.7,25.3],LU:[49.6,6.1],LV:[56.9,24.1],
  MA:[34,-6.8],MD:[47,28.9],ME:[42.4,19.3],MG:[-18.9,47.5],MK:[42,21.4],MM:[19.8,96.1],MN:[47.9,106.9],MO:[22.2,113.5],MT:[35.9,14.5],MU:[-20.2,57.5],MV:[4.2,73.5],MX:[19.4,-99.1],MY:[3.1,101.7],MZ:[-26,32.6],
  NA:[-22.6,17.1],NG:[9.1,7.5],NL:[52.4,4.9],NO:[59.9,10.8],NP:[27.7,85.3],NZ:[-41.3,174.8],OM:[23.6,58.4],PA:[9,-79.5],PE:[-12,-77],PH:[14.6,121],PK:[33.7,73.1],PL:[52.2,21],PT:[38.7,-9.1],
  QA:[25.3,51.5],RO:[44.4,26.1],RS:[44.8,20.5],RU:[55.8,37.6],RW:[-1.9,30.1],SA:[24.7,46.7],SC:[-4.6,55.5],SE:[59.3,18.1],SG:[1.4,103.8],SI:[46.1,14.5],SK:[48.1,17.1],SN:[14.7,-17.5],SY:[33.5,36.3],
  TH:[13.8,100.5],TJ:[38.6,68.8],TM:[38,58.4],TN:[36.8,10.2],TR:[39.9,32.9],TW:[25,121.6],TZ:[-6.2,35.7],UA:[50.5,30.5],UG:[0.3,32.6],US:[38.9,-77],UY:[-34.9,-56.2],UZ:[41.3,69.3],VN:[21,105.9],ZA:[-25.7,28.2],ZM:[-15.4,28.3],ZW:[-17.8,31],
};

const RAD = Math.PI / 180;
const toVec = (lat, lon) => [
  Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD),
];
const DUBAI = toVec(25.25, 55.36);
const angleTo = v => Math.acos(Math.max(-1, Math.min(1, DUBAI[0] * v[0] + DUBAI[1] * v[1] + DUBAI[2] * v[2])));

/* Straight-line distance from Dubai to the capital, to the nearest 100 km. */
function distanceFromDubai(code) {
  const at = CAPITALS[code];
  return at ? Math.max(100, Math.round(angleTo(toVec(...at)) * 63.71) * 100) : 0;
}

function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    if ((poly[i + 1] > y) !== (poly[j + 1] > y) &&
        x < (poly[j] - poly[i]) * (y - poly[i + 1]) / (poly[j + 1] - poly[i + 1]) + poly[i]) hit = !hit;
  }
  return hit;
}

const BOXES = LAND.map(p => {
  const xs = p.filter((_, i) => !(i % 2)), ys = p.filter((_, i) => i % 2);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
});
const isLand = (lat, lon) => lat < -72 || (LAND.some((p, k) => {
  const b = BOXES[k];
  return lon >= b[0] && lon <= b[1] && lat >= b[2] && lat <= b[3] && inside(p, lon, lat);
}) && !inside(CASPIAN, lon, lat));

/* Night globe: dots spread evenly over the sphere, kept where there is land. */
function landDots(total) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const out = [];
  for (let i = 0; i < total; i++) {
    const lat = Math.asin(1 - (i + 0.5) / total * 2) / RAD;
    const lon = ((i * golden / RAD + 180) % 360) - 180;
    if (isLand(lat, lon)) out.push(...toVec(lat, lon));
  }
  return new Float32Array(out);
}

/* Engraved globe: lines along the parallels, kept where they cross land.
   Returns one list of points per unbroken stretch: both ends exactly, and
   only as many points between them as the curve needs. */
function landLines() {
  const out = [];
  for (let lat = 81.5; lat > -84; lat -= 2.5) {
    const step = 1.2 / Math.max(0.3, Math.cos(lat * RAD));
    let from = null, end = 0;
    const close = () => {
      if (from !== null && end > from) {
        const parts = Math.max(1, Math.round((end - from) / (step * 4)));
        const run = [];
        for (let i = 0; i <= parts; i++) run.push(...toVec(lat, from + (end - from) * i / parts));
        out.push(run);
      }
      from = null;
    };
    for (let lon = -180; lon <= 180; lon += step) {
      if (isLand(lat, lon)) { if (from === null) from = lon; end = lon; } else close();
    }
    close();
  }
  return out;
}
/* Points along the great circle from Dubai, lifted off the surface. */
function buildRoute(code) {
  const at = CAPITALS[code];
  if (!at) return null;
  const end = toVec(...at);
  const angle = angleTo(end) || 0.001;
  const lift = 0.05 + 0.2 * Math.min(1, angle / 1.8);
  const steps = 40;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const a = Math.sin((1 - k) * angle) / Math.sin(angle);
    const b = Math.sin(k * angle) / Math.sin(angle);
    const h = 1 + lift * Math.sin(Math.PI * k);
    pts.push([0, 1, 2].map(n => (DUBAI[n] * a + end[n] * b) * h));
  }
  const mid = [0, 1, 2].map(n => DUBAI[n] + end[n]);
  const len = Math.hypot(...mid);
  return {
    pts,
    lat: Math.max(-40, Math.min(52, Math.asin(mid[1] / len) / RAD)),
    lon: Math.atan2(mid[0], mid[2]) / RAD,
    time: 1500 + angle * 700,
  };
}

/* Colours that differ between the two designs. */
const LOOKS = {
  night: { others: 'rgba(150,200,255,.17)', halo: 'rgba(246,205,124,.24)', route: '#f6cd7c', home: '#ffffff' },
  earth: { others: 'rgba(255,255,255,.26)', halo: 'rgba(4,20,40,.42)', route: '#ffcf6b', home: '#ffffff' },
};
/* look: 'night' is a dotted globe for dark sections, 'earth' a realistic one
   for light sections (earth.js). A browser that cannot draw the earth gets a
   blue globe with line-engraved land inside a dial instead. */
function createGlobe(canvas, bird, look = 'night') {
  const ink = LOOKS[look];
  const earth = look === 'earth' && createEarth(canvas, () => { if (born || still.matches) api.draw(); });
  const engraved = look === 'earth' && !earth;
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const dots = look !== 'night' ? [] : landDots(innerWidth < 760 ? 6000 : 9000);
  const lines = engraved ? landLines() : [];
  const SHADES = 7;
  const shades = Array.from({ length: SHADES }, (_, i) => {
    const k = i / (SHADES - 1);
    return `rgba(${90 + 120 * k | 0},${150 + 80 * k | 0},${225 + 30 * k | 0},${(0.3 + 0.7 * k).toFixed(2)})`;
  });
  // The canvas covers only the globe and its glow, never the whole section.
  const REACH = look === 'night' ? 1.55 : 1.28;      // half its width, in radii
  let size = 0, dpr = 1, ox = 0, oy = 0;     // width, and position in the section
  let scrolledAt = 0, skip = false;
  let cx = 0, cy = 0, R = 100, alpha = 1;
  let lat = 12, lon = 20;                    // centre of the view
  let tiltX = 0, tiltY = 0, lookX = 0, lookY = 0;
  let routes = new Map();
  let active = null, activeCode = '';
  let flown = 0;                             // milliseconds into this flight
  let born = 0;                              // for the opening sweep
  let frame = 0, last = 0;
  let sl = 0, cl = 1, sp = 0, cp = 1;

  const api = { onframe: null };

  /* Things that look the same on every frame are drawn once and kept: the
     sphere with its glow, and the bird with its shadow or badge. */
  let sphere = null, birdArt = null;
  function keep(width, draw) {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(width * dpr);
    const x = c.getContext('2d');
    x.scale(dpr, dpr);
    draw(x);
    return c;
  }

  /* Turn a point to face the viewer: [screen x, screen y, depth]. */
  function project(p) {
    const x = p[0] * cl - p[2] * sl;
    const z0 = p[0] * sl + p[2] * cl;
    const y = p[1] * cp - z0 * sp;
    const z = p[1] * sp + z0 * cp;
    return [cx + x * R, cy - y * R, z, x * x + y * y];
  }
  const hidden = q => q[2] < 0 && q[3] < 1;

  function drawBody(ctx) {
    // Glow around the edge: blue sky with a sunrise low on one side.
    let g = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.28);
    g.addColorStop(0, 'rgba(86,156,255,.42)');
    g.addColorStop(0.25, 'rgba(64,128,232,.16)');
    g.addColorStop(1, 'rgba(40,96,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.28, 0, 7); ctx.fill();

    g = ctx.createRadialGradient(cx + R * 0.72, cy + R * 0.66, 0, cx + R * 0.72, cy + R * 0.66, R * 0.8);
    g.addColorStop(0, 'rgba(255,190,100,.34)');
    g.addColorStop(0.4, 'rgba(255,160,84,.12)');
    g.addColorStop(1, 'rgba(255,140,70,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.9, 0, 7); ctx.fill();

    g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    g.addColorStop(0, '#124072');
    g.addColorStop(0.6, '#0a2a4d');
    g.addColorStop(0.93, '#071f3b');
    g.addColorStop(1, '#1b4d85');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();

    // First light along the lower edge, brightest where the sun is.
    const from = [cx + R * Math.cos(-0.35), cy + R * Math.sin(-0.35)];
    const to = [cx + R * Math.cos(1.85), cy + R * Math.sin(1.85)];
    g = ctx.createLinearGradient(...from, ...to);
    g.addColorStop(0, 'rgba(255,200,120,0)');
    g.addColorStop(0.5, 'rgba(255,222,160,1)');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.strokeStyle = g;
    for (const [width, a] of [[R * 0.05, 0.12], [R * 0.02, 0.28], [2, 0.95]]) {
      ctx.lineWidth = width; ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(cx, cy, R, -0.35, 1.85); ctx.stroke();
    }
  }

  /* Each dot is a line of no length with round ends, and all dots of a shade
     are one stroke. That is about 50 times faster than drawing them singly. */
  function drawDots(now) {
    const paths = shades.map(() => new Path2D());
    // Opening sweep: land appears from north to south.
    const sweep = still.matches ? -2 : 1.1 - (now - born) / 1500 * 2.3;
    for (let i = 0; i < dots.length; i += 3) {
      if (dots[i + 1] < sweep) continue;
      const x = dots[i] * cl - dots[i + 2] * sl;
      const z0 = dots[i] * sl + dots[i + 2] * cl;
      const z = dots[i + 1] * sp + z0 * cp;
      if (z < 0.04) continue;
      const y = dots[i + 1] * cp - z0 * sp;
      const light = Math.max(0, Math.min(1, 0.32 + z * 0.55 - x * 0.24 + y * 0.24));
      const path = paths[Math.min(SHADES - 1, light * SHADES | 0)];
      path.moveTo(cx + x * R, cy - y * R);
      path.lineTo(cx + x * R, cy - y * R);
    }
    const dot = Math.max(2.1, R * 0.0155);
    paths.forEach((path, i) => {
      ctx.strokeStyle = shades[i];
      ctx.lineWidth = dot * (0.5 + 0.5 * i / (SHADES - 1));
      ctx.stroke(path);
    });
  }
  /* --- Engraved design --- */
  const arc = (r, c = ctx) => { c.beginPath(); c.arc(cx, cy, r, 0, 7); };

  function drawGlass(ctx) {
    let g = ctx.createRadialGradient(cx, cy, R * 0.94, cx, cy, R * 1.26);
    g.addColorStop(0, 'rgba(24,92,170,.5)');
    g.addColorStop(0.35, 'rgba(40,112,196,.2)');
    g.addColorStop(1, 'rgba(60,130,210,0)');
    ctx.fillStyle = g; arc(R * 1.26, ctx); ctx.fill();

    g = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.48, R * 0.04, cx, cy, R);
    g.addColorStop(0, '#2468ab');
    g.addColorStop(0.5, '#103f70');
    g.addColorStop(0.9, '#08264a');
    g.addColorStop(1, '#1c5794');
    ctx.fillStyle = g; arc(R, ctx); ctx.fill();
  }
  /* A compass dial around the globe. It turns with the view, and a pointer
     marks the direction of the destination. */
  function drawDial(q) {
    ctx.strokeStyle = 'rgba(11,34,57,.45)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 72; i++) {
      const a = (i * 5 - lon - tiltX) * RAD;
      const r = R * (i % 6 ? 1.13 : 1.1);
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * R * 1.155, cy + Math.sin(a) * R * 1.155);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(11,34,57,.22)'; arc(R * 1.175); ctx.stroke();
    if (!q) return;
    ctx.strokeStyle = '#d98306'; ctx.lineWidth = 3;
    const a = Math.atan2(q[1] - cy, q[0] - cx);
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.175, a - 0.09, a + 0.09); ctx.stroke();
  }

  /* Meridians and parallels every 30 degrees, near side only. */
  const grid = [];
  if (engraved) {
    const span = (from, to, by, at) => {
      const run = [];
      for (let v = from; v <= to; v += by) run.push(at(v));
      grid.push(run);
    };
    for (let m = -180; m < 180; m += 30) span(-90, 90, 5, v => toVec(v, m));
    for (let l = -60; l <= 60; l += 30) span(-180, 180, 5, v => toVec(l, v));
  }

  /* As on an engraved plate, the lines grow brighter and thicker where light
     falls. Land on the far side shows faintly through the glass. */
  const TONES = [['#4680ba', 0.013], ['#78aee0', 0.0165], ['#aed3f5', 0.02], ['#eaf5ff', 0.0235]];

  function drawLines(now) {
    const sweep = still.matches ? -2 : 1.1 - (now - born) / 1500 * 2.3;
    const far = new Path2D();
    const near = TONES.map(() => new Path2D());
    for (const run of lines) {
      if (run[1] < sweep) continue;
      let px = 0, py = 0, into = null;
      for (let i = 0; i < run.length; i += 3) {
        const x = run[i] * cl - run[i + 2] * sl;
        const z0 = run[i] * sl + run[i + 2] * cl;
        const y = run[i + 1] * cp - z0 * sp;
        const z = run[i + 1] * sp + z0 * cp;
        const X = cx + x * R, Y = cy - y * R;
        const light = Math.max(0, Math.min(0.99, 0.3 + z * 0.35 - x * 0.42 + y * 0.42));
        const path = z < 0 ? far : near[light * TONES.length | 0];
        if (i && !(path === far && run[1] < -0.87)) {   // Antarctica through the glass is only rings
          if (path !== into) path.moveTo(px, py);
          path.lineTo(X, Y);
          into = path;
        }
        px = X; py = Y;
      }
    }
    ctx.strokeStyle = 'rgba(140,195,255,.13)'; ctx.lineWidth = R * 0.012; ctx.stroke(far);

    ctx.strokeStyle = 'rgba(160,206,255,.17)'; ctx.lineWidth = 1;
    for (const run of grid) strokeRoute(run, run.length - 1);

    near.forEach((path, i) => {
      ctx.strokeStyle = TONES[i][0]; ctx.lineWidth = R * TONES[i][1]; ctx.stroke(path);
    });
    ctx.strokeStyle = 'rgba(186,220,255,.85)'; ctx.lineWidth = 1.4; arc(R); ctx.stroke();
  }

  /* A pin standing on every destination. */
  function drawPins() {
    for (const [code, r] of routes) {
      if (!r || code === activeCode) continue;
      const v = r.pts[r.pts.length - 1];
      const foot = project(v);
      if (foot[2] < 0.05) continue;
      const top = project(v.map(n => n * 1.055));
      ctx.strokeStyle = '#c46f00'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(foot[0], foot[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(top[0], top[1], 3.8, 0, 7); ctx.fill(); ctx.stroke();
    }
  }

  function strokeRoute(pts, upTo) {
    ctx.beginPath();
    let pen = false;
    const end = Math.floor(upTo);
    for (let i = 0; i <= end; i++) {
      const q = project(pts[i]);
      if (hidden(q)) { pen = false; continue; }
      if (pen) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
      pen = true;
    }
    if (end < pts.length - 1) {
      const q = between(pts, upTo);
      if (pen && !hidden(q)) ctx.lineTo(q[0], q[1]);
    }
    ctx.stroke();
  }

  function between(pts, at) {
    const i = Math.min(pts.length - 2, Math.floor(at));
    const k = at - i;
    return project([0, 1, 2].map(n => pts[i][n] + (pts[i + 1][n] - pts[i][n]) * k));
  }

  function marker(q, now, color, big) {
    if (hidden(q)) return;
    if (!still.matches) {
      const k = (now / 1900) % 1;
      ctx.strokeStyle = color; ctx.globalAlpha = alpha * (1 - k); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(q[0], q[1], 4 + k * (big ? 22 : 14), 0, 7); ctx.stroke();
      ctx.globalAlpha = alpha;
    }
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(q[0], q[1], big ? 4.5 : 3.5, 0, 7); ctx.fill();
  }

  function drawBird(pts, at) {
    if (!bird.complete || !bird.naturalWidth) return;
    const a = between(pts, Math.max(0, at - 0.6));
    const b = between(pts, Math.min(pts.length - 1.001, at + 0.6));
    const q = between(pts, Math.min(pts.length - 1.001, at));
    if (hidden(q)) return;
    let heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const flip = Math.abs(heading) > Math.PI / 2;
    if (flip) heading = Math.PI - heading;
    const w = Math.max(30, Math.min(58, R * 0.17));
    // The bird in the logo climbs by about 0.5 rad. Following the route exactly
    // would turn it on its side, so it only leans into the heading.
    const lean = heading * 0.65 + 0.25;
    if (!birdArt) {
      birdArt = keep(w * 2, x => {
        x.translate(w, w);
        if (look !== 'night') {              // a white badge, so it reads over the land
          x.fillStyle = '#fff'; x.strokeStyle = ink.route; x.lineWidth = 2;
          x.beginPath(); x.arc(0, 0, w * 0.62, 0, 7); x.fill(); x.stroke();
        } else {
          x.shadowColor = 'rgba(4,18,34,.8)'; x.shadowBlur = 10 * dpr;
        }
        x.drawImage(bird, -w / 2, -w * 0.3, w, w * bird.naturalHeight / bird.naturalWidth);
      });
    }
    ctx.save();
    ctx.translate(q[0], q[1]);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.rotate(lean);
    ctx.drawImage(birdArt, -w, -w, w * 2, w * 2);
    ctx.restore();
  }
  function paint(now) {
    sl = Math.sin((lon + tiltX) * RAD); cl = Math.cos((lon + tiltX) * RAD);
    sp = Math.sin((lat + tiltY) * RAD); cp = Math.cos((lat + tiltY) * RAD);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    if (!size) return;
    ctx.globalAlpha = alpha;
    ctx.lineCap = ctx.lineJoin = 'round';

    if (earth) {
      earth.draw(sl, cl, sp, cp, still.matches ? 0 : now / 900000);   // clouds circle in 15 minutes
    } else {
      if (!sphere) sphere = keep(size, engraved ? drawGlass : drawBody);
      ctx.drawImage(sphere, 0, 0, size, size);
      if (engraved) drawLines(now); else drawDots(now);
    }

    ctx.lineWidth = 1;
    ctx.strokeStyle = ink.others;
    for (const [code, r] of routes) if (r && code !== activeCode) strokeRoute(r.pts, r.pts.length - 1);

    if (look !== 'night') drawPins();
    if (engraved) drawDial(active && project(active.pts[active.pts.length - 1]));

    let end = null;
    if (active) {
      const k = still.matches ? 1 : Math.min(1, flown / active.time);
      const at = (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2) * (active.pts.length - 1);
      ctx.strokeStyle = ink.halo; ctx.lineWidth = 7; strokeRoute(active.pts, at);
      ctx.strokeStyle = ink.route; ctx.lineWidth = 2; strokeRoute(active.pts, at);
      const q = project(active.pts[active.pts.length - 1]);
      marker(q, now, ink.route, true);
      marker(project(DUBAI), now, ink.home, false);
      drawBird(active.pts, at);
      end = { x: q[0] + ox, y: q[1] + oy, shown: !hidden(q), landed: k };
    } else {
      marker(project(DUBAI), now, ink.home, false);
    }
    if (api.onframe) api.onframe(end);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    // Draw every second frame while the page scrolls, to leave time for the
    // scrolling itself, and once the bird has landed and little is moving.
    const quiet = now - scrolledAt < 160 || (active && flown > active.time + 900);
    skip = quiet && !skip;
    if (skip) return;
    const dt = Math.min(60, now - last); last = now;
    const ease = 1 - Math.exp(-dt * 0.0026);
    if (active) {
      const turn = ((active.lon - lon + 540) % 360) - 180;
      lon += turn * ease; lat += (active.lat - lat) * ease;
      flown += dt;
    } else {
      lon += dt * 0.004;
    }
    tiltX += (lookX * 7 - tiltX) * ease; tiltY += (lookY * 5 - tiltY) * ease;
    paint(now);
  }

  api.setRoutes = codes => { routes = new Map(codes.map(code => [code, buildRoute(code)])); };
  api.select = code => {
    if (code === activeCode) return;
    activeCode = code;
    active = routes.get(code) || buildRoute(code);
    flown = 0;
    if (still.matches && active) { lon = active.lon; lat = active.lat; }
  };
  api.place = (x, y, r, a) => {
    const sharp = Math.min(devicePixelRatio || 1, 1.5);
    const wide = Math.ceil(r * REACH) * 2;
    alpha = a;
    ox = Math.round(x - wide / 2); oy = Math.round(y - wide / 2);
    canvas.style.transform = `translate(${ox}px,${oy}px)`;
    if (earth && size) earth.place(canvas.style.transform, wide, r, sharp);
    if (wide === size && r === R && sharp === dpr) return;
    dpr = sharp; size = wide; R = r; cx = cy = size / 2;
    canvas.width = canvas.height = Math.round(size * dpr);
    canvas.style.width = canvas.style.height = size + 'px';
    sphere = birdArt = null;
    if (earth) earth.place(canvas.style.transform, size, R, dpr);
    if (born) paint(performance.now());      // resizing clears the canvas
  };
  api.scrolled = () => { scrolledAt = performance.now(); };
  api.look = (x, y) => { lookX = x; lookY = y; };
  api.draw = () => paint(performance.now());
  api.run = on => {
    if (on && !frame) {
      last = performance.now();
      if (!born) born = last;
      frame = requestAnimationFrame(tick);
    } else if (!on && frame) {
      cancelAnimationFrame(frame); frame = 0;
    }
  };
  return api;
}
