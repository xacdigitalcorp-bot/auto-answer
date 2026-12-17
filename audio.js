(() => {
  // Bundled CC0 recordings work on file:// and offline. Synthesis is the fallback.
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.ringTimer = null;
      this.noiseBuffer = null;
      this.buffers = new Map();
      this.ready = null;
      this.field = [];
      this.room = 'room';
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.output=this.ctx.createGain();
        this.output.connect(this.ctx.destination);
        this.syncVolume();
        this.noiseBuffer = this._createNoiseBuffer(1.5);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.ready ??= Promise.all(Object.entries(window.callSounds || {}).map(async ([key,encoded])=>{
        try {
          const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
          this.buffers.set(key,await this.ctx.decodeAudioData(bytes.buffer));
        } catch { /* Use the synthesized ringtone when the codec is unavailable. */ }
      }));
    }

    syncVolume() {
      if (!this.output) return;
      this.output.gain.setTargetAtTime(this.muted||document.hidden?0:1,this.ctx.currentTime,.008);
    }

    playField(key,volume,offset=0) {
      const clip=this.buffers.get(key);
      if (!clip || this.muted || document.hidden) return false;
      const src=this.ctx.createBufferSource(), gain=this.ctx.createGain(), now=this.ctx.currentTime;
      src.buffer=clip;
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(volume,now+.055);
      src.connect(gain).connect(this.output);
      src.start(now,offset);
      this.field.push({src,gain,ambient:key===this.room});
      return true;
    }

    // Ride the existing location recording. No extra cue or restarted clip.
    followTraffic(light,time) {
      if (!light || (light.type!=='traffic' && light.type!=='tunnel')) return;
      const u=(time-light.start)/light.duration;
      if (u<=0) return;
      const track=this.field.find(entry=>entry.ambient);
      if (!track || track.settled) return;
      const passing=Math.sin(Math.PI*Math.min(u,1))**2;
      const level=.22+passing*(light.type==='traffic' ? .065 : -.05);
      track.gain.gain.setTargetAtTime(level,this.ctx.currentTime,.085);
      track.settled=u>=1;
    }

    setMuted(flag) {
      this.muted = !!flag;
      this.syncVolume();
      if (this.muted) this.stopRing();
    }

    _createNoiseBuffer(seconds) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const buf = this.ctx.createBuffer(1, len, rate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _vibrate(pattern) {
      if (this.muted) return;
      if (navigator.vibrate) {
        try { navigator.vibrate(pattern); } catch (_) {}
      }
    }

    startRing(isUrgent = false, caller, quiet = false) {
      this.stopRing();
      if (this.muted || document.hidden) return;
      if (caller!==undefined) {
        this.room=[1,7,12,13,16,25].includes(caller)?'rain':
          [5,9,18,20,22,26].includes(caller)?'street':'room';
      }
      this.playField(this.room,.22,Math.random()*5);
      if (quiet) return;
      if (this.playField('buzz',.16,1.12)) {
        this.playField('notify',.14);
        this._vibrate([140,120,140]);
        return;
      }

      const pulse = () => {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;

        const freqs = isUrgent ? [440, 523.25] : [440, 480];
        freqs.forEach((f, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(f, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.0275, now + 0.03);
          gain.gain.setValueAtTime(0.0275, now + 0.28);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
          osc.connect(gain).connect(this.output);
          osc.start(now);
          osc.stop(now + 0.38);
        });

        // 手機震動低頻嗡鳴
        const vibOsc = this.ctx.createOscillator();
        const vibGain = this.ctx.createGain();
        vibOsc.type = 'sawtooth';
        vibOsc.frequency.setValueAtTime(64, now);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(140, now);
        vibGain.gain.setValueAtTime(0.0001, now);
        vibGain.gain.linearRampToValueAtTime(0.0225, now + 0.04);
        vibGain.gain.linearRampToValueAtTime(0.0001, now + 0.32);
        vibOsc.connect(filter).connect(vibGain).connect(this.output);
        vibOsc.start(now);
        vibOsc.stop(now + 0.35);

        this._vibrate([120, 80, 120]);
      };

      pulse();
      this.ringTimer = setInterval(pulse, isUrgent ? 720 : 980);
    }

    stopRing() {
      for (const {src,gain,ambient} of this.field.splice(0)) {
        const now=this.ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0,now,ambient ? .046 : .012);
        src.stop(now+(ambient ? .24 : .07));
      }
      if (this.ringTimer) {
        clearInterval(this.ringTimer);
        this.ringTimer = null;
      }
      if (navigator.vibrate) {
        try { navigator.vibrate(0); } catch (_) {}
      }
    }

    playAnomalyCue(kind) {
      this.stopRing();
      if (this.muted || !this.ctx) return;
      // Falling drone, three pings, climbing rasp, muffled double beat.
      const notes = [[420,180],[880,1100,1320],[145,205,310,440],[105,85]][kind];
      notes.forEach((freq,i)=>{
        const osc=this.ctx.createOscillator(), env=this.ctx.createGain();
        const t=this.ctx.currentTime+i*[.16,.115,.075,.23][kind];
        osc.type=['triangle','sine','sawtooth','sine'][kind];
        osc.frequency.setValueAtTime(freq,t);
        osc.frequency.exponentialRampToValueAtTime(freq*[.32,1,1.4,.52][kind],t+.17);
        env.gain.setValueAtTime(.0001,t);
        env.gain.linearRampToValueAtTime([.115,.055,.028,.17][kind],t+.014);
        env.gain.exponentialRampToValueAtTime(.0001,t+.26);
        osc.connect(env).connect(this.output);
        osc.start(t);osc.stop(t+.27);
      });
      if (this.muted || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.Q.setValueAtTime(3.5, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      src.connect(filter).connect(gain).connect(this.output);
      src.start(now);
      src.stop(now + 0.16);
    }

    playHangup(success = true) {
      this.stopRing();
      this._vibrate(success ? 45 : [90, 50, 140]);
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = success ? [520, 340] : [260, 175];
      notes.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = success ? 'sine' : 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        gain.gain.setValueAtTime(0.0001, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(success ? 0.09 : 0.08, now + i * 0.09 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.11);
        osc.connect(gain).connect(this.output);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.12);
      });
    }

    playAnswerSafe() {
      this.stopRing();
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      [440, 659.25].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.08);
        gain.gain.setValueAtTime(0.0001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.075, now + i * 0.08 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.18);
        osc.connect(gain).connect(this.output);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.2);
      });
    }

    // Close-mic foley, scheduled only after the decision is locked.
    playLunge(fatal=false) {
      if (this.muted || !this.ctx || !this.noiseBuffer || document.hidden) return;
      const ctx=this.ctx, now=ctx.currentTime, pitch=.91+Math.random()*.18;
      const puff=(delay,attack,end,from,to,q,level)=>{
        const t=now+delay, src=ctx.createBufferSource();
        const filter=ctx.createBiquadFilter(), gain=ctx.createGain();
        src.buffer=this.noiseBuffer;
        filter.type='bandpass';filter.Q.value=q;
        filter.frequency.setValueAtTime(from*pitch,t);
        filter.frequency.exponentialRampToValueAtTime(to*pitch,t+end);
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(level,t+attack);
        gain.gain.exponentialRampToValueAtTime(.0001,t+end);
        src.connect(filter).connect(gain).connect(this.output);
        src.start(t,Math.random()*.44);src.stop(t+end+.005);
      };
      // A short intake of air and two folds of fabric brushing the mic.
      puff(0,.073,.35,580,1630,1.15,.28);
      puff(.042,.018,.17,2100,780,.86,.085);
      puff(.105,.013,.19,1200,340,.8,.12);
      const impact=ctx.createOscillator(), body=ctx.createGain();
      impact.frequency.setValueAtTime(173*pitch,now+.085);
      impact.frequency.exponentialRampToValueAtTime(57,now+.23);
      body.gain.setValueAtTime(0,now+.085);
      body.gain.linearRampToValueAtTime(fatal?.17:.095,now+.094);
      body.gain.exponentialRampToValueAtTime(.0001,now+.31);
      impact.connect(body).connect(this.output);
      impact.start(now+.085);impact.stop(now+.32);
      if(fatal){
        puff(.17,.055,.42,440,185,1,.26);
        puff(.31,.132,.78,1050,310,1.6,.23);
      }
    }

    playScare() {
      this.stopRing();
      this._vibrate([220, 60, 260, 60, 320]);
      this.playLunge(true);
    }
  }

  window.SoundEngine = SoundEngine;
})();
