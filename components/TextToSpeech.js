'use client';

import { useEffect, useRef, useState } from 'react';
import { fetchTtsAudio } from '@/lib/api';

// Global listener registry so starting one reader stops any other active reader.
const stopListeners = new Set();

function notifyOtherReaders(activeId) {
  stopListeners.forEach((cb) => cb(activeId));
}

// Client-side cache of OpenAI MP3 object URLs keyed by `${voice}::${chunk}`
const audioUrlCache = new Map();

const OPENAI_VOICES = [
  { id: 'nova', label: 'Nova' },
  { id: 'onyx', label: 'Onyx' },
  { id: 'alloy', label: 'Alloy' },
  { id: 'shimmer', label: 'Shimmer' },
];

/**
 * Split long case text into sentence-aware chunks.
 * When fastFirstChunk is true (OpenAI), the first chunk is kept short (~320 chars)
 * so playback starts in ~1s while remaining chunks prefetch in the background.
 */
function splitIntoChunks(rawText, maxLen, fastFirstChunk = false) {
  const clean = String(rawText || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];

  const sentences = clean.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [clean];
  const chunks = [];
  let current = '';
  const limitFor = () => (fastFirstChunk && chunks.length === 0 ? Math.min(maxLen, 320) : maxLen);

  for (const s of sentences) {
    const piece = s.trim();
    if (!piece) continue;
    const limit = limitFor();
    if ((current + ' ' + piece).trim().length <= limit) {
      current = (current + ' ' + piece).trim();
    } else {
      if (current) chunks.push(current);
      const nextLimit = limitFor();
      if (piece.length <= nextLimit) {
        current = piece;
      } else {
        const words = piece.split(' ');
        let buf = '';
        for (const w of words) {
          if ((buf + ' ' + w).trim().length <= nextLimit) {
            buf = (buf + ' ' + w).trim();
          } else {
            if (buf) chunks.push(buf);
            buf = w;
          }
        }
        current = buf;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function pickBrowserVoice() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  return (
    voices.find((v) => /en[-_]GB/i.test(v.lang) && /natural|google|daniel|serena|kate/i.test(v.name)) ||
    voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    voices[0]
  );
}

/**
 * Text-to-Speech player for case studies and scenarios.
 * Uses OpenAI neural TTS (/api/simulations/tts) by default, with automatic
 * fallback to the browser Web Speech API if OpenAI is unavailable.
 */
export default function TextToSpeech({
  text,
  label = 'Listen to Case',
  compact = false,
}) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'speaking' | 'paused'
  const [engine, setEngine] = useState('openai'); // 'openai' | 'browser'
  const [voice, setVoice] = useState('nova');
  const [rate, setRate] = useState(1);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const idRef = useRef(`tts-${Math.random().toString(36).slice(2, 9)}`);
  const audioRef = useRef(null);
  const chunksRef = useRef([]);
  const indexRef = useRef(0);
  const rateRef = useRef(1);
  const voiceRef = useRef('nova');
  const cancelledRef = useRef(false);

  useEffect(() => {
    rateRef.current = rate;
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, [rate]);

  useEffect(() => {
    voiceRef.current = voice;
  }, [voice]);

  function cleanupPlayback() {
    cancelledRef.current = true;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  useEffect(() => {
    const myId = idRef.current;
    const onOtherStart = (activeId) => {
      if (activeId !== myId) {
        cleanupPlayback();
        setStatus('idle');
        setProgress({ current: 0, total: 0 });
      }
    };
    stopListeners.add(onOtherStart);

    return () => {
      stopListeners.delete(onOtherStart);
      cleanupPlayback();
    };
  }, []);

  useEffect(() => {
    if (status !== 'idle') {
      stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  function speakBrowserChunk(idx) {
    if (cancelledRef.current || typeof window === 'undefined' || !window.speechSynthesis) return;
    const chunks = chunksRef.current;
    if (idx >= chunks.length) {
      setStatus('idle');
      setProgress({ current: 0, total: 0 });
      return;
    }

    indexRef.current = idx;
    setProgress({ current: idx + 1, total: chunks.length });

    const utterance = new SpeechSynthesisUtterance(chunks[idx]);
    const bv = pickBrowserVoice();
    if (bv) utterance.voice = bv;
    utterance.rate = rateRef.current;
    utterance.pitch = 1;

    utterance.onend = () => {
      if (!cancelledRef.current) speakBrowserChunk(idx + 1);
    };
    utterance.onerror = () => {
      if (!cancelledRef.current) {
        setStatus('idle');
        setProgress({ current: 0, total: 0 });
      }
    };
    window.speechSynthesis.speak(utterance);
  }

  function startBrowserFallback() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setStatus('idle');
      return;
    }
    setEngine('browser');
    const chunks = splitIntoChunks(text, 220);
    if (!chunks.length) {
      setStatus('idle');
      return;
    }
    chunksRef.current = chunks;
    indexRef.current = 0;
    cancelledRef.current = false;
    setStatus('speaking');
    speakBrowserChunk(0);
  }

  async function fetchAndCacheOpenAiChunk(chunkText, selectedVoice) {
    const cacheKey = `${selectedVoice}::${chunkText}`;
    if (audioUrlCache.has(cacheKey)) return audioUrlCache.get(cacheKey);
    const blob = await fetchTtsAudio({ text: chunkText, voice: selectedVoice, speed: 1 });
    const url = URL.createObjectURL(blob);
    if (audioUrlCache.size >= 60) {
      const oldestKey = audioUrlCache.keys().next().value;
      const oldestUrl = audioUrlCache.get(oldestKey);
      if (oldestUrl) URL.revokeObjectURL(oldestUrl);
      audioUrlCache.delete(oldestKey);
    }
    audioUrlCache.set(cacheKey, url);
    return url;
  }

  async function playOpenAiChunk(idx, selectedVoice = voiceRef.current) {
    if (cancelledRef.current) return;
    const chunks = chunksRef.current;
    if (idx >= chunks.length) {
      setStatus('idle');
      setProgress({ current: 0, total: 0 });
      return;
    }

    indexRef.current = idx;
    setProgress({ current: idx + 1, total: chunks.length });

    const chunkText = chunks[idx];
    const cacheKey = `${selectedVoice}::${chunkText}`;
    let url = audioUrlCache.get(cacheKey);

    if (!url) {
      setStatus('loading');
      try {
        url = await fetchAndCacheOpenAiChunk(chunkText, selectedVoice);
        if (cancelledRef.current) return;
      } catch {
        if (cancelledRef.current) return;
        startBrowserFallback();
        return;
      }
    }

    // Prefetch the next chunk in the background so playback is seamless
    if (idx + 1 < chunks.length) {
      fetchAndCacheOpenAiChunk(chunks[idx + 1], selectedVoice).catch(() => {});
    }

    if (cancelledRef.current) return;
    const audio = new Audio(url);
    audio.playbackRate = rateRef.current;
    audioRef.current = audio;

    audio.onended = () => {
      if (!cancelledRef.current) {
        playOpenAiChunk(idx + 1, selectedVoice);
      }
    };
    audio.onerror = () => {
      if (!cancelledRef.current) {
        startBrowserFallback();
      }
    };

    try {
      await audio.play();
      if (!cancelledRef.current) setStatus('speaking');
    } catch {
      if (!cancelledRef.current) {
        startBrowserFallback();
      }
    }
  }

  function start(overrideVoice) {
    if (!text?.trim()) return;
    notifyOtherReaders(idRef.current);
    cleanupPlayback();

    const chosenVoice = overrideVoice || voiceRef.current;
    setEngine('openai');
    const chunks = splitIntoChunks(text, 1000, true);
    if (!chunks.length) return;

    chunksRef.current = chunks;
    indexRef.current = 0;
    cancelledRef.current = false;
    setStatus('loading');
    playOpenAiChunk(0, chosenVoice);
  }

  function pauseOrResume() {
    if (engine === 'openai' && audioRef.current) {
      if (status === 'speaking') {
        audioRef.current.pause();
        setStatus('paused');
      } else if (status === 'paused') {
        audioRef.current.play().catch(() => {});
        setStatus('speaking');
      }
      return;
    }

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      if (status === 'speaking') {
        window.speechSynthesis.pause();
        setStatus('paused');
      } else if (status === 'paused') {
        window.speechSynthesis.resume();
        setStatus('speaking');
      }
    }
  }

  function stop() {
    cleanupPlayback();
    setStatus('idle');
    setProgress({ current: 0, total: 0 });
  }

  function cycleRate() {
    const speeds = [1, 1.2, 1.4, 0.85];
    const next = speeds[(speeds.indexOf(rate) + 1) % speeds.length];
    setRate(next);
    rateRef.current = next;
    if (engine === 'openai' && audioRef.current) {
      audioRef.current.playbackRate = next;
    } else if (engine === 'browser' && status === 'speaking') {
      const curIdx = indexRef.current;
      cancelledRef.current = true;
      window.speechSynthesis.cancel();
      setTimeout(() => {
        cancelledRef.current = false;
        speakBrowserChunk(curIdx);
      }, 40);
    }
  }

  if (!text?.trim()) return null;

  if (compact) {
    return (
      <div className="row" style={{ gap: 6, alignItems: 'center' }}>
        {status === 'idle' ? (
          <button
            type="button"
            className="btn light"
            onClick={() => start()}
            title="Read this case aloud"
            style={{ fontSize: 12, padding: '5px 10px', display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            🔊 {label}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn light"
              disabled={status === 'loading'}
              onClick={pauseOrResume}
              style={{
                fontSize: 12,
                padding: '5px 10px',
                borderColor: '#1b4d2e',
                color: '#1b4d2e',
                fontWeight: 700,
              }}
            >
              {status === 'loading' ? '⏳ Loading…' : status === 'paused' ? '▶ Resume' : '⏸ Pause'}
            </button>
            <button
              type="button"
              className="btn light"
              onClick={cycleRate}
              title="Change reading speed"
              style={{ fontSize: 11, padding: '5px 8px' }}
            >
              {rate}x
            </button>
            <button
              type="button"
              className="btn light"
              onClick={stop}
              style={{ fontSize: 12, padding: '5px 10px' }}
            >
              ⏹ Stop
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className="row"
      style={{
        gap: 8,
        alignItems: 'center',
        flexWrap: 'wrap',
        padding: '8px 12px',
        borderRadius: 10,
        background: status !== 'idle' ? 'rgba(27, 77, 46, 0.08)' : 'var(--bg-soft, #f8fafc)',
        border: `1px solid ${status !== 'idle' ? '#699e34' : 'var(--line)'}`,
      }}
    >
      {status === 'idle' ? (
        <>
          <button
            type="button"
            className="btn light"
            onClick={() => start()}
            style={{
              fontSize: 12.5,
              padding: '5px 12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              borderColor: '#1b4d2e',
              color: '#1b4d2e',
              fontWeight: 700,
            }}
          >
            🔊 {label}
          </button>
          <select
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            aria-label="Narrator voice"
            style={{
              width: 'auto',
              padding: '4px 8px',
              fontSize: 12,
              borderRadius: 8,
              border: '1px solid var(--line)',
              background: '#fff',
            }}
          >
            {OPENAI_VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                Voice: {v.label}
              </option>
            ))}
          </select>
        </>
      ) : (
        <>
          <button
            type="button"
            className="btn"
            disabled={status === 'loading'}
            onClick={pauseOrResume}
            style={{ fontSize: 12.5, padding: '5px 12px', background: '#1b4d2e', borderColor: '#1b4d2e' }}
          >
            {status === 'loading' ? '⏳ Generating audio…' : status === 'paused' ? '▶ Resume' : '⏸ Pause'}
          </button>
          <button
            type="button"
            className="btn light"
            onClick={stop}
            style={{ fontSize: 12.5, padding: '5px 10px' }}
          >
            ⏹ Stop
          </button>
          <button
            type="button"
            className="btn light"
            onClick={cycleRate}
            title="Change reading speed"
            style={{ fontSize: 12, padding: '5px 9px', fontWeight: 700 }}
          >
            {rate}x
          </button>
          <span className="muted" style={{ fontSize: 12, fontWeight: 600 }}>
            {status === 'loading'
              ? 'Preparing OpenAI voice…'
              : status === 'paused'
                ? 'Paused'
                : 'Reading case aloud…'}
            {progress.total > 1 ? ` (${progress.current}/${progress.total})` : ''}
          </span>
        </>
      )}
    </div>
  );
}
