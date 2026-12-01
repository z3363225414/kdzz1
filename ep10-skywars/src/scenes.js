// EP10 空岛战争 · 场景注册表（接入 scenes/skywars.js 全片 10 场景与双封面）。
import { TL } from './util.js';
import { SCENES_SKYWARS, placeholderScene, coverScene, cover43Scene } from './scenes/skywars.js';

export const SCENES = { ...SCENES_SKYWARS };
for (const s of TL.scenes) if (!SCENES[s.id]) SCENES[s.id] = placeholderScene;
SCENES.__cover = coverScene;
SCENES.__cover43 = cover43Scene;
window.__camProbe = t => {
  const s = TL.scenes.find(x => t >= x.start && t < x.end) || TL.scenes[TL.scenes.length - 1];
  const st = SCENES[s.id].frame(t, s);
  st.camera.updateMatrixWorld();
  const p = st.camera.position, d = st.camera.getWorldDirection(st.camera.position.clone());
  return [p.x, p.y, p.z, Math.atan2(d.x, -d.z), Math.asin(Math.max(-1, Math.min(1, d.y)))];
};
