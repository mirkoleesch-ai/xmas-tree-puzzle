#!/usr/bin/env python3
"""
Synthesizes a crisp, 100% original, royalty-free 9.0-second Cyber-Christmas
Synthwave + Celesta Bell soundtrack perfectly synced to XMAS26_Promo_Timelapse_HD.mp4:
  - 0.00s - 5.42s: Rising neon synth pad, rhythmic bass pulse, twinkling pixel bells (0 -> 500 tree)
  - 5.42s - 6.83s: Golden Star #500 chord burst + crystalline stardust shimmer
  - 6.83s - 9.00s: Upbeat festive Bonus-NFT reveal hook + clean loop-friendly outro
"""

import math
import random
import struct
import sys
import wave

SAMPLE_RATE = 44100
DURATION = 9.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION)


def midi_to_hz(midi_note: float) -> float:
    return 440.0 * (2.0 ** ((midi_note - 69.0) / 12.0))


def add_bell_note(buf_l, buf_r, start_s: float, dur_s: float, midi: float, amp: float, pan: float = 0.0, bright: float = 1.0):
    """FM crystalline celesta / glass bell note with lush stereo pan."""
    freq = midi_to_hz(midi)
    start_i = max(0, int(start_s * SAMPLE_RATE))
    end_i = min(NUM_SAMPLES, int((start_s + dur_s) * SAMPLE_RATE))
    if end_i <= start_i:
        return
    gain_l = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gain_r = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    two_pi = 2.0 * math.pi
    mod_ratio = 3.0
    for i in range(start_i, end_i):
        t = (i - start_i) / SAMPLE_RATE
        # Crisp bell attack (3ms) + exponential decay
        att = min(1.0, t / 0.003)
        env = att * math.exp(-t * (4.2 / max(0.35, dur_s)))
        mod_idx = bright * 1.4 * math.exp(-t * 9.0)
        sig = (
            0.70 * math.sin(two_pi * freq * t + mod_idx * math.sin(two_pi * freq * mod_ratio * t))
            + 0.22 * math.sin(two_pi * freq * 2.0 * t) * math.exp(-t * 6.0)
            + 0.08 * math.sin(two_pi * freq * 4.0 * t) * math.exp(-t * 14.0)
        )
        val = sig * env
        buf_l[i] += val * gain_l
        buf_r[i] += val * gain_r


def add_warm_pad(buf_l, buf_r, start_s: float, dur_s: float, midis, amp: float, attack_s: float = 0.25, release_s: float = 0.45):
    """Detuned lush stereo synthwave pad chord."""
    start_i = max(0, int(start_s * SAMPLE_RATE))
    end_i = min(NUM_SAMPLES, int((start_s + dur_s) * SAMPLE_RATE))
    if end_i <= start_i:
        return
    two_pi = 2.0 * math.pi
    freqs = [midi_to_hz(m) for m in midis]
    scale = amp / max(1, len(freqs))
    for i in range(start_i, end_i):
        t = (i - start_i) / SAMPLE_RATE
        rem = dur_s - t
        env = 1.0
        if t < attack_s:
            env *= t / attack_s
        if rem < release_s:
            env *= max(0.0, rem / release_s)
        # Subtle breathing sidechain pulse at 2 Hz (120 BPM quarter notes)
        global_t = i / SAMPLE_RATE
        pulse = 0.84 + 0.16 * (0.5 - 0.5 * math.cos(two_pi * 2.0 * global_t))
        s_l = 0.0
        s_r = 0.0
        for idx, f in enumerate(freqs):
            detune = 1.0035 if (idx % 2 == 0) else 0.9965
            # Warm triangle/sine-rich harmonic stack
            v_l = math.sin(two_pi * f * t) + 0.28 * math.sin(two_pi * f * 2.0 * t) + 0.10 * math.sin(two_pi * f * 3.0 * t)
            v_r = math.sin(two_pi * (f * detune) * t + 0.7) + 0.28 * math.sin(two_pi * (f * detune) * 2.0 * t + 0.5)
            s_l += v_l
            s_r += v_r
        w = env * pulse * scale
        buf_l[i] += s_l * w
        buf_r[i] += s_r * w


def add_bass_pluck(buf_l, buf_r, start_s: float, dur_s: float, midi: float, amp: float):
    """Punchy warm synthwave bass pluck."""
    freq = midi_to_hz(midi)
    start_i = max(0, int(start_s * SAMPLE_RATE))
    end_i = min(NUM_SAMPLES, int((start_s + dur_s) * SAMPLE_RATE))
    two_pi = 2.0 * math.pi
    for i in range(start_i, end_i):
        t = (i - start_i) / SAMPLE_RATE
        att = min(1.0, t / 0.005)
        env = att * math.exp(-t * 7.5)
        # Fundamental + warm 2nd/3rd harmonics decaying faster (low-pass filter sweep effect)
        sig = (
            0.75 * math.sin(two_pi * freq * t)
            + 0.35 * math.sin(two_pi * freq * 2.0 * t) * math.exp(-t * 10.0)
            + 0.18 * math.sin(two_pi * freq * 3.0 * t) * math.exp(-t * 16.0)
        )
        v = sig * env * amp
        buf_l[i] += v
        buf_r[i] += v


def add_soft_kick(buf_l, buf_r, start_s: float, amp: float):
    """Clean electronic synthwave kick."""
    dur_s = 0.22
    start_i = max(0, int(start_s * SAMPLE_RATE))
    end_i = min(NUM_SAMPLES, int((start_s + dur_s) * SAMPLE_RATE))
    phase = 0.0
    two_pi = 2.0 * math.pi
    for i in range(start_i, end_i):
        t = (i - start_i) / SAMPLE_RATE
        freq = 48.0 + 115.0 * math.exp(-t * 34.0)
        phase += two_pi * freq / SAMPLE_RATE
        env = min(1.0, t / 0.002) * math.exp(-t * 14.0)
        v = math.sin(phase) * env * amp
        buf_l[i] += v
        buf_r[i] += v


def add_sleigh_shaker(buf_l, buf_r, start_s: float, dur_s: float, amp: float, pan: float = 0.0, rng=None):
    """Crisp shimmering high-frequency sleigh-bell sparkle hit."""
    if rng is None:
        rng = random.Random(42)
    start_i = max(0, int(start_s * SAMPLE_RATE))
    end_i = min(NUM_SAMPLES, int((start_s + dur_s) * SAMPLE_RATE))
    gain_l = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gain_r = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    two_pi = 2.0 * math.pi
    # Metallic jingle partials
    partials = [4210.0, 5670.0, 7180.0, 8840.0, 10420.0]
    prev_n = 0.0
    for i in range(start_i, end_i):
        t = (i - start_i) / SAMPLE_RATE
        att = min(1.0, t / 0.004)
        env = att * math.exp(-t * (6.0 / max(0.08, dur_s)))
        raw_n = rng.uniform(-1.0, 1.0)
        hp_n = raw_n - prev_n  # simple high-pass shimmer
        prev_n = raw_n
        ring = sum(math.sin(two_pi * p * t) for p in partials) * 0.14
        val = (0.45 * hp_n + 0.55 * ring) * env
        buf_l[i] += val * gain_l
        buf_r[i] += val * gain_r


def add_riser(buf_l, buf_r, start_s: float, end_s: float, amp: float):
    """Magical shimmering riser sweeping up into the Golden Star #500 burst."""
    start_i = max(0, int(start_s * SAMPLE_RATE))
    end_i = min(NUM_SAMPLES, int(end_s * SAMPLE_RATE))
    dur = max(0.01, end_s - start_s)
    phase1 = 0.0
    phase2 = 0.0
    two_pi = 2.0 * math.pi
    for i in range(start_i, end_i):
        t = (i - start_i) / SAMPLE_RATE
        u = t / dur
        f1 = 330.0 * (2.0 ** (u * 2.2))
        f2 = f1 * 1.498  # fifth shimmer
        phase1 += two_pi * f1 / SAMPLE_RATE
        phase2 += two_pi * f2 / SAMPLE_RATE
        env = (u ** 2.2) * (1.0 - max(0.0, (u - 0.94) / 0.06))
        v1 = math.sin(phase1) * env * amp
        v2 = math.sin(phase2) * env * amp * 0.65
        buf_l[i] += v1 + v2 * 0.5
        buf_r[i] += v1 * 0.5 + v2


def apply_simple_stereo_reverb(buf_l, buf_r):
    """Lightweight musical multi-tap stereo delay/reverb for concert-hall magic."""
    taps = [
        (int(0.071 * SAMPLE_RATE), 0.22, 0.12),
        (int(0.137 * SAMPLE_RATE), 0.11, 0.20),
        (int(0.229 * SAMPLE_RATE), 0.14, 0.09),
        (int(0.353 * SAMPLE_RATE), 0.08, 0.11),
    ]
    out_l = list(buf_l)
    out_r = list(buf_r)
    for delay, gl, gr in taps:
        for i in range(delay, NUM_SAMPLES):
            out_l[i] += buf_r[i - delay] * gl
            out_r[i] += buf_l[i - delay] * gr
    return out_l, out_r


def main():
    out_path = sys.argv[1] if len(sys.argv) > 1 else "/tmp/xmas26_promo_audio.wav"
    rng = random.Random(20261224)
    buf_l = [0.0] * NUM_SAMPLES
    buf_r = [0.0] * NUM_SAMPLES

    # 1. Lush harmonic synthwave pad progression (C major -> Am9 -> Fmaj9 -> G13 -> Cmaj9 Golden Burst -> Bonus Hook)
    add_warm_pad(buf_l, buf_r, 0.00, 1.55, [48, 55, 60, 64, 67], 0.20, attack_s=0.18, release_s=0.35)
    add_warm_pad(buf_l, buf_r, 1.35, 1.55, [45, 52, 57, 60, 67], 0.21, attack_s=0.22, release_s=0.35)
    add_warm_pad(buf_l, buf_r, 2.70, 1.55, [41, 48, 53, 57, 64], 0.23, attack_s=0.22, release_s=0.35)
    add_warm_pad(buf_l, buf_r, 4.05, 1.48, [43, 50, 55, 59, 65], 0.25, attack_s=0.20, release_s=0.25)
    # 5.42s: GOLDEN STAR #500 TRIUMPHANT CHORD!
    add_warm_pad(buf_l, buf_r, 5.40, 1.65, [48, 55, 60, 64, 67, 74], 0.28, attack_s=0.04, release_s=0.35)
    # 6.83s: BONUS SANTA & ANGEL REVEAL GROOVE!
    add_warm_pad(buf_l, buf_r, 6.82, 2.18, [48, 55, 60, 64, 71, 76], 0.26, attack_s=0.05, release_s=0.45)

    # 2. Rhythmic Synthwave Bass + Soft Kicks (120 BPM = 0.5s beat, 0.25s 8th note)
    bass_sections = [
        (0.00, 1.35, 36),  # C2
        (1.35, 2.70, 33),  # A1
        (2.70, 4.05, 29),  # F1
        (4.05, 5.40, 31),  # G1
        (5.42, 6.82, 36),  # C2
        (6.83, 8.75, 36),  # C2
    ]
    t = 0.0
    step = 0
    while t < 8.70:
        # Find active bass note
        b_midi = 36
        for s0, s1, m in bass_sections:
            if s0 <= t < s1:
                b_midi = m
                break
        octave_jump = 12 if (step % 2 == 1) else 0
        add_bass_pluck(buf_l, buf_r, t, 0.22, b_midi + octave_jump, 0.18 if t < 5.4 else 0.21)
        if step % 2 == 0:
            add_soft_kick(buf_l, buf_r, t, 0.24 if t < 5.4 else 0.28)
        if step % 2 == 1:
            add_sleigh_shaker(buf_l, buf_r, t, 0.14, 0.09, pan=-0.35 if (step % 4 == 1) else 0.35, rng=rng)
        t += 0.25
        step += 1

    # 3. Twinkling Ascending Celesta / Neon Pixel-Light Arpeggio (0.0s -> 5.38s)
    # Matches the ease-in-out tree lighting from trunk to apex!
    arp_scale = [60, 64, 67, 71, 72, 74, 76, 79, 83, 84, 86, 88, 91, 95, 96]
    num_twinkles = 38
    for k in range(num_twinkles):
        frac = k / float(num_twinkles - 1)
        note_t = 0.08 + frac * 5.22
        idx = min(len(arp_scale) - 1, int(frac * (len(arp_scale) - 1)) + (k % 3 - 1))
        idx = max(0, min(len(arp_scale) - 1, idx))
        midi = arp_scale[idx]
        pan = math.sin(k * 1.15) * 0.72
        amp = 0.12 + 0.07 * frac
        add_bell_note(buf_l, buf_r, note_t, 0.42, midi, amp, pan=pan, bright=1.0 + 0.6 * frac)

    # 4. Magical Rising Sweep into the Golden Star #500 (4.35s -> 5.42s)
    add_riser(buf_l, buf_r, 4.35, 5.42, 0.14)

    # 5. GOLDEN STAR #500 APEX BURST (exact frame 65 = 5.417s)!
    burst_t = 5.42
    add_soft_kick(buf_l, buf_r, burst_t, 0.36)
    add_sleigh_shaker(buf_l, buf_r, burst_t, 0.75, 0.20, pan=0.0, rng=rng)
    # Sparkling golden harp/celesta cascade
    burst_chord = [72, 76, 79, 83, 84, 88, 91, 96]
    for idx, m in enumerate(burst_chord):
        add_bell_note(
            buf_l, buf_r,
            burst_t + idx * 0.032,
            1.35,
            m,
            0.16,
            pan=-0.65 + (idx / (len(burst_chord) - 1)) * 1.30,
            bright=1.6,
        )
    # Festive 4-note hook over 5.90s -> 6.75s
    hook_1 = [(5.90, 84, 0.35), (6.15, 86, 0.35), (6.40, 88, 0.38), (6.62, 91, 0.45)]
    for nt, nm, nd in hook_1:
        add_bell_note(buf_l, buf_r, nt, nd, nm, 0.17, pan=0.15, bright=1.4)

    # 6. 2-FOR-1 BONUS CARD REVEAL (exact frame 83 = 6.917s — snap at 6.85s)!
    reveal_t = 6.85
    add_soft_kick(buf_l, buf_r, reveal_t, 0.34)
    add_sleigh_shaker(buf_l, buf_r, reveal_t, 0.55, 0.18, pan=0.25, rng=rng)
    # Catchy festive cyber-bell finish resolving on high C6
    outro_melody = [
        (6.85, 88, 0.45, -0.35),
        (7.10, 84, 0.40, 0.35),
        (7.35, 86, 0.40, -0.25),
        (7.60, 88, 0.45, 0.25),
        (7.85, 91, 0.55, -0.15),
        (8.12, 96, 0.85, 0.0),
    ]
    for nt, nm, nd, npan in outro_melody:
        add_bell_note(buf_l, buf_r, nt, nd, nm, 0.19, pan=npan, bright=1.5)
    # Supporting final warm bell triad at 8.12s
    add_bell_note(buf_l, buf_r, 8.12, 0.85, 84, 0.14, pan=-0.5, bright=1.1)
    add_bell_note(buf_l, buf_r, 8.12, 0.85, 88, 0.14, pan=0.5, bright=1.1)
    add_sleigh_shaker(buf_l, buf_r, 8.12, 0.65, 0.15, pan=0.0, rng=rng)

    # Apply lush stereo reverb
    buf_l, buf_r = apply_simple_stereo_reverb(buf_l, buf_r)

    # Clean fade-in (15ms) and loop-safe fade-out (220ms) + soft limiter + normalize to -1.2 dBFS
    fade_in = int(0.015 * SAMPLE_RATE)
    fade_out = int(0.220 * SAMPLE_RATE)
    peak = 1e-6
    for i in range(NUM_SAMPLES):
        if i < fade_in:
            g = i / fade_in
            buf_l[i] *= g
            buf_r[i] *= g
        elif i > NUM_SAMPLES - fade_out:
            g = (NUM_SAMPLES - i) / fade_out
            buf_l[i] *= g
            buf_r[i] *= g
        # Gentle tanh saturation to prevent any harsh clipping
        buf_l[i] = math.tanh(buf_l[i] * 1.15)
        buf_r[i] = math.tanh(buf_r[i] * 1.15)
        peak = max(peak, abs(buf_l[i]), abs(buf_r[i]))

    norm = 0.87 / peak
    raw = bytearray(NUM_SAMPLES * 4)
    idx = 0
    for i in range(NUM_SAMPLES):
        sl = max(-32767, min(32767, int(buf_l[i] * norm * 32767.0)))
        sr = max(-32767, min(32767, int(buf_r[i] * norm * 32767.0)))
        struct.pack_into("<hh", raw, idx, sl, sr)
        idx += 4

    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(raw)

    print(f"AUDIO_OK={out_path} samples={NUM_SAMPLES} duration={DURATION}s")


if __name__ == "__main__":
    main()
