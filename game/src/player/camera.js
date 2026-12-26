// camera.js — third-person orbit camera: mouse drag to look, wheel to zoom,
// smooth follow with speed-based pull-back so landmarks frame the distance.

const T = window.THREE;

export function buildCameraRig(canvas) {
  const camera = new T.PerspectiveCamera(55, innerWidth / innerHeight, 0.5, 3200);
  const rig = {
    camera,
    yaw: 2.85, pitch: 0.34, dist: 26, targetDist: 26,
    focus: new T.Vector3(),
    locked: false, // screenshot poses pin the camera
  };

  let dragging = false, lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', (ev) => {
    dragging = true; lastX = ev.clientX; lastY = ev.clientY;
  });
  addEventListener('pointerup', () => { dragging = false; });
  addEventListener('pointermove', (ev) => {
    if (!dragging || rig.locked) return;
    rig.yaw -= (ev.clientX - lastX) * 0.0052;
    rig.pitch = T.MathUtils.clamp(rig.pitch + (ev.clientY - lastY) * 0.004, 0.06, 1.15);
    lastX = ev.clientX; lastY = ev.clientY;
  });
  addEventListener('wheel', (ev) => {
    if (rig.locked) return;
    rig.targetDist = T.MathUtils.clamp(rig.targetDist + Math.sign(ev.deltaY) * 3.5, 12, 64);
  }, { passive: true });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  });

  rig.update = (target, speedKmh, dt) => {
    if (rig.locked) return;
    const wanted = rig.targetDist + Math.min(16, speedKmh * 0.16);
    rig.dist += (wanted - rig.dist) * Math.min(1, dt * 2.4);
    rig.focus.lerp(target, Math.min(1, dt * 7));
    const cp = Math.cos(rig.pitch), sp = Math.sin(rig.pitch);
    camera.position.set(
      rig.focus.x - Math.sin(rig.yaw) * cp * rig.dist,
      rig.focus.y + sp * rig.dist + 2.2,
      rig.focus.z - Math.cos(rig.yaw) * cp * rig.dist,
    );
    camera.lookAt(rig.focus.x, rig.focus.y + 3.2, rig.focus.z);
  };

  rig.pin = (pos, lookAt) => {
    rig.locked = true;
    camera.position.copy(pos);
    camera.lookAt(lookAt);
  };

  return rig;
}
