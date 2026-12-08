import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { pinnedAudioUrl, type RawVerse, type SurahData } from "@/data/quran";
import { recitationUrl } from "@/data/reciters";

export type AudioStatus = "idle" | "loading" | "playing" | "paused" | "error";

export type AudioController = {
  current: RawVerse | null;
  status: AudioStatus;
  error: string | null;
  time: number;
  duration: number;
  repeat: boolean;
  canNext: boolean;
  canPrev: boolean;
  play: (verse?: RawVerse) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (time: number) => void;
  toggleRepeat: () => void;
  stop: () => void;
  retry: () => void;
};

const ERROR_MESSAGE = "Audio could not be loaded. Reading continues without it.";

/**
 * Verse-by-verse recitation, streamed. No file is downloaded for offline use,
 * by design. The player is a single native instance whose source is replaced
 * per ayah, so background playback and iOS audio-session interruptions are
 * handled by the system rather than by a playlist of HTML elements.
 */
export function useSurahAudio(surah: SurahData, reciter: string): AudioController {
  const player = useAudioPlayer(null, { updateInterval: 400 });
  const playback = useAudioPlayerStatus(player);
  const playlist = useMemo(
    () => surah.verses.filter((verse) => verse.n >= 0),
    [surah],
  );
  const [current, setCurrent] = useState<RawVerse | null>(null);
  const [status, setStatus] = useState<AudioStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [repeat, setRepeat] = useState(false);

  const currentRef = useRef<RawVerse | null>(null);
  const playingRef = useRef(false);
  const repeatRef = useRef(false);
  const reciterRef = useRef(reciter);
  const playlistRef = useRef(playlist);
  const surahRef = useRef(surah.n);
  const finishGuard = useRef(false);

  currentRef.current = current;
  playingRef.current = playback.playing;
  repeatRef.current = repeat;
  reciterRef.current = reciter;
  playlistRef.current = playlist;
  surahRef.current = surah.n;

  const playVerse = useCallback(
    (verse: RawVerse) => {
      // Tapping the ayah that is already loaded toggles it instead of restarting.
      if (currentRef.current?.n === verse.n) {
        if (playingRef.current) {
          player.pause();
          setStatus("paused");
        } else {
          player.play();
        }
        return;
      }
      const pinned = verse.au ? pinnedAudioUrl(surahRef.current, verse.au) : null;
      const url = recitationUrl(reciterRef.current, surahRef.current, verse.n, pinned);
      setCurrent(verse);
      setError(null);
      if (!url) {
        setStatus("error");
        setError("No audio is available for this verse.");
        return;
      }
      try {
        setStatus("loading");
        player.replace({ uri: url });
        player.play();
      } catch {
        setStatus("error");
        setError(ERROR_MESSAGE);
      }
    },
    [player],
  );

  // Leaving a surah stops its recitation rather than carrying an ayah from the
  // previous surah into the new reading surface.
  const previousSurah = useRef(surah.n);
  useEffect(() => {
    if (previousSurah.current === surah.n) return;
    previousSurah.current = surah.n;
    try {
      player.pause();
    } catch {
      // Ignore a player that was never loaded.
    }
    setCurrent(null);
    setStatus("idle");
    setError(null);
  }, [player, surah.n]);

  // Changing reciter stops the current file; playing on under the new name
  // would misrepresent what is being recited.
  const previousReciter = useRef(reciter);
  useEffect(() => {
    if (previousReciter.current === reciter) return;
    previousReciter.current = reciter;
    try {
      player.pause();
    } catch {
      // Ignore a player that was never loaded.
    }
    setCurrent(null);
    setStatus("idle");
    setError(null);
  }, [player, reciter]);

  useEffect(() => {
    if (!current) return;
    if (playback.playing) {
      setStatus("playing");
      setError(null);
    } else if (playback.isBuffering && status !== "error") {
      setStatus("loading");
    } else if (playback.isLoaded && status === "playing") {
      setStatus("paused");
    }
    // `status` is intentionally read from the previous render only for the
    // pause transition; including it would re-run on every status change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playback.playing, playback.isBuffering, playback.isLoaded, current]);

  const next = useCallback(() => {
    const list = playlistRef.current;
    const active = currentRef.current;
    const start = active ? list.findIndex((verse) => verse.n === active.n) : -1;
    for (let index = start + 1; index < list.length; index++) {
      if (list[index].au) {
        playVerse(list[index]);
        return;
      }
    }
    player.pause();
    setStatus("paused");
  }, [playVerse, player]);

  const previous = useCallback(() => {
    const list = playlistRef.current;
    const active = currentRef.current;
    const start = active ? list.findIndex((verse) => verse.n === active.n) : list.length;
    for (let index = start - 1; index >= 0; index--) {
      if (list[index].au) {
        playVerse(list[index]);
        return;
      }
    }
  }, [playVerse]);

  useEffect(() => {
    if (!playback.didJustFinish || !current) {
      finishGuard.current = false;
      return;
    }
    if (finishGuard.current) return;
    finishGuard.current = true;
    if (repeatRef.current) {
      void player.seekTo(0).then(() => player.play()).catch(() => setStatus("paused"));
      return;
    }
    next();
    // Only the completion edge should trigger advancement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playback.didJustFinish]);

  const play = useCallback(
    (verse?: RawVerse) => {
      if (verse) {
        playVerse(verse);
        return;
      }
      const active = currentRef.current;
      if (!active) {
        const first = playlistRef.current.find((candidate) => candidate.au);
        if (first) playVerse(first);
        return;
      }
      playVerse(active);
    },
    [playVerse],
  );

  const toggle = useCallback(() => {
    if (currentRef.current && playback.playing) {
      player.pause();
      setStatus("paused");
      return;
    }
    play();
  }, [play, playback.playing, player]);

  const seek = useCallback(
    (seconds: number) => {
      if (!Number.isFinite(seconds)) return;
      void player.seekTo(Math.max(0, seconds)).catch(() => undefined);
    },
    [player],
  );

  const stop = useCallback(() => {
    try {
      player.pause();
    } catch {
      // Ignore.
    }
    setCurrent(null);
    setStatus("idle");
    setError(null);
    setRepeat(false);
  }, [player]);

  const index = current ? playlist.findIndex((verse) => verse.n === current.n) : -1;
  const canNext = playlist.some((verse, position) => position > index && Boolean(verse.au));
  const canPrev = playlist.some((verse, position) => position < index && Boolean(verse.au));

  return {
    current,
    status,
    error,
    time: playback.currentTime ?? 0,
    duration: playback.duration ?? 0,
    repeat,
    canNext,
    canPrev,
    play,
    toggle,
    next,
    previous,
    seek,
    toggleRepeat: () => setRepeat((value) => !value),
    stop,
    retry: () => {
      if (currentRef.current) playVerse(currentRef.current);
    },
  };
}
