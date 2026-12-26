// sky.js — golden hour over the flats: deep-blue-to-gold gradient dome with
// a warm glow toward the sun azimuth, a low sun disc + halo sitting on the
// north-west horizon, layered warm-lit cloud clusters, two hazy blue-violet
// mountain ridge rings behind the mesas, soft exponential fog and the warm
// low-angle key light with shadows.

const T = window.THREE;

// Direction TO the sun: low over the north-west horizon, so it sits in frame
// whenever the camera looks north across the pan toward the spire.
export const SUN_DIR = new T.Vector3(-0.55, 0.16, -0.8).normalize();

function ridgeRing(radius, baseH, peakH, color, seed) {
  // Jagged sawtooth ridge: alternating valley / peak vertices around a ring,
  // peak heights from layered sines + a seeded hash so the silhouette reads
  // as a real range, not a crown. Flat hazy colour + fog does the rest.
  const SEG = 140;
  const pos = [];
  const hash = (i) => {
    const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const pt = (i, peak) => {
    const a = (i / SEG) * Math.PI * 2;
    const r = radius + (hash(i * 3 + (peak ? 1 : 2)) - 0.5) * radius * 0.07;
    let y = -24;
    if (peak) {
      const swell = 0.55 + 0.45 * Math.sin(a * 3 + seed) * Math.sin(a * 7 - seed * 2);
      y = baseH + peakH * swell * (0.45 + hash(i) * 0.75);
    }
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  for (let i = 0; i < SEG; i++) {
    const j = (i + 1) % SEG;
    const b0 = pt(i, false), b1 = pt(j, false);
    const p0 = pt(i, true), p1 = pt(j, true);
    pos.push(...b0, ...b1, ...p0, ...b1, ...p1, ...p0);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({
    color, fog: true, side: T.DoubleSide,
  }));
  mesh.renderOrder = -1;
  return mesh;
}

export function buildSky(scene) {
  // Soft warm exponential haze: mesas stay crisp, ridges melt into gold.
  scene.fog = new T.FogExp2(0xf2d8ae, 0.00055);

  const dome = new T.Mesh(
    new T.SphereGeometry(1600, 40, 22),
    new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new T.Color(0x1b4f8a) },      // deep blue zenith
        mid: { value: new T.Color(0x8fcbe8) },      // pale cyan band
        horizon: { value: new T.Color(0xffc978) },  // warm gold horizon
        below: { value: new T.Color(0xf2d5a0) },    // haze under the rim
        sunDir: { value: SUN_DIR.clone() },
        sunGlow: { value: new T.Color(0xff8f38) },  // azimuth glow
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'varying vec3 vP;',
        'uniform vec3 top; uniform vec3 mid; uniform vec3 horizon;',
        'uniform vec3 below; uniform vec3 sunDir; uniform vec3 sunGlow;',
        'void main(){',
        ' vec3 d = normalize(vP); float h = d.y;',
        ' vec3 c = h > 0.16 ? mix(mid, top, smoothstep(0.16, 0.72, h))',
        '        : h > 0.0  ? mix(horizon, mid, smoothstep(0.0, 0.16, h))',
        '                   : mix(horizon, below, smoothstep(0.0, -0.12, h));',
        // Warm bloom of light around the sun azimuth, strongest at the rim.
        ' float s = max(dot(d, sunDir), 0.0);',
        ' float rim = 1.0 - smoothstep(0.0, 0.5, h);',
        ' c += sunGlow * (pow(s, 5.0) * 0.38 + pow(s, 42.0) * 0.75) * (0.35 + 0.65 * rim);',
        ' gl_FragColor = vec4(c, 1.0); }',
      ].join('\n'),
    }),
  );
  scene.add(dome);

  // Low golden-hour sun disc + halo on the north-west horizon.
  const sunPos = SUN_DIR.clone().multiplyScalar(1300);
  const sun = new T.Mesh(
    new T.CircleGeometry(64, 40),
    new T.MeshBasicMaterial({ color: 0xfff3cf, fog: false }),
  );
  sun.position.copy(sunPos);
  sun.lookAt(0, 0, 0);
  scene.add(sun);
  const haloTex = radialTexture('rgba(255,176,84,0.9)', 'rgba(255,140,50,0)');
  const halo = new T.Sprite(new T.SpriteMaterial({
    map: haloTex, transparent: true, depthWrite: false, fog: false, opacity: 0.95,
  }));
  halo.scale.set(760, 760, 1);
  halo.position.copy(sunPos);
  scene.add(halo);
  const coreHalo = new T.Sprite(new T.SpriteMaterial({
    map: radialTexture('rgba(255,236,190,0.95)', 'rgba(255,200,110,0)'),
    transparent: true, depthWrite: false, fog: false,
  }));
  coreHalo.scale.set(300, 300, 1);
  coreHalo.position.copy(sunPos);
  scene.add(coreHalo);

  // Distant mountain ranges behind the mesa ring: near ridge darker
  // blue-violet, far ridge paler (aerial perspective), both fog-hazed.
  scene.add(ridgeRing(950, 34, 150, 0x6d74b4, 3.1));
  scene.add(ridgeRing(1200, 60, 230, 0x939bc9, 7.7));

  // Layered soft cloud clusters: bright warm tops, golden-lit undersides,
  // three opacity tiers so nearer banks read denser than far wisps.
  const clouds = new T.Group();
  const topMats = [0.96, 0.85, 0.68].map((o) => new T.MeshLambertMaterial({
    color: 0xfff6e6, emissive: 0xffe3bb, emissiveIntensity: 0.55,
    flatShading: true, transparent: true, opacity: o,
  }));
  const underMats = [0.9, 0.78, 0.6].map((o) => new T.MeshLambertMaterial({
    color: 0xf7c489, emissive: 0xe88f4a, emissiveIntensity: 0.5,
    flatShading: true, transparent: true, opacity: o,
  }));
  const puff = new T.SphereGeometry(1, 10, 8);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 32; i++) {
    const cloud = new T.Group();
    const tier = i % 3;
    const n = 4 + Math.floor(rnd() * 5);
    for (let j = 0; j < n; j++) {
      const s = 15 + rnd() * 30;
      const p = new T.Mesh(puff, topMats[tier]);
      // Wide, flat banks: long horizontal spread, shallow verticals, so a
      // cluster never stacks into a mushroom cap on a stem.
      p.scale.set(s * 2.1, s * 0.42, s * 1.05);
      p.position.set(j * 34 - n * 17 + rnd() * 14, 2 + rnd() * 4, rnd() * 20 - 10);
      cloud.add(p);
      // Warm underside shelf, same footprint as the top, tucked just
      // beneath it — a lit rim, never a dangling stem.
      if (j % 2 === 0) {
        const u = new T.Mesh(puff, underMats[tier]);
        u.scale.set(s * 2.0, s * 0.3, s * 1.0);
        u.position.set(p.position.x + 3, p.position.y - s * 0.34, p.position.z);
        cloud.add(u);
      }
    }
    const a = rnd() * Math.PI * 2, r = 620 + rnd() * 620;
    cloud.position.set(Math.cos(a) * r, 300 + rnd() * 190, Math.sin(a) * r);
    cloud.rotation.y = rnd() * Math.PI;
    const cs = 0.62 + rnd() * 0.8;
    cloud.scale.set(cs, cs * (0.8 + rnd() * 0.4), cs);
    clouds.add(cloud);
  }
  scene.add(clouds);

  // Warm hemisphere bounce + low sun key light matching SUN_DIR, so long
  // golden shadows rake across the salt toward the camera at cover pose.
  const hemi = new T.HemisphereLight(0x9fc8e8, 0xf2cf9e, 0.85);
  scene.add(hemi);
  const sunLight = new T.DirectionalLight(0xffb36b, 2.45);
  sunLight.position.copy(SUN_DIR).multiplyScalar(420);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -175; sunLight.shadow.camera.right = 175;
  sunLight.shadow.camera.top = 175; sunLight.shadow.camera.bottom = -175;
  sunLight.shadow.camera.near = 40; sunLight.shadow.camera.far = 1100;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);
  scene.add(sunLight.target);

  return { clouds, sunLight, hemi, sunDir: SUN_DIR.clone() };
}

export function radialTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
