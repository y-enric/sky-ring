/* 배경음악과 엔진 소리. 녹음 파일 없이 Web Audio 로 합성한다. */
window.Sound = (function(){
  const BEAT = 60/112, STEP = BEAT/2;          // 8분음표
  const hz = m => 440 * Math.pow(2, (m-69)/12);

  // 8마디 반복. 코드(근음 MIDI, 3도 간격)와 멜로디(8분음표 칸마다 음, 0 = 쉼, -1 = 앞 음 늘이기)
  const CHORDS = [[48,4],[43,4],[45,3],[41,4],[48,4],[43,4],[41,4],[43,4]];
  const MELODY = [
    76,-1,79,-1,84,-1,79,76,   74,-1,-1,71,74,-1,79,-1,
    81,-1,79,76,72,-1,76,-1,   77,-1,-1,76,72,-1,-1,0,
    76,-1,79,-1,84,-1,86,84,   83,-1,79,-1,74,-1,79,-1,
    81,-1,84,81,77,-1,81,-1,   79,-1,-1,-1,74,-1,-1,0
  ];

  function engineRig(ctx, out, noise){
    // 프로펠러: 낮은 톱니파를 빠르게 떨리게 한다. 제트: 걸러낸 바람 소리.
    const gain = ctx.createGain(); gain.gain.value = 0; gain.connect(out);
    const prop = ctx.createGain(), jet = ctx.createGain(); prop.connect(gain); jet.connect(gain);
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 420;
    const flutter = ctx.createGain(); flutter.gain.value = 0.7;
    low.connect(flutter).connect(prop);
    const a = ctx.createOscillator(), b = ctx.createOscillator(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    a.type = 'sawtooth'; b.type = 'square'; a.frequency.value = 72; b.frequency.value = 36.4;
    lfo.frequency.value = 19; depth.gain.value = 0.3;
    lfo.connect(depth).connect(flutter.gain);
    a.connect(low); b.connect(low);
    const wind = ctx.createBufferSource(); wind.buffer = noise; wind.loop = true;
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 700; band.Q.value = 0.8;
    wind.connect(band).connect(jet);
    const whine = ctx.createOscillator(), wg = ctx.createGain(); whine.frequency.value = 420; wg.gain.value = 0.12;
    whine.connect(wg).connect(jet);
    [a,b,lfo,wind,whine].forEach(n => n.start());
    return function set(on, ratio, kind, t){
      const falcon = kind === 'falcon', base = kind === 'bumble' ? 58 : 72;
      gain.gain.setTargetAtTime(on ? 0.05 + Math.max(0, ratio-1)*0.03 : 0, t, 0.15);
      prop.gain.setTargetAtTime(falcon ? 0 : 1, t, 0.05);
      jet.gain.setTargetAtTime(falcon ? 1.6 : 0, t, 0.05);
      a.frequency.setTargetAtTime(base*ratio, t, 0.12);
      b.frequency.setTargetAtTime(base*ratio/2 + 0.4, t, 0.12);
      lfo.frequency.setTargetAtTime(19*ratio, t, 0.12);
      low.frequency.setTargetAtTime(420*ratio, t, 0.12);
      band.frequency.setTargetAtTime(700*ratio*ratio, t, 0.12);
      whine.frequency.setTargetAtTime(420*ratio, t, 0.12);
    };
  }

  // ctx 를 받아 한 벌의 음향 장치를 만든다 (검사 때는 OfflineAudioContext 를 넣는다)
  function rig(ctx){
    const master = ctx.createGain(); master.connect(ctx.destination);
    const music = ctx.createGain(); music.gain.value = 0.8; music.connect(master);
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1;

    function note(midi, t, len, type, vol){
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = hz(midi);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t+len);
      o.connect(g).connect(music); o.start(t); o.stop(t+len+0.02);
    }
    function hit(t, len, freq, type, vol){
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; f.type = type; f.frequency.value = freq;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t+len);
      s.connect(f).connect(g).connect(music); s.start(t, Math.random()*0.5); s.stop(t+len);
    }
    // step 번째 8분음표를 시각 t 에 연주한다
    function schedule(step, t, drums){
      const i = step % MELODY.length, beat = i % 8;
      const [root, third] = CHORDS[Math.floor(i/8)];
      const m = MELODY[i];
      if (m > 0){
        let hold = 1;
        while (MELODY[(i+hold) % MELODY.length] === -1) hold++;
        note(m, t, STEP*hold*1.1, 'triangle', 0.11);
        note(m+12, t, STEP*0.9, 'sine', 0.025);
      }
      if (beat === 0 || beat === 3 || beat === 4 || beat === 6) note(root - (beat === 6 ? -7 : 0), t, STEP*1.6, 'triangle', 0.13);
      note(root + 12 + [0,third,7,third][beat % 4], t, STEP*0.8, 'sine', 0.045);
      if (drums){
        if (beat % 4 === 0) note(36, t, 0.14, 'sine', 0.22);
        if (beat % 4 === 2) hit(t, 0.12, 1800, 'bandpass', 0.09);
        hit(t, 0.04, 7000, 'highpass', beat % 2 ? 0.05 : 0.025);
      }
    }
    return {master, music, schedule, engine:engineRig(ctx, master, noise)};
  }

  let ctx = null, r = null, step = 0, next = 0, drums = false, muted = false;
  function pump(){
    if (!ctx || ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.25){ r.schedule(step++, next, drums); next += STEP; }
  }

  return {
    rig, STEP, length: MELODY.length,
    // 첫 클릭/키 입력 때 부른다. 효과음을 이어 붙일 {ctx, out} 을 돌려준다.
    start(){
      if (!ctx){
        try { ctx = new (window.AudioContext||window.webkitAudioContext)(); } catch(e){ return null; }
        r = rig(ctx);
        r.master.gain.value = muted ? 0 : 1;
        setInterval(pump, 60);
        document.addEventListener('visibilitychange', () => document.hidden ? ctx.suspend() : ctx.resume());
      }
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
      return {ctx, out:r.master};
    },
    mute(v){ muted = v; if (r) r.master.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, 0.02); },
    // 매 프레임: 게임 상태에 맞춰 음악 크기와 엔진 소리를 바꾼다
    update(state, ratio, plane){
      if (!r) return;
      const t = ctx.currentTime;
      drums = state === 'playing';
      r.music.gain.setTargetAtTime(state === 'paused' || state === 'over' ? 0.3 : state === 'playing' ? 0.65 : 0.85, t, 0.2);
      r.engine(state === 'playing' || state === 'intro', ratio, plane, t);
    }
  };
})();
