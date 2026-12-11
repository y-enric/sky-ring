/* 비행기 3종과 조종사 4명의 로우폴리 모델. 기수는 -Z 방향. */
window.Hangar = (function(){
  // speed: 순항 속도, turn: 선회력, hp: 체력, bars: 선택 화면 능력치(1~3)
  const planes = {
    swift:  {speed:60, turn:1.35, hp:3, bars:[2,2,2], color:'#e8483f'},
    falcon: {speed:74, turn:1.2,  hp:2, bars:[3,1,1], color:'#2f7de1'},
    bumble: {speed:52, turn:1.55, hp:4, bars:[1,3,3], color:'#f5b700'}
  };
  const pilots = { cat:{}, rabbit:{}, penguin:{}, bear:{} };

  const mats = new Map();
  function mat(c){
    if (!mats.has(c)) mats.set(c, new THREE.MeshPhongMaterial({color:c, flatShading:true}));
    return mats.get(c);
  }
  function add(group, geo, color, x,y,z){
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x,y,z); group.add(m); return m;
  }
  const box = (w,h,d) => new THREE.BoxGeometry(w,h,d);
  const ball = r => new THREE.SphereGeometry(r,9,7);
  const cone = (r,h,s) => new THREE.ConeGeometry(r,h,s||7);
  function tube(front, back, len){ const g = new THREE.CylinderGeometry(front, back, len, 8); g.rotateX(-Math.PI/2); return g; }

  function pilot(id){
    const g = new THREE.Group();
    const look = {
      cat:     {head:0xf2a65a, muzzle:0xfff1de, scarf:0x2a9d8f},
      rabbit:  {head:0xf7f3f5, muzzle:0xffffff, scarf:0xe63977},
      penguin: {head:0x25324a, muzzle:0xffffff, scarf:0xe8483f},
      bear:    {head:0x8a5a3b, muzzle:0xe5c29f, scarf:0xf4d35e}
    }[id];
    add(g, new THREE.CylinderGeometry(0.4,0.55,0.55,8), look.head, 0,0.1,0);
    add(g, new THREE.CylinderGeometry(0.5,0.5,0.18,9), look.scarf, 0,0.36,0);
    add(g, box(0.22,0.09,0.9), look.scarf, 0.25,0.34,0.65).rotation.y = 0.25;
    add(g, ball(0.64), look.head, 0,0.95,0);
    // 얼굴
    if (id === 'penguin'){
      add(g, ball(0.46), 0xffffff, 0,0.88,-0.25);
      const beak = add(g, cone(0.17,0.42,5), 0xff9f1c, 0,0.82,-0.82); beak.rotation.x = -Math.PI/2;
    } else {
      add(g, ball(0.27), look.muzzle, 0,0.79,-0.51).scale.set(1.1,0.8,0.9);
      add(g, ball(0.09), 0x2b1b17, 0,0.87,-0.76);
    }
    const eyeZ = id === 'penguin' ? -0.69 : -0.58;
    [-1,1].forEach(s => add(g, ball(0.09), 0x14141c, s*0.22,1.06,eyeZ));
    // 귀
    [-1,1].forEach(s => {
      if (id === 'cat'){
        add(g, cone(0.23,0.46,4), look.head, s*0.38,1.55,0).rotation.z = -s*0.3;
        add(g, cone(0.11,0.24,4), 0xffa7b8, s*0.37,1.52,-0.13).rotation.z = -s*0.3;
      } else if (id === 'rabbit'){
        const ear = add(g, ball(0.2), look.head, s*0.27,1.88,0.05); ear.scale.set(0.9,2.7,0.6); ear.rotation.z = -s*0.14;
        const inner = add(g, ball(0.11), 0xffa7b8, s*0.27,1.9,-0.07); inner.scale.set(0.9,3.4,0.5); inner.rotation.z = -s*0.14;
      } else if (id === 'bear'){
        add(g, ball(0.24), look.head, s*0.46,1.47,0);
        add(g, ball(0.12), look.muzzle, s*0.46,1.47,-0.17);
      }
    });
    // 이마에 올린 고글
    add(g, box(1.16,0.1,0.1), 0x4a3426, 0,1.37,-0.38);
    [-1,1].forEach(s => add(g, ball(0.15), 0x7fd8ff, s*0.2,1.38,-0.46));
    return g;
  }

  function build(planeId, pilotId){
    const g = new THREE.Group();
    let prop = null, flame = null;
    if (planeId === 'falcon'){
      add(g, tube(0.7,0.55,6), 0x2f7de1, 0,0,0);
      const nose = add(g, cone(0.7,2.6,8), 0xdfeaff, 0,0,-4.3); nose.rotation.x = -Math.PI/2;
      [-1,1].forEach(s => {
        add(g, box(4.6,0.16,1.7), 0xdfeaff, s*2.2,0,0.4).rotation.y = -s*0.45;
        add(g, box(0.9,0.2,1.2), 0xff9f1c, s*4.2,0,1.35).rotation.y = -s*0.45;
        add(g, box(0.14,1.5,1.1), 0x2f7de1, s*0.75,0.75,2.6).rotation.z = -s*0.35;
        add(g, box(1.7,0.12,0.8), 0xdfeaff, s*1.2,0,2.8);
      });
      add(g, tube(0.5,0.6,0.6), 0x333a46, 0,0,3.2);
      flame = new THREE.Mesh(cone(0.42,2,8), new THREE.MeshBasicMaterial({color:0xffb02e}));
      flame.rotation.x = Math.PI/2; flame.position.set(0,0,4.5); g.add(flame);
    } else {
      const biplane = planeId === 'bumble';
      const main = biplane ? 0xf5b700 : 0xe8483f, trim = biplane ? 0x2b2b2b : 0xfff4e0;
      add(g, tube(biplane?0.95:0.8, 0.3, 6), main, 0,0,0);
      const nose = add(g, cone(biplane?0.95:0.8, 1.2, 8), 0xffffff, 0,0,-3.6); nose.rotation.x = -Math.PI/2;
      const span = biplane ? 8.2 : 9;
      const wings = biplane ? [[-0.35,-1.2],[2.75,-1.8]] : [[0.1,-0.8]];
      wings.forEach(([y,z]) => {
        add(g, box(span,0.18,1.6), biplane?0xffd23f:trim, 0,y,z);
        [-1,1].forEach(s => add(g, box(0.9,0.2,1.65), biplane?trim:main, s*(span/2-0.4),y+0.02,z));
      });
      if (biplane){
        [-1,1].forEach(s => add(g, box(0.14,3.1,0.14), trim, s*3,1.2,-1.5).rotation.x = -0.19);
        [-0.9,0.9].forEach(z => add(g, tube(1,1,0.35), trim, 0,0,z+0.9));
      }
      add(g, box(3.4,0.14,0.9), biplane?0xffd23f:trim, 0,0.15,2.6);
      add(g, box(0.15,1.5,1), main, 0,0.85,2.6);
      prop = add(g, box(3,0.22,0.08), 0x333333, 0,0,-4.3);
    }
    // 열린 조종석과 바람막이
    add(g, new THREE.CylinderGeometry(0.72,0.72,0.2,10), 0x2a2320, 0,0.68,0.3);
    const glass = new THREE.Mesh(box(1,0.55,0.08), new THREE.MeshPhongMaterial({color:0x9fe0ff, transparent:true, opacity:0.45}));
    glass.position.set(0,0.95,-0.65); glass.rotation.x = 0.45; g.add(glass);
    if (pilotId){ const rider = pilot(pilotId); rider.position.set(0,0.6,0.35); g.add(rider); }
    return {group:g, prop, flame};
  }

  // 선택 화면에 쓰는 그림: 게임 속 모델을 그대로 촬영한다
  function portraits(){
    const r = new THREE.WebGLRenderer({antialias:true, alpha:true});
    r.setSize(192, 192);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x556070, 0.85));
    const sun = new THREE.DirectionalLight(0xfff0d0, 0.65); sun.position.set(-1,1.5,-1); scene.add(sun);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    function shoot(obj, from, at){
      scene.add(obj);
      cam.position.set(...from); cam.lookAt(...at);
      r.render(scene, cam);
      const url = r.domElement.toDataURL();
      scene.remove(obj);
      return url;
    }
    const out = {planes:{}, pilots:{}};
    Object.keys(pilots).forEach(id => out.pilots[id] = shoot(pilot(id), [-1.35,1.8,-4.3], [0,1.2,0]));
    Object.keys(planes).forEach(id => out.planes[id] = shoot(build(id).group, [-11,9,-14], [0,0,-0.2]));
    r.dispose(); r.forceContextLoss();
    return out;
  }

  return {planes, pilots, build, portraits};
})();
