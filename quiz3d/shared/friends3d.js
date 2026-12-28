/* shared/friends3d.js — 네 친구(기사 · 곰 모자 · 도적 · 마법사) 모델을 불러와 움직이게 함. 모델은 assets/3d/runners/ (KayKit, CC0) */
import { T } from '../assets/3d/kit.js';

export async function friends(list) {
  const files = await Promise.all(list.map(function (p) { return new T.GLTFLoader().loadAsync('../../assets/3d/runners/' + p.model + '.glb'); }));
  return files.map(function (file, i) {
    const g = new T.Group(), mixer = new T.AnimationMixer(file.scene), clips = {}; let now = null;
    file.scene.traverse(function (m) { if (m.isMesh) { m.frustumCulled = false; m.material = new T.MeshLambertMaterial({ map: m.material.map }); } });
    const ring = new T.Mesh(new T.CircleGeometry(0.75, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: list[i].color, transparent: true, opacity: 0.6, depthWrite: false })); ring.position.y = 0.03;
    file.animations.forEach(function (a) { clips[a.name] = mixer.clipAction(a); });
    clips.Hit_A.setLoop(T.LoopOnce); clips.Hit_A.clampWhenFinished = true;
    g.add(file.scene, ring);
    const play = function (name) {
      if (now === name && name !== 'Hit_A') return;
      const prev = clips[now]; clips[name].reset().fadeIn(0.15).play(); if (prev && prev !== clips[name]) prev.fadeOut(0.15); now = name;
    };
    mixer.addEventListener('finished', function () { play('Idle'); });
    play('Idle');
    return { g: g, play: play, step: function (dt) { mixer.update(dt); } };
  });
}
