type SceneAudioKey = 'ambient' | 'projector' | 'film' | 'tape' | 'vinyl' | 'ink';

export class CinemaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isEnabled = false;
  private tracks = new Map<SceneAudioKey, { gain: GainNode; started: boolean }>();
  private toggleBtn: HTMLElement | null;
  private labelEl: HTMLElement | null;

  constructor() {
    this.toggleBtn = document.getElementById('sound-toggle');
    this.labelEl = this.toggleBtn?.querySelector('.sound-label') ?? null;

    this.toggleBtn?.addEventListener('click', () => {
      this.toggle();
    });
  }

  public toggle(): void {
    this.isEnabled = !this.isEnabled;
    if (this.toggleBtn) {
      this.toggleBtn.classList.toggle('is-active', this.isEnabled);
      this.toggleBtn.setAttribute('aria-pressed', String(this.isEnabled));
    }
    if (this.labelEl) {
      this.labelEl.textContent = this.isEnabled ? 'Sound On' : 'Sound Off';
    }

    if (this.isEnabled) {
      this.ensureContext();
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.22, this.ctx.currentTime, 0.35);
      }
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    }
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    // Warm subtle ambient pad (always available even without external mp3 files)
    this.startWarmPad();

    // Optional file-based tracks in /public/audio/*.mp3
    const files: Record<SceneAudioKey, string> = {
      ambient: '/audio/ambient.mp3',
      projector: '/audio/projector.mp3',
      film: '/audio/film.mp3',
      tape: '/audio/tape.mp3',
      vinyl: '/audio/vinyl.mp3',
      ink: '/audio/ink.mp3',
    };

    (Object.entries(files) as Array<[SceneAudioKey, string]>).forEach(([key, url]) => {
      void this.tryLoadTrack(key, url);
    });
  }

  private startWarmPad(): void {
    if (!this.ctx || !this.masterGain) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const padGain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.value = 110; // A2
    osc2.type = 'triangle';
    osc2.frequency.value = 164.81; // E3

    filter.type = 'lowpass';
    filter.frequency.value = 320;
    padGain.gain.value = 0.08;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(padGain);
    padGain.connect(this.masterGain);

    osc1.start();
    osc2.start();
  }

  private async tryLoadTrack(key: SceneAudioKey, url: string): Promise<void> {
    if (!this.ctx || !this.masterGain) return;
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (!res.ok) return;
      const audioRes = await fetch(url);
      const buf = await audioRes.arrayBuffer();
      const decoded = await this.ctx.decodeAudioData(buf);
      const src = this.ctx.createBufferSource();
      src.buffer = decoded;
      src.loop = true;

      const gain = this.ctx.createGain();
      gain.gain.value = key === 'ambient' ? 0.5 : 0;
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start();
      this.tracks.set(key, { gain, started: true });
    } catch {
      // Optional audio asset not present; fail silently
    }
  }

  public setActiveScene(sceneKey: SceneAudioKey): void {
    if (!this.ctx || !this.isEnabled) return;
    const now = this.ctx.currentTime;
    this.tracks.forEach((track, key) => {
      const target = key === 'ambient' ? 0.45 : key === sceneKey ? 0.35 : 0;
      track.gain.gain.setTargetAtTime(target, now, 0.4);
    });
  }
}
