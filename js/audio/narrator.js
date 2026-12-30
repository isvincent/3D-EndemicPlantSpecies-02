/** 臺灣華語（zh-TW）語音導覽：逐句朗讀、同步字幕、暫停續播、無語音時以字幕計時播放。 */
const PREFER = [/hsiaochen|曉臻/i, /hsiaoyu|曉雨/i, /google.*(臺灣|台灣|taiwan)/i, /mei-?jia|美佳/i, /natural|online/i, /hanhan|yating|雅婷/i, /yunjhe|雲哲|zhiwei/i];
export class Narrator {
  constructor(on) {
    this.on = on; this.synth = window.speechSynthesis; this.rate = 1; this.voices = []; this.uri = localStorage.getItem('voice') || ''; this.tok = 0; this.q = []; this.i = 0; this.playing = false; this.muted = false;
    if (this.synth) { this._load(); this.synth.addEventListener?.('voiceschanged', () => this._load()); setTimeout(() => this._load(), 1200); addEventListener('pagehide', () => this.synth.cancel()); }
  }
  _load() {
    const tw = (v) => /^zh[-_](tw|hant[-_]tw)/i.test(v.lang); const rank = (v) => { const i = PREFER.findIndex((r) => r.test(v.name)); return i < 0 ? 99 : i; };
    this.voices = this.synth.getVoices().filter(tw).sort((a, b) => rank(a) - rank(b)); this.on.voices?.(this.voices, this.voice?.voiceURI);
  }
  get voice() { return this.voices.find((v) => v.voiceURI === this.uri) || this.voices[0] || null; }
  get hasTaiwan() { return this.voices.length > 0; }
  setVoice(u) { this.uri = u; localStorage.setItem('voice', u); if (this.playing) this._restart(); }
  setRate(r) { this.rate = r; if (this.playing) this._restart(); }
  setMuted(m) { this.muted = m; if (this.playing) this._restart(); }
  static split(t) { return (t.match(/[^。！？；：]+[。！？；：]?/g) || [t]).map((s) => s.trim()).filter(Boolean); }
  speak(text, { pitch = 1, end, who } = {}) { this.stop(true); this.q = Narrator.split(text); this.i = 0; this.pitch = pitch; this.end = end; this.who = who; this.playing = true; this.on.state?.(true); this._next(this.tok); }
  _restart() { this.tok++; this.synth?.cancel(); clearTimeout(this.tm); const k = this.tok; setTimeout(() => this._next(k), 60); }
  _next(k) {
    if (k !== this.tok || !this.playing) return; if (this.i >= this.q.length) { this.playing = false; this.on.sub?.(''); this.on.state?.(false); const e = this.end; this.end = null; e?.(); return; }
    const s = this.q[this.i]; this.on.sub?.(s, this.who, (this.i + 1) / this.q.length); const est = s.length * 235 / this.rate + 500; const adv = () => { if (k !== this.tok) return; clearTimeout(this.tm); this.i++; this.tok = ++k; this._next(k); };
    if (!this.synth || this.muted || !this.voices.length) { this.tm = setTimeout(adv, est); return; }
    const u = this.u = new SpeechSynthesisUtterance(s.replace(/iNaturalist/g, 'i Naturalist')); u.voice = this.voice; u.lang = 'zh-TW'; u.rate = this.rate; u.pitch = this.pitch; u.onend = adv; u.onerror = (e) => { if (k !== this.tok || e.error === 'interrupted' || e.error === 'canceled') return; this.tm = setTimeout(adv, est); }; this.tm = setTimeout(() => { if (k === this.tok) { this.synth.cancel(); adv(); } }, est * 2.4 + 5000); this.synth.speak(u);
  }
  pause() { if (!this.playing) return; this.playing = false; this.tok++; clearTimeout(this.tm); this.synth?.cancel(); this.on.state?.(false); }
  resume() { if (this.playing || this.i >= this.q.length) return false; this.playing = true; this.on.state?.(true); const k = ++this.tok; setTimeout(() => this._next(k), 60); return true; }
  stop(silent) { this.tok++; this.playing = false; clearTimeout(this.tm); this.synth?.cancel(); this.q = []; this.i = 0; this.end = null; if (!silent) { this.on.sub?.(''); this.on.state?.(false); } }
}
