// Web Audio API Ambient Soundscape for Venice reading
class VeniceAudioGenerator {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isRunning: boolean = false;
  private bellInterval: number | null = null;
  private noiseNode: AudioNode | null = null;

  private init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public start(volume: number = 0.25): boolean {
    try {
      this.init();
      if (!this.ctx || !this.masterGain) return false;

      this.masterGain.gain.setValueAtTime(volume, this.ctx.currentTime);
      this.createWaterWaves();
      this.startDistantBells();
      this.isRunning = true;
      return true;
    } catch {
      return false;
    }
  }

  public stop() {
    if (this.bellInterval) {
      window.clearInterval(this.bellInterval);
      this.bellInterval = null;
    }
    if (this.noiseNode) {
      try {
        (this.noiseNode as AudioBufferSourceNode).stop();
      } catch {
        // ignore
      }
      this.noiseNode.disconnect();
      this.noiseNode = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.suspend();
    }
    this.isRunning = false;
  }

  public setVolume(volume: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime, 0.05);
    }
  }

  public getState(): boolean {
    return this.isRunning;
  }

  // Pink noise water ripples
  private createWaterWaves() {
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    // Filter simulating water movement
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, this.ctx.currentTime);

    // LFO for tide/wave swells
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime); // 8 second cycle
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(140, this.ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const waterGain = this.ctx.createGain();
    waterGain.gain.setValueAtTime(0.35, this.ctx.currentTime);

    noise.connect(filter);
    filter.connect(waterGain);
    waterGain.connect(this.masterGain);

    noise.start();
    lfo.start();
    this.noiseNode = noise;
  }

  // Soft distant Venetian church bells
  private startDistantBells() {
    this.playBell();
    this.bellInterval = window.setInterval(() => {
      if (this.isRunning && Math.random() > 0.3) {
        this.playBell();
      }
    }, 18000);
  }

  private playBell() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const baseFreqs = [261.63, 329.63, 392.00, 523.25]; // C, E, G, C
    const root = baseFreqs[Math.floor(Math.random() * baseFreqs.length)];

    [1, 1.5, 2.05, 2.76].forEach((partial, index) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(root * partial, now);

      const amp = 0.04 / (index + 1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(amp, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.00001, now + 4.5);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 5.0);
    });
  }
}

export const veniceAudio = new VeniceAudioGenerator();
