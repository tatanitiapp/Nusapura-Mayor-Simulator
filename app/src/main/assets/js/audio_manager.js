/**
 * Warm Organic Audio Engine for Walikota Simulator (Nusapura)
 * Features:
 * - Zero-download warm Web Audio API synthesis (eliminates harsh 13MB synthetic WAV lag)
 * - Soft filtered Rhodes/acoustic-style ambient BGM with natural chord progressions & fade transitions
 * - Mood switching: balaikota (warm civic major-7th), krisis (muted minor tension), pemilu (uplifting pulse)
 * - Tactile organic foley SFX (wooden stamp, resonant gavel, coin chime, paper/crowd, soft chimes)
 * - Voice grunts disabled by default to avoid artificial/robotic feel (can be toggled via setVoiceEnabled)
 * - Smooth master fade on mute/unmute & LocalStorage persistence
 */

const AudioManager = (function() {
  let isMuted = false;
  let bgmVolume = 0.42;
  let sfxVolume = 0.65;
  let voiceEnabled = false; // OFF by default so dialogue never sounds robotic

  let audioCtx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;
  let currentBgmTrack = null;
  let bgmTimer = null;
  let bgmStep = 0;

  function ensureContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();

      // Master bus with gentle warm low-pass rolloff so nothing ever sounds shrill/digital
      const warmth = audioCtx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 5200;
      warmth.Q.value = 0.5;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = isMuted ? 0 : 1;

      bgmGain = audioCtx.createGain();
      bgmGain.gain.value = bgmVolume;

      sfxGain = audioCtx.createGain();
      sfxGain.gain.value = sfxVolume;

      bgmGain.connect(warmth);
      sfxGain.connect(warmth);
      warmth.connect(masterGain);
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function init() {
    try {
      isMuted = localStorage.getItem('walikota_audio_mute') === 'true';
      const savedBgm = localStorage.getItem('walikota_audio_bgm');
      const savedSfx = localStorage.getItem('walikota_audio_sfx');
      const savedVoice = localStorage.getItem('walikota_audio_voice');

      if (savedBgm !== null) bgmVolume = Math.max(0, Math.min(1, parseFloat(savedBgm) || 0.42));
      if (savedSfx !== null) sfxVolume = Math.max(0, Math.min(1, parseFloat(savedSfx) || 0.65));
      if (savedVoice !== null) voiceEnabled = savedVoice === 'true';
    } catch (e) {
      console.warn('Audio settings init error', e);
    }
  }

  // Soft electric-piano / felt-key tone generator
  function playSoftKey(freq, startTime, duration, volume, type, cutoff) {
    const ctx = audioCtx;
    if (!ctx || !bgmGain) return;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.002, startTime); // subtle warm detuned shimmer

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff || 1400, startTime);
    filter.frequency.exponentialRampToValueAtTime(420, startTime + duration);

    const mix2 = ctx.createGain();
    mix2.gain.value = 0.14;

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + 0.045);
    env.gain.exponentialRampToValueAtTime(volume * 0.42, startTime + duration * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    osc2.connect(mix2);
    mix2.connect(filter);
    filter.connect(env);
    env.connect(bgmGain);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration + 0.05);
  }

  const PROGRESSIONS = {
    // Warm civic lo-fi Rhodes progression (Cmaj7 - Am7 - Fmaj7 - G6)
    balaikota: {
      tempoMs: 2400,
      cutoff: 1350,
      chords: [
        [261.63, 329.63, 392.00, 493.88],
        [220.00, 261.63, 329.63, 392.00],
        [174.61, 220.00, 261.63, 329.63],
        [196.00, 246.94, 293.66, 329.63]
      ],
      bass: [130.81, 110.00, 87.31, 98.00],
      melody: [523.25, 493.88, 440.00, 392.00, 523.25, 587.33, 493.88, 392.00]
    },
    // Muted minor tension progression (Dm - Bb - Gm - A7)
    krisis: {
      tempoMs: 1850,
      cutoff: 920,
      chords: [
        [146.83, 220.00, 261.63, 349.23],
        [116.54, 174.61, 233.08, 293.66],
        [196.00, 233.08, 293.66, 349.23],
        [164.81, 207.65, 246.94, 329.63]
      ],
      bass: [73.42, 58.27, 98.00, 82.41],
      melody: [293.66, 261.63, 233.08, 220.00]
    },
    // Uplifting warm campaign progression (F - C - Dm - Bb)
    pemilu: {
      tempoMs: 1600,
      cutoff: 1750,
      chords: [
        [174.61, 220.00, 261.63, 349.23],
        [196.00, 261.63, 329.63, 392.00],
        [220.00, 293.66, 349.23, 440.00],
        [233.08, 293.66, 349.23, 466.16]
      ],
      bass: [87.31, 130.81, 146.83, 116.54],
      melody: [523.25, 587.33, 659.25, 587.33, 523.25, 466.16, 440.00, 523.25]
    }
  };

  function scheduleBgmChord() {
    if (isMuted || !currentBgmTrack) return;
    const ctx = ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const prog = PROGRESSIONS[currentBgmTrack.replace('bgm_', '')] || PROGRESSIONS.balaikota;
    const idx = bgmStep % prog.chords.length;
    const chord = prog.chords[idx];
    const bass = prog.bass[idx];
    const now = ctx.currentTime;
    const dur = (prog.tempoMs / 1000) * 1.15;

    // Gentle warm bass root
    playSoftKey(bass, now, dur, 0.14, 'sine', 420);

    // Lightly rolled felt-piano chord
    chord.forEach((n, i) => {
      playSoftKey(n, now + i * 0.055, dur * 0.92, 0.068, 'triangle', prog.cutoff);
    });

    // Occasional soft melody note
    if (prog.melody && bgmStep % 2 === 0) {
      const m = prog.melody[(bgmStep / 2) % prog.melody.length];
      playSoftKey(m, now + dur * 0.45, dur * 0.65, 0.042, 'sine', prog.cutoff + 250);
    }

    bgmStep++;
  }

  function playBgm(mood) {
    const trackKey = mood === 'krisis' ? 'bgm_krisis' : (mood === 'pemilu' ? 'bgm_pemilu' : 'bgm_balaikota');
    currentBgmTrack = trackKey;
    if (isMuted) return;

    const ctx = ensureContext();
    if (!ctx) return;

    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }

    const prog = PROGRESSIONS[trackKey.replace('bgm_', '')] || PROGRESSIONS.balaikota;
    bgmStep = 0;
    scheduleBgmChord();
    bgmTimer = setInterval(scheduleBgmChord, prog.tempoMs);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    currentBgmTrack = null;
  }

  // Helper for filtered noise bursts (paper, stamp, applause, crowd)
  function playNoiseBurst(duration, freq, q, gainLevel, delay, type) {
    const ctx = audioCtx;
    if (!ctx || !sfxGain) return;
    const now = ctx.currentTime + (delay || 0);
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q || 1.2, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + Math.min(0.015, duration * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(env);
    env.connect(sfxGain);

    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  function playTone(freqStart, freqEnd, duration, gainLevel, delay, type) {
    const ctx = audioCtx;
    if (!ctx || !sfxGain) return;
    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env);
    env.connect(sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function playSfx(key) {
    if (isMuted || sfxVolume <= 0) return;
    const ctx = ensureContext();
    if (!ctx) return;

    switch (key) {
      case 'sfx_stempel':
        // Wooden stamp thud + crisp paper contact
        playTone(155, 58, 0.13, 0.42, 0, 'triangle');
        playNoiseBurst(0.08, 900, 1.1, 0.22, 0.008, 'bandpass');
        break;
      case 'sfx_palu':
        // Resonant double wooden gavel knock
        playTone(290, 110, 0.11, 0.36, 0, 'triangle');
        playNoiseBurst(0.05, 1600, 2.0, 0.2, 0, 'bandpass');
        playTone(310, 115, 0.14, 0.44, 0.16, 'triangle');
        playNoiseBurst(0.06, 1750, 2.2, 0.24, 0.16, 'bandpass');
        break;
      case 'sfx_mulai':
        // Warm ascending acoustic triad chime
        playTone(392.0, 392.0, 0.38, 0.16, 0, 'triangle');
        playTone(493.88, 493.88, 0.42, 0.15, 0.09, 'triangle');
        playTone(587.33, 587.33, 0.55, 0.16, 0.18, 'sine');
        playTone(783.99, 783.99, 0.72, 0.11, 0.28, 'sine');
        break;
      case 'sfx_kas':
        // Soft metallic treasury chime
        playTone(987.77, 987.77, 0.16, 0.14, 0, 'sine');
        playTone(1318.51, 1318.51, 0.28, 0.16, 0.08, 'sine');
        break;
      case 'sfx_sirene':
        // Muffled distant city alert tone (non-harsh)
        playTone(420, 610, 0.42, 0.12, 0, 'sine');
        playTone(610, 400, 0.42, 0.10, 0.42, 'sine');
        break;
      case 'sfx_tepuk_tangan':
        // Soft layered applause texture
        for (let i = 0; i < 6; i++) {
          playNoiseBurst(0.11, 1350 + (i % 3) * 280, 1.4, 0.12, i * 0.065, 'bandpass');
        }
        break;
      case 'sfx_protes':
        // Low muted crowd murmur swell
        playNoiseBurst(0.65, 340, 1.8, 0.24, 0, 'lowpass');
        playTone(130, 95, 0.45, 0.12, 0.05, 'triangle');
        break;
      default:
        // Soft subtle UI click
        playTone(520, 380, 0.045, 0.08, 0, 'sine');
        break;
    }
  }

  function playVoiceGrunt(speakerRoleOrName) {
    // Disabled by default to avoid artificial machine/robotic speech feel
    if (isMuted || !voiceEnabled || sfxVolume <= 0) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const str = (speakerRoleOrName || '').toLowerCase();
    let baseFreq = 260;
    if (str.includes('dprd') || str.includes('ketua')) baseFreq = 210;
    else if (str.includes('sekda') || str.includes('bpkad')) baseFreq = 240;
    else if (str.includes('investor') || str.includes('pengusaha')) baseFreq = 195;
    else if (str.includes('aktivis') || str.includes('warga')) baseFreq = 310;
    playTone(baseFreq, baseFreq * 1.12, 0.08, 0.06, 0, 'sine');
  }

  function setMute(muted) {
    isMuted = !!muted;
    try {
      localStorage.setItem('walikota_audio_mute', isMuted);
    } catch (e) {}

    if (audioCtx && masterGain) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(isMuted ? 0 : 1, now, 0.08);
    }

    if (isMuted) {
      if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    } else if (currentBgmTrack) {
      playBgm(currentBgmTrack.replace('bgm_', ''));
    } else {
      playBgm('balaikota');
    }
    updateUi();
  }

  function toggleMute() {
    setMute(!isMuted);
    return isMuted;
  }

  function setBgmVolume(val) {
    bgmVolume = Math.max(0, Math.min(1, parseFloat(val) || 0));
    try { localStorage.setItem('walikota_audio_bgm', bgmVolume); } catch (e) {}
    if (bgmGain && audioCtx) bgmGain.gain.setTargetAtTime(bgmVolume, audioCtx.currentTime, 0.06);
  }

  function setSfxVolume(val) {
    sfxVolume = Math.max(0, Math.min(1, parseFloat(val) || 0));
    try { localStorage.setItem('walikota_audio_sfx', sfxVolume); } catch (e) {}
    if (sfxGain && audioCtx) sfxGain.gain.setTargetAtTime(sfxVolume, audioCtx.currentTime, 0.06);
  }

  function setVoiceEnabled(enabled) {
    voiceEnabled = !!enabled;
    try { localStorage.setItem('walikota_audio_voice', voiceEnabled); } catch (e) {}
  }

  function getStatus() {
    return { isMuted, bgmVolume, sfxVolume, voiceEnabled, currentBgmTrack };
  }

  function updateUi() {
    const muteBtn = document.getElementById('btnAudioToggle');
    if (muteBtn) {
      muteBtn.innerHTML = isMuted ? '🔇 <span class="audioLabel">Mute</span>' : '🔊 <span class="audioLabel">Sound</span>';
      muteBtn.classList.toggle('muted', isMuted);
    }
    const startMuteBtn = document.getElementById('btnAudioToggleStart');
    if (startMuteBtn) {
      startMuteBtn.innerHTML = isMuted ? '🔇 Mute' : '🔊 Sound';
      startMuteBtn.classList.toggle('muted', isMuted);
    }
  }

  return {
    init,
    playBgm,
    stopBgm,
    playSfx,
    playVoiceGrunt,
    setMute,
    toggleMute,
    setBgmVolume,
    setSfxVolume,
    setVoiceEnabled,
    getStatus,
    updateUi
  };
})();

function initAudioOnLoad() {
  AudioManager.init();
  AudioManager.updateUi();

  const unlock = () => {
    AudioManager.playBgm('balaikota');
    document.removeEventListener('click', unlock);
    document.removeEventListener('touchstart', unlock);
    document.removeEventListener('keydown', unlock);
  };
  document.addEventListener('click', unlock, { once: true });
  document.addEventListener('touchstart', unlock, { once: true });
  document.addEventListener('keydown', unlock, { once: true });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAudioOnLoad);
  } else {
    initAudioOnLoad();
  }
}
