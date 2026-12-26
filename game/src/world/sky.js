// sky.js — bright golden noon: gradient dome, sun disc with halo, drifting
// flat-bottomed clouds, warm distance fog and the key light with shadows.

const T = window.THREE;

export function buildSky(scene) {
  scene.fog = new T.Fog(0xf3e2c2, 380, 1150);

  const dome = new T.Mesh(
    new T.SphereGeometry(1600, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new T.Color(0x2f7fd0) },
        mid: { value: new T.Color(0x9fd4ef) },
        low: { value: new T.Color(0xffe9c4) },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 low;',
        'void main(){ float h = normalize(vP).y;',
        ' vec3 c = h > 0.18 ? mix(mid, top, smoothstep(0.18, 0.75, h))',
        '                    : mix(low, mid, smoothstep(-0.04, 0.18, h));',
        ' gl_FragColor = vec4(c, 1.0); }',
      ].join('\n'),
    }),
  );
  scene.add(dome);

  // Sun disc + halo sprite high in the south-east.
  const sunPos = new T.Vector3(620, 780, 420);
  const sun = new T.Mesh(
    new T.CircleGeometry(58, 40),
    new T.MeshBasicMaterial({ color: 0xfff6d8, fog: false }),
  );
  sun.position.copy(sunPos);
  sun.lookAt(0, 0, 0);
  scene.add(sun);
  const haloTex = radialTexture('rgba(255,214,110,0.85)', 'rgba(255,214,110,0)');
  const halo = new T.Sprite(new T.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, fog: false }));
  halo.scale.set(520, 520, 1);
  halo.position.copy(sunPos);
  scene.add(halo);

  const clouds = new T.Group();
  const cloudMat = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdfeaf2, flatShading: true, transparent: true, opacity: 0.95 });
  const puff = new T.SphereGeometry(1, 10, 8);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 26; i++) {
    const cloud = new T.Group();
    const n = 4 + Math.floor(rnd() * 4);
    for (let j = 0; j < n; j++) {
      const p = new T.Mesh(puff, cloudMat);
      const s = 16 + rnd() * 30;
      p.scale.set(s * 1.45, s * 0.66, s);
      p.position.set(j * 22 - n * 11 + rnd() * 10, rnd() * 5, rnd() * 16 - 8);
      cloud.add(p);
    }
    const a = rnd() * Math.PI * 2, r = 520 + rnd() * 620;
    cloud.position.set(Math.cos(a) * r, 210 + rnd() * 130, Math.sin(a) * r);
    clouds.add(cloud);
  }
  scene.add(clouds);

  const hemi = new T.HemisphereLight(0xbfe3ff, 0xf2e3c2, 0.95);
  scene.add(hemi);
  const sunLight = new T.DirectionalLight(0xfff1cf, 2.15);
  sunLight.position.set(260, 340, 180);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -170; sunLight.shadow.camera.right = 170;
  sunLight.shadow.camera.top = 170; sunLight.shadow.camera.bottom = -170;
  sunLight.shadow.camera.near = 40; sunLight.shadow.camera.far = 900;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);
  scene.add(sunLight.target);

  return { clouds, sunLight };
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
