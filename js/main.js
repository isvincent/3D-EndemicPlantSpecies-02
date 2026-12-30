/** 主程式：串接 3D 場景、語音導覽、音景、介面與 PWA。 */
import { World } from './scene/world.js';
import { SeedLab } from './scene/lab.js';
import { Narrator } from './audio/narrator.js';
import { Soundscape } from './audio/soundscape.js';
import { UI } from './ui/ui.js';
import { buildTour, ZONES, SPECIES, PEOPLE, MACHINES, zoneById } from './data/content.js';

const $ = (s) => document.querySelector(s), body = document.body; body.classList.add('introing');
const tour = { steps: buildTour(false), i: 0, active: false }; let ui = null, world = null, manualTalk = false;
const snd = new Soundscape();
const nar = new Narrator({
  sub: (s, who) => { const e = $('#sub span'); if (s) { e.textContent = who ? `${who}：${s}` : s; e.classList.add('on'); } else e.classList.remove('on'); },
  state: (p) => { body.classList.toggle('playing', p); $('#play').setAttribute('aria-label', p ? '暫停語音導覽' : '播放語音導覽'); snd.duck(p); if (!p && world?.sites) for (const k in world.sites.people) world.sites.people[k].talk(false); },
  voices: (v, cur) => { const s = $('#voice'); s.innerHTML = ''; if (!v.length) { s.append(new Option('找不到臺灣語音', '')); $('#voicenote').textContent = '這臺裝置沒有安裝臺灣華語（zh-TW）語音，導覽會以字幕自動播放。建議改用 Microsoft Edge 或 Google Chrome 開啟，或在系統設定中加入「中文（臺灣）」語音。'; } else { v.forEach((q) => s.append(new Option(q.name.replace(/Microsoft |\(Natural\)|Online| - Chinese.*/g, '').trim() || q.name, q.voiceURI, false, q.voiceURI === cur))); $('#voicenote').textContent = '只列出臺灣華語（zh-TW）語音，已自動選擇最自然的一種。'; } }
});

const app = {
  get world() { return world; }, progress(p) { if (world) world.progress = p; else app._p = p; }, click() { snd.play('tap'); },
  planted: () => world?.sites?.pots.filter((p) => p.done).length || 0, machineOn: (k) => !!world?.sites?.state[k]?.on,
  leaveTour() { tour.active = false; nar.stop(); manualTalk = false; now(); },
  goZone(id) { app.leaveTour(); jumpTourTo(id, 'intro'); snd.setZone(id); snd.play('go'); ui.show(id, ui.tab === 'plant' && zoneById[id].species.length ? 'plant' : 'know', { quiet: true }); world.go(id === 'overview' ? 'overview' : `zone:${id}`, { drift: true }); now(); },
  goSpecies(id) { app.leaveTour(); jumpTourTo(SPECIES[id].zone, 'species', id); snd.setZone(SPECIES[id].zone); snd.play('tap'); ui.show(SPECIES[id].zone, 'plant', { species: id }); world.go(`species:${id}`, { drift: true }); now(); },
  saySpecies(id) { app.leaveTour(); jumpTourTo(SPECIES[id].zone, 'species', id); world.go(`species:${id}`, { drift: true }); manualTalk = true; nar.speak(SPECIES[id].say); now(); },
  meet(id) { app.leaveTour(); const p = PEOPLE[id]; snd.setZone(p.zone); ui.reply = ''; ui.show(p.zone, 'meet', { person: id }); world.sites.people[id].greet(); world.go(`person:${id}`); app.talk(id, p.hi, true); },
  talk(id, text, keep) { if (!keep) world.go(`person:${id}`); const q = world.sites.people[id]; manualTalk = true; tour.active = false; nar.speak(text, { who: PEOPLE[id].name, pitch: PEOPLE[id].pitch }); q.talk(true); now(); },
  machine(id, move = true) { const on = world.toggle(id), m = MACHINES[id]; snd.play(on ? 'on' : 'off'); ui.toast(`${m.name}：${on ? m.on : m.off}`); if (move) { if (nar.playing) nar.pause(); tour.active = false; ui.show(m.zone, 'meet', { quiet: true }); } world.go(`machine:${id}`); now(); },
  quiz(ok) { snd.play(ok ? 'ok' : 'no'); }, bands() { world.showBands(!world.bands); return world.bands; }, warm(d) { world.setWarming(d); },
  onMode(m) { if (!world?.sites) return; if (manualTalk) { nar.stop(); manualTalk = false; } else if (m !== 'guide') $('#sub span').classList.remove('on'); if (m === 'dash') { if (nar.playing) nar.pause(); tour.active = false; world.go('overview2'); } if (m === 'lab') { if (nar.playing) nar.pause(); tour.active = false; ui.setZone('hub'); world.go('lab'); } now(); },
  seePots() { world.go('action:subtropical'); }, plantOne() { world.go('action:subtropical').then(() => world.plant()); },
  async drop(t, w) { try { world.go('lab'); await world.lab.drop(t, w, (r) => { ui.labResult(r); snd.play('ok'); }); } catch (e) { console.error(e); ui.busy = false; ui.render(); ui.toast('物理引擎載入失敗，請檢查網路後再試一次。'); } },
  async share() { const d = { title: document.title, text: '一座山，走過半個地球。一起認識臺灣特有植物。', url: location.href.split('#')[0] }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); ui.toast('網址已複製'); } } catch { /* 使用者取消 */ } },
  tap(t) { if (t.type === 'species') app.goSpecies(t.id); else if (t.type === 'person') app.meet(t.id); else if (t.type === 'machine') app.machine(t.id); else if (t.type === 'zone') app.goZone(t.id); else if (t.type === 'cable') ride(true); else if (t.type === 'screen') { snd.play('tap'); if (nar.playing) nar.pause(); if (t.id === 'hub') ui.setMode('card'); else { const st = zoneById[t.id].station; if (st) ui.stn = st; ui.setMode('dash'); } if (body.classList.contains('folded')) ui.fold(false); } }
};
function jumpTourTo(zone, kind, sp) { const i = tour.steps.findIndex((s) => s.zone === zone && s.kind === kind && (!sp || s.species === sp)); if (i >= 0) tour.i = i; }
function now() { const s = tour.steps[tour.i]; $('#now b').textContent = s.kind === 'intro' || s.zone === 'overview' ? s.title : `${zoneById[s.zone].name}：${s.title}`; $('#now span').textContent = `第 ${tour.i + 1} 段，共 ${tour.steps.length} 段`; $('#now em').style.width = `${(tour.i + 1) / tour.steps.length * 100}%`; }
let gap = 0, waiting = false;
function step(i, talk = true) {
  clearTimeout(gap); waiting = false; tour.i = Math.max(0, Math.min(tour.steps.length - 1, i)); const s = tour.steps[tour.i]; nar.stop(); manualTalk = false; now(); snd.setZone(s.zone); ui.showStep(s); world.go(s.shot, { drift: true }); if (s.kind === 'belief') { const id = Object.keys(PEOPLE).find((k) => PEOPLE[k].zone === s.zone); world.sites.people[id].greet(); }
  if (!talk) return; tour.active = true; nar.speak(s.text, { end: () => { if (!tour.active) return; if (tour.i < tour.steps.length - 1) { waiting = true; gap = setTimeout(() => { waiting = false; if (tour.active) step(tour.i + 1); }, 1000); } else { tour.active = false; ui.toast('導覽完成。製作一張守護承諾卡吧！'); ui.setMode('card'); world.go('overview', { drift: true }); tour.i = 0; now(); } } });
}
function ride(on) { app.leaveTour(); if (on) { world.ride(true); snd.setZone('conifer'); $('[data-act=ride] span').textContent = '下車'; $('[data-act=ride]').setAttribute('aria-pressed', 'true'); ui.fold(true); ui.toast('拖曳畫面可以轉頭看風景，全程約一分鐘'); } else { const m = world.altitude(); world.exitRide(); app.goZone(m < 500 ? 'tropical' : m < 1500 ? 'subtropical' : m < 2500 ? 'cloudforest' : m < 3600 ? 'conifer' : 'alpine'); } }

const tools = {
  panorama() { app.leaveTour(); snd.setZone('overview'); if (ui.mode !== 'guide') ui.setMode('guide'); ui.show('overview', 'know', { quiet: true }); world.go('overview', { drift: true }); },
  ride() { ride(!world.riding); },
  async map() { $('#mapdlg').showModal(); if (nar.playing) nar.pause(); try { const m = await import('./ui/map.js'); await m.openMap((id) => { $('#mapdlg').close(); app.goSpecies(id); }); } catch (e) { console.error(e); $('#map').textContent = '地圖需要網路連線才能載入。'; } },
  light(b) { b.querySelector('span').textContent = world.cycleMode(); }, sound(b) { const on = snd.toggle(); b.setAttribute('aria-pressed', on); },
  help() { $('#helpdlg').showModal(); }, install() { deferred?.prompt(); deferred = null; $('[data-act=install]').hidden = true; }
};
let deferred = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('[data-act=install]').hidden = false; });
$('#helpdlg .hb').innerHTML = `<table><tr><td>旋轉畫面</td><td>滑鼠左鍵拖曳，手機用單指滑動</td></tr><tr><td>縮放</td><td>滑鼠滾輪，手機用雙指開合</td></tr><tr><td>平移</td><td>滑鼠右鍵拖曳，手機用雙指移動</td></tr><tr><td>自動導覽</td><td>按下方的播放鍵，會依序走過各海拔並朗讀解說。空白鍵可播放或暫停，左右方向鍵可換段</td></tr><tr><td>手動導覽</td><td>點選海拔尺、場景標籤、植物、人物、設備或螢幕</td></tr><tr><td>搬動花盆</td><td>在亞熱帶溪谷按住花盆，拖到粉紅色圓圈放開</td></tr><tr><td>回到全景</td><td>按上方的「回到全景」</td></tr><tr><td>語音</td><td>使用裝置內建的臺灣華語（zh-TW）語音。Microsoft Edge 的語音最自然</td></tr></table>`;

async function boot() {
  const web = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })(); if (!web) { $('#load span').textContent = '這個瀏覽器不支援 WebGL 2，請更新瀏覽器或開啟硬體加速。'; return; }
  let lf = 0, tipT = $('#tip');
  world = new World($('#stage'), {
    onFrame: () => { if (++lf % 2 || body.classList.contains('introing')) return; ui.labels(world.riding ? [] : world.labels()); if (lf % 12 === 0) ui.setAlt(world.altitude()); }, onTap: (t) => app.tap(t), onManual: () => {}, onRide: (end) => { $('[data-act=ride] span').textContent = '搭纜車'; $('[data-act=ride]').setAttribute('aria-pressed', 'false'); if (!ui.narrow) ui.fold(false); if (end) app.goZone('alpine'); },
    onHover: (h, x, y) => { if (!h) { tipT.style.opacity = 0; return; } const n = { species: () => SPECIES[h.id].name, person: () => `和${PEOPLE[h.id].name}說話`, machine: () => `操作${MACHINES[h.id].name}`, screen: () => '查看儀表板', pot: () => '拖曳花盆到圓圈', cable: () => '搭乘纜車' }[h.type]; tipT.textContent = n ? n() : ''; tipT.style.cssText = `opacity:1;transform:translate(${Math.min(x + 14, innerWidth - 170)}px,${y + 16}px);left:0;top:0`; },
    onPot: (k, n) => { snd.play(k === 'plant' ? 'plant' : 'tap'); if (k === 'plant') { const e = document.querySelector('#pots'); if (e) e.textContent = n; if (n >= 3) { ui.s.act.s2 = true; ui.save(); ui.toast('三株烏來杜鵑都回到溪岸了！'); if (ui.zone === 'subtropical' && ui.tab === 'do') ui.render(); } else ui.toast(`種下第 ${n} 株，還有 ${3 - n} 株`); } }
  });
  ui = new UI(app); await world.build((t, p) => { $('#load span').textContent = t; $('#load i').style.setProperty('--p', `${p * 100}%`); }); world.progress = app._p || world.progress; ui._sync(); world.lab = new SeedLab(world); ui.inset(); world.jump('overview'); ui.render(); now(); addEventListener('resize', () => ui.inset());
  const enter = (t) => { body.classList.remove('introing'); ui.inset(); $('#intro').classList.add('off'); snd.start().then(() => $('[data-act=sound]').setAttribute('aria-pressed', snd.on)); if (ui.narrow && !t) ui.fold(true); const h = location.hash.slice(1); if (t) step(0); else if (zoneById[h]) app.goZone(h); else { ui.show('overview', 'know', { quiet: true }); world.go('overview', { drift: true }); } };
  body.classList.remove('booting'); $('#load').hidden = true; $('#cta').hidden = false; $('#startTour').addEventListener('click', () => enter(true)); $('#startFree').addEventListener('click', () => enter(false)); $('#startTour').focus({ preventScroll: true });
  $('#play').addEventListener('click', () => { clearTimeout(gap); if (waiting) { waiting = false; tour.active = false; if (tour.i < tour.steps.length - 1) tour.i++; now(); } else if (nar.playing) nar.pause(); else if (nar.resume()) { if (!manualTalk) tour.active = true; } else step(tour.i); }); $('#next').addEventListener('click', () => step(tour.i + 1, tour.active || nar.playing)); $('#prev').addEventListener('click', () => step(tour.i - 1, tour.active || nar.playing));
  $('#opts').addEventListener('click', (e) => { const o = $('#optbox'); o.hidden = !o.hidden; e.currentTarget.setAttribute('aria-expanded', !o.hidden); }); $('#stage').addEventListener('pointerdown', () => { $('#optbox').hidden = true; }); $('#voice').addEventListener('change', (e) => nar.setVoice(e.target.value)); $('#rate').addEventListener('change', (e) => nar.setRate(+e.target.value)); $('#mute').addEventListener('change', (e) => nar.setMuted(e.target.checked)); $('#tourlen').addEventListener('change', (e) => { const c = tour.steps[tour.i], was = tour.active; tour.steps = buildTour(e.target.value === 'brief'); const n = tour.steps.findIndex((s) => s.zone === c.zone && s.title === c.title); tour.i = n >= 0 ? n : tour.steps.findIndex((s) => s.zone === c.zone); if (was) step(tour.i); else { nar.stop(); now(); } });
  $('#tools').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) tools[b.dataset.act](b); }); $('#brand').addEventListener('click', tools.panorama); document.querySelectorAll('dialog').forEach((d) => { d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); });
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) || document.querySelector('dialog[open]') || body.classList.contains('introing')) return; if (e.code === 'Space') { e.preventDefault(); $('#play').click(); } if (e.key === 'ArrowRight') $('#next').click(); if (e.key === 'ArrowLeft') $('#prev').click(); if (e.key === 'Escape' && world.riding) ride(false); });
  window.__app = { world, ui, nar, tour, step, app };
}
boot().catch((e) => { console.error(e); $('#load span').textContent = '載入失敗，請重新整理頁面。'; });
if ('serviceWorker' in navigator && !/^(localhost|127)/.test(location.hostname)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
void ZONES;
