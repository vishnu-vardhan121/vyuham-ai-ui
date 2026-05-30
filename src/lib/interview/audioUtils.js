/**
 * Audio Utility Functions for the AI Interview Feature
 */

/**
 * Normalize text extracted from PDFs — collapse whitespace, remove control chars.
 */
export function normalizeText(text) {
    if (!text) return '';
    return text
        .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '') // control chars
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/**
 * Convert a Uint8Array to base64 — chunked to avoid call-stack overflow
 * (same pattern as HirecruitAI frontend/src/lib/audio-utils.ts).
 */
export function uint8ToBase64(u8) {
    if (!u8 || !u8.length) return '';
    const CHUNK = 0x8000;
    let bin = '';
    for (let i = 0; i < u8.length; i += CHUNK) {
        bin += String.fromCharCode(...u8.subarray(i, i + CHUNK));
    }
    return btoa(bin);
}

/**
 * Clamp Float32 samples to [-1, 1] and pack into 16-bit PCM (HirecruitAI parity).
 */
export function float32ToInt16(float32) {
    const int16 = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i++) {
        const s = Math.max(-1, Math.min(1, float32[i]));
        int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return int16;
}

/**
 * Linear resample Float32 between sample rates.
 * Fast-path: 48 kHz → 16 kHz uses every-3rd-sample decimation (HirecruitAI parity).
 */
export function resampleFloat32(input, inRate, outRate) {
    if (!input || !input.length) return new Float32Array(0);
    if (inRate === outRate) return input;
    if (inRate === 48000 && outRate === 16000) {
        const out = new Float32Array(Math.floor(input.length / 3));
        for (let i = 0, j = 0; j < out.length; i += 3, j++) out[j] = input[i];
        return out;
    }
    const outLen = Math.max(1, Math.floor(input.length * (outRate / inRate)));
    const out = new Float32Array(outLen);
    const step = inRate / outRate;
    for (let i = 0; i < outLen; i++) {
        const pos = i * step;
        const idx = Math.floor(pos);
        const frac = pos - idx;
        const s0 = input[idx] ?? 0;
        const s1 = input[idx + 1] ?? s0;
        out[i] = s0 + (s1 - s0) * frac;
    }
    return out;
}

/** RMS energy of a frame (HirecruitAI parity). */
export function computeRms(samples) {
    if (!samples || !samples.length) return 0;
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    return Math.sqrt(sum / samples.length);
}

/** Parse sample rate from mime e.g. audio/pcm;rate=24000 */
export function parseSampleRate(mimeType, fallback = 24000) {
    const m = mimeType && mimeType.match(/rate=(\d+)/);
    return m && m[1] ? parseInt(m[1], 10) || fallback : fallback;
}

/**
 * Decode a base64-encoded 16-bit little-endian PCM buffer into Float32Array.
 * Guards against odd byte length (misaligned int16) and uses same scale as HirecruitAI.
 */
export function decodeBase64PcmToFloat32(base64) {
    if (!base64 || typeof base64 !== 'string') {
        return new Float32Array(0);
    }
    const binaryStr = atob(base64);
    let len = binaryStr.length;
    // PCM is 16-bit; odd length shifts every sample → noisy/distorted voice
    if (len % 2 !== 0) {
        len -= 1;
    }
    if (len <= 0) {
        return new Float32Array(0);
    }
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
    }
    // Copy into a fresh ArrayBuffer so Int16Array is not offset by Uint8Array's view
    const copy = new ArrayBuffer(len);
    new Uint8Array(copy).set(bytes);
    const int16 = new Int16Array(copy);
    const float32 = new Float32Array(int16.length);
    // Match HirecruitAI: divide by 32768 (which is 0x8000, the maximum 
    // positive value for a 16-bit signed integer) for symmetric [-1, 1] range
    const MAX_INT16 = 32768; 
    for (let i = 0; i < int16.length; i++) {
        float32[i] = int16[i] / MAX_INT16;
    }
    return float32;
}

/**
 * Format seconds into MM:SS for session timer display.
 */
export function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
