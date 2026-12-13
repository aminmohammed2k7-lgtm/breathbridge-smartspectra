import { useCallback, useEffect, useRef, useState } from "react";
import { Settings, Waves } from "lucide-react";
import {
  GENTLE_START_PERIOD_MS,
  breathPhase,
  breathsPerMin,
  nextGuidedPeriodMs,
  peakToPeakIntervals,
  restingPeriodMs,
  samplesFromTrace,
  settledBreathPeriod,
} from "@/pacer.mjs";
import {
  CALIBRATION_MS,
  calibrationRemaining,
  gatedDisplay,
  normalizeReadiness,
  pacerMayFollow,
} from "@/stability-gate.mjs";
import {
  LOCALE_LABELS,
  LOCALES,
  cueFromValidation,
  formatMark,
  formatSettle,
  formatWarm,
  speechLang,
  translate,
} from "@/i18n.mjs";
import { hintSaysTalking, metricStale, packetTalking, vitalWindow } from "@/vital-gate.mjs";
import { createTideAudio, type TideAudio } from "@/components/nefastide/tide-audio";
import { TidePool, type TideHandle } from "@/components/nefastide/tide-pool";
import type { BridgeEvent } from "@/components/nefastide/bridge";
import { replayMoment, sampleFrame, sampleTrace } from "@/sample-replay.mjs";

type Locale = "en" | "am" | "om";
type Screen = "home" | "timer" | "live";
type Run = "idle" | "marking" | "calibrating" | "guiding" | "paused";

const PREFS_KEY = "nefastide.prefs";

type Prefs = {
  locale: Locale;
  speech: boolean;
  speakTide: boolean;
  sound: boolean;
  phaseChime: boolean;
  statusCues: boolean;
  cameraId: string;
  breathingOnly: boolean;
  rememberKey: boolean;
  apiKey: string;
};

const STATUS_KEY: Record<string, string> = {
  reconnecting: "reconnecting",
  reconnected: "reconnected",
  "key-rejected": "keyRejected",
  "key-missing": "keyMissing",
  credits: "credits",
  configuration: "configuration",
  "camera-unavailable": "cameraUnavailable",
  "low-fps": "lowFps",
  "session-error": "sessionError",
  "session-ended": "sessionEnded",
  "breathing-only": "breathingOnly",
};

function loadPrefs(): Partial<Prefs> {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function isField(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT" ||
      target.isContentEditable)
  );
}

type GuideName = "inhale" | "hold" | "exhale";

function smoothstep(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function swellFor(phase: GuideName, progress: number) {
  const eased = smoothstep(progress);
  if (phase === "hold") return 1;
  if (phase === "inhale") return eased;
  return 1 - eased;
}

function speakLine(text: string, locale: Locale) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = speechLang(locale);
  utterance.rate = 0.92;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export function NefasTide({ hosted = false }: { hosted?: boolean } = {}) {
  const [locale, setLocale] = useState<Locale>("en");
  const [speech, setSpeech] = useState(true);
  const [speakTide, setSpeakTide] = useState(true);
  const [sound, setSound] = useState(true);
  const [phaseChime, setPhaseChime] = useState(true);
  const [statusCues, setStatusCues] = useState(true);
  const [ended, setEnded] = useState(false);
  const [signalHz, setSignalHz] = useState<number | null>(null);
  const [signalLow, setSignalLow] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [seenAt, setSeenAt] = useState({ pulse: 0, breathingRate: 0, hrv: 0 });
  const [talking, setTalking] = useState(false);
  const [hold, setHold] = useState("");
  const [consent, setConsent] = useState(false);
  const [adultOk, setAdultOk] = useState(false);
  const [replayOn, setReplayOn] = useState(false);
  const [cameraId, setCameraId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [rememberKey, setRememberKey] = useState(false);
  const [breathingOnly, setBreathingOnly] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const [cameras, setCameras] = useState<{ id: string; name: string | null }[]>([]);
  const [screen, setScreen] = useState<Screen>("home");
  const [run, setRun] = useState<Run>("idle");
  const [coach, setCoach] = useState("");
  const [banner, setBanner] = useState("");
  const [phase, setPhase] = useState<GuideName>("inhale");
  const [guidePhase, setGuidePhase] = useState<GuideName>("inhale");
  const [readiness, setReadiness] = useState("");
  const [tideLocked, setTideLocked] = useState(false);
  const [pace, setPace] = useState("");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<{ pulse: number | null; breathingRate: number | null; hrv: number | null }>({
    pulse: null,
    breathingRate: null,
    hrv: null,
  });
  const [preview, setPreview] = useState("");
  const [reduced, setReduced] = useState(false);
  const [prefsReady, setPrefsReady] = useState(false);

  const screenRef = useRef<Screen>("home");
  const runRef = useRef<Run>("idle");
  const localeRef = useRef<Locale>("en");
  const speechRef = useRef(true);
  const speakTideRef = useRef(false);
  const soundRef = useRef(true);
  const phaseChimeRef = useRef(true);
  const statusCuesRef = useRef(true);
  const hostedBootRef = useRef(false);
  const lastStatusAtRef = useRef(0);
  const mediaReadyRef = useRef(!hosted);
  const settingsRef = useRef(false);
  const periodRef = useRef(GENTLE_START_PERIOD_MS);
  const anchorRef = useRef(0);
  const pauseAtRef = useRef(0);
  const previousRunRef = useRef<Run>("guiding");
  const tapsRef = useRef<number[]>([]);
  const samplesRef = useRef<{ t: number; value: number }[]>([]);
  const lockedRef = useRef(false);
  const acceptRef = useRef(true);
  const genRef = useRef(0);
  const calibrationStartRef = useRef(0);
  const saidWaitRef = useRef(false);
  const lastCueRef = useRef("");
  const lastCueAtRef = useRef(0);
  const lastCountdownRef = useRef<number | null>(null);
  const phaseRef = useRef<GuideName>("inhale");
  const guidePhaseRef = useRef<GuideName>("inhale");
  const reducedRef = useRef(false);
  const driftRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const audioRef = useRef<TideAudio | null>(null);
  const tideRef = useRef<TideHandle | null>(null);
  const replayOnRef = useRef(false);
  const replayTimerRef = useRef<number | null>(null);
  const liveStartRef = useRef(0);
  const talkingRef = useRef(false);
  const holdRef = useRef("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLButtonElement>(null);
  const apiRef = useRef({
    startGentle: () => {},
    startMarking: () => {},
    stopAll: () => {},
    startReplay: () => {},
    onSpace: () => {},
    say: (_key: string) => {},
    cueStatus: (_key: string, _force?: boolean) => {},
    confirmStop: () => {},
  });

  screenRef.current = screen;
  runRef.current = run;
  localeRef.current = locale;
  speechRef.current = speech;
  speakTideRef.current = speakTide;
  soundRef.current = sound;
  phaseChimeRef.current = phaseChime;
  statusCuesRef.current = statusCues;
  settingsRef.current = settingsOpen;
  reducedRef.current = reduced;
  phaseRef.current = phase;

  const say = useCallback((key: string) => {
    const line = translate(localeRef.current, key);
    setCoach(line);
    if (speechRef.current && mediaReadyRef.current) speakLine(line, localeRef.current);
  }, []);

  const sayCue = useCallback(
    (key: string) => {
      const now = Date.now();
      if (key === "ready" && lastCueRef.current === "ready") return;
      if (key === lastCueRef.current && now - lastCueAtRef.current < 8000) return;
      lastCueRef.current = key;
      lastCueAtRef.current = now;
      say(key);
    },
    [say],
  );

  const cueStatus = useCallback(
    (key: string, force = false) => {
      const now = Date.now();
      if (!force && now - lastStatusAtRef.current < 2500) return;
      lastStatusAtRef.current = now;
      const line = translate(localeRef.current, key);
      setCoach(line);
      setStatusNote(line);
      if (!statusCuesRef.current || !mediaReadyRef.current) return;
      speakLine(line, localeRef.current);
      const kind = key === "breathLocked" ? "lock" : "warn";
      try {
        if (!audioRef.current) audioRef.current = createTideAudio();
        void audioRef.current.resume().then(() => audioRef.current?.statusChime(kind)).catch(() => {});
      } catch {
        /* audio can wait for a gesture */
      }
    },
    [],
  );

  const confirmStop = useCallback(() => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(220, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
      window.setTimeout(() => void ctx.close(), 500);
    } catch {
      /* no audio device */
    }
    const line = translate(localeRef.current, "stopped");
    setCoach(line);
    setStatusNote(line);
    if (statusCuesRef.current) speakLine(line, localeRef.current);
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  const ensureAudio = useCallback(async () => {
    if (!soundRef.current || !mediaReadyRef.current) return;
    try {
      if (!audioRef.current) audioRef.current = createTideAudio();
      await audioRef.current.resume();
    } catch {
      /* the browser can block audio until a gesture */
    }
  }, []);

  const tick = useCallback((now: number) => {
    if (runRef.current !== "guiding" && runRef.current !== "calibrating") {
      rafRef.current = null;
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
    if (liveStartRef.current) {
      const sec = Math.floor((Date.now() - liveStartRef.current) / 1000);
      setElapsedSec((current) => (current === sec ? current : sec));
    }
    if (runRef.current === "calibrating") {
      const remaining = calibrationRemaining(calibrationStartRef.current, Date.now(), false);
      const seconds = Math.ceil(remaining / 1000);
      const progress = 1 - remaining / CALIBRATION_MS;
      tideRef.current?.setSettle(Math.min(1, Math.max(0, progress)));
      tideRef.current?.setLevel(0.22, 0, false);
      if (seconds !== lastCountdownRef.current) {
        const first = lastCountdownRef.current == null;
        lastCountdownRef.current = seconds;
        setCountdown(seconds);
        if (first || seconds === 0 || seconds % 10 === 0) {
          setStatusNote(formatSettle(localeRef.current, seconds));
        }
        if (seconds === 0 && !saidWaitRef.current) {
          saidWaitRef.current = true;
          say("waiting");
        }
      }
      return;
    }
    tideRef.current?.setSettle(null);
    let elapsed = now - anchorRef.current;
    if (elapsed >= periodRef.current) {
      periodRef.current = nextGuidedPeriodMs(periodRef.current);
      anchorRef.current = now;
      elapsed = 0;
    }
    const step = breathPhase(elapsed, periodRef.current);
    const swell = swellFor(step.phase, step.progress);
    if (!reducedRef.current) driftRef.current += 0.012;
    tideRef.current?.setLevel(0.16 + swell * 0.78, driftRef.current, !reducedRef.current);
    if (soundRef.current) audioRef.current?.setSwell(swell);
    if (step.phase !== guidePhaseRef.current) {
      guidePhaseRef.current = step.phase;
      phaseRef.current = step.phase;
      setGuidePhase(step.phase);
      setPhase(step.phase);
      setStatusNote(translate(localeRef.current, step.phase));
      if (soundRef.current && phaseChimeRef.current) {
        audioRef.current?.chime(step.phase);
      }
      const voicePhase = speechRef.current && speakTideRef.current;
      if (voicePhase) speakLine(translate(localeRef.current, step.phase), localeRef.current);
    }
    const bpm = breathsPerMin(periodRef.current);
    if (bpm != null) {
      const line = `${translate(localeRef.current, "guidedPace")} ${bpm.toFixed(1)} ${translate(localeRef.current, "perMinute")}`;
      setPace((current) => (current === line ? current : line));
    }
  }, [say]);

  const startLoop = useCallback(() => {
    if (rafRef.current != null) return;
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const clearReplay = useCallback(() => {
    replayOnRef.current = false;
    if (replayTimerRef.current != null) window.clearInterval(replayTimerRef.current);
    replayTimerRef.current = null;
    setReplayOn(false);
  }, []);

  const stopAll = useCallback(() => {
    genRef.current += 1;
    stopLoop();
    audioRef.current?.stop();
    audioRef.current = null;
    window.speechSynthesis?.cancel();
    void window.nefastide?.stopLive();
    clearReplay();
    screenRef.current = "home";
    runRef.current = "idle";
    lockedRef.current = false;
    acceptRef.current = true;
    samplesRef.current = [];
    tapsRef.current = [];
    setScreen("home");
    setRun("idle");
    setBanner("");
    setPreview("");
    setCountdown(null);
    setPace("");
    setMetrics({ pulse: null, breathingRate: null, hrv: null });
    setTideLocked(false);
    setReadiness("");
    setSignalHz(null);
    setSignalLow(false);
    setElapsedSec(0);
    setSeenAt({ pulse: 0, breathingRate: 0, hrv: 0 });
    setTalking(false);
    setHold("");
    setEnded(false);
    liveStartRef.current = 0;
    talkingRef.current = false;
    holdRef.current = "";
    setGuidePhase("inhale");
    guidePhaseRef.current = "inhale";
    setCoach("");
  }, [clearReplay, stopLoop]);

  const startGentle = useCallback(() => {
    stopLoop();
    periodRef.current = GENTLE_START_PERIOD_MS;
    anchorRef.current = performance.now();
    screenRef.current = "timer";
    runRef.current = "guiding";
    setScreen("timer");
    setRun("guiding");
    setBanner("");
    setPhase("inhale");
    say("gentleStarted");
    void ensureAudio();
    startLoop();
  }, [ensureAudio, say, startLoop, stopLoop]);

  const startMarking = useCallback(() => {
    stopLoop();
    tapsRef.current = [];
    screenRef.current = "timer";
    runRef.current = "marking";
    setScreen("timer");
    setRun("marking");
    setPace("");
    setBanner("");
    say("markPrompt");
  }, [say, stopLoop]);

  const recordTap = useCallback(() => {
    const taps = tapsRef.current;
    taps.push(performance.now());
    if (taps.length < 3) {
      const line = formatMark(localeRef.current, taps.length);
      setCoach(line);
      if (speechRef.current) speakLine(line, localeRef.current);
      return;
    }
    const first = taps[0] ?? 0;
    const second = taps[1] ?? 0;
    const third = taps[2] ?? 0;
    const period = restingPeriodMs([second - first, third - second]);
    if (period == null) {
      tapsRef.current = [];
      say("uneven");
      return;
    }
    periodRef.current = period;
    anchorRef.current = performance.now();
    runRef.current = "guiding";
    setRun("guiding");
    setPhase("inhale");
    say("rhythmStarted");
    void ensureAudio();
    startLoop();
  }, [ensureAudio, say, startLoop]);

  const pause = useCallback(() => {
    previousRunRef.current = runRef.current === "paused" ? previousRunRef.current : runRef.current;
    pauseAtRef.current = performance.now();
    runRef.current = "paused";
    setRun("paused");
    stopLoop();
    audioRef.current?.setSwell(0);
    if (statusCuesRef.current) cueStatus("paused", true);
    else say("paused");
  }, [cueStatus, say, stopLoop]);

  const resume = useCallback(() => {
    const delta = performance.now() - pauseAtRef.current;
    const previous = previousRunRef.current === "calibrating" ? "calibrating" : "guiding";
    if (previous === "calibrating") {
      calibrationStartRef.current += delta;
      if (liveStartRef.current) liveStartRef.current += delta;
      runRef.current = "calibrating";
      setRun("calibrating");
      startLoop();
      if (statusCuesRef.current) cueStatus("resumed", true);
      return;
    }
    anchorRef.current += delta;
    if (liveStartRef.current) liveStartRef.current += delta;
    runRef.current = "guiding";
    setRun("guiding");
    void ensureAudio();
    startLoop();
    if (statusCuesRef.current) cueStatus("resumed", true);
  }, [cueStatus, ensureAudio, startLoop]);

  const applyMetrics = useCallback((frame: unknown, timestampUs: number) => {
    if (!acceptRef.current || screenRef.current !== "live") return;
    if (holdRef.current) {
      setMetrics({ pulse: null, breathingRate: null, hrv: null });
      return;
    }
    const display = gatedDisplay(frame);
    const personTalking = packetTalking(frame) || talkingRef.current;
    if (packetTalking(frame)) {
      talkingRef.current = true;
      setTalking(true);
    } else if (frame && typeof frame === "object" && "talking" in frame && frame.talking === false) {
      talkingRef.current = false;
      setTalking(false);
    }
    setMetrics(
      personTalking
        ? { pulse: null, breathingRate: null, hrv: null }
        : {
            pulse: display.pulse,
            breathingRate: display.breathingRate,
            hrv: display.hrv,
          },
    );
    if (personTalking) return;
    const nowSeen = Date.now();
    setSeenAt((prev) => {
      const next = {
        pulse: display.pulse != null && display.pulse > 0 && nowSeen - prev.pulse > 250 ? nowSeen : prev.pulse,
        breathingRate:
          display.breathingRate != null && display.breathingRate > 0 && nowSeen - prev.breathingRate > 250
            ? nowSeen
            : prev.breathingRate,
        hrv: display.hrv != null && display.hrv > 0 && nowSeen - prev.hrv > 250 ? nowSeen : prev.hrv,
      };
      if (next.pulse === prev.pulse && next.breathingRate === prev.breathingRate && next.hrv === prev.hrv) return prev;
      return next;
    });
    if (replayOnRef.current && lockedRef.current) return;
    const breathing = (frame as { breathing?: { upperTrace?: unknown } } | null)?.breathing;
    const extra = samplesFromTrace(breathing?.upperTrace, timestampUs);
    if (extra.length > 0) {
      samplesRef.current.push(...extra);
      const latest = extra[extra.length - 1]?.t ?? 0;
      samplesRef.current = samplesRef.current.filter((sample) => sample.t >= latest - 45_000);
    }
    if (lockedRef.current) return;
    if (!display.feedsPacer || !pacerMayFollow(display.feedsPacer)) return;
    const period = settledBreathPeriod(peakToPeakIntervals(samplesRef.current));
    if (period == null) return;
    lockedRef.current = true;
    setTideLocked(true);
    periodRef.current = period;
    anchorRef.current = performance.now();
    runRef.current = "guiding";
    setRun("guiding");
    setCountdown(null);
    setStatusNote(translate(localeRef.current, "breathLocked"));
    cueStatus("breathLocked", true);
    void ensureAudio();
    startLoop();
  }, [cueStatus, ensureAudio, startLoop]);

  const startReplay = useCallback(() => {
    genRef.current += 1;
    stopLoop();
    audioRef.current?.stop();
    audioRef.current = null;
    window.speechSynthesis?.cancel();
    void window.nefastide?.stopLive();
    if (replayTimerRef.current != null) window.clearInterval(replayTimerRef.current);
    lockedRef.current = false;
    acceptRef.current = true;
    samplesRef.current = [];
    tapsRef.current = [];
    replayOnRef.current = true;
    liveStartRef.current = Date.now();
    talkingRef.current = false;
    screenRef.current = "live";
    runRef.current = "guiding";
    periodRef.current = GENTLE_START_PERIOD_MS;
    anchorRef.current = performance.now();
    phaseRef.current = "inhale";
    guidePhaseRef.current = "inhale";
    setReplayOn(true);
    setScreen("live");
    setRun("guiding");
    setBanner(translate(localeRef.current, "sampleReplay"));
    setPreview("");
    setCountdown(null);
    setPace("");
    setMetrics({ pulse: null, breathingRate: null, hrv: null });
    setTideLocked(false);
    setReadiness("");
    setSignalHz(null);
    setSignalLow(false);
    setElapsedSec(0);
    setSeenAt({ pulse: 0, breathingRate: 0, hrv: 0 });
    setTalking(false);
    setHold("");
    holdRef.current = "";
    setEnded(false);
    setPhase("inhale");
    setGuidePhase("inhale");
    say("centerFace");
    void ensureAudio();
    startLoop();
    const pump = () => {
      if (!replayOnRef.current || screenRef.current !== "live") return;
      const moment = replayMoment(Date.now() - liveStartRef.current);
      holdRef.current = moment.hold;
      setHold(moment.hold);
      talkingRef.current = moment.talking;
      setTalking(moment.talking);
      if (moment.hold === "frame") setStatusNote(translate(localeRef.current, "centerFace"));
      else if (moment.hold === "talk") setStatusNote(translate(localeRef.current, "talking"));
      else if (moment.hold === "move") setStatusNote(translate(localeRef.current, "holdStill"));
      if (moment.hold) apiRef.current.cueStatus("signalPaused");
      const stamp = sampleFrame(sampleTrace()).timestampUs;
      applyMetrics(moment.frame, stamp);
    };
    pump();
    replayTimerRef.current = window.setInterval(pump, 1000);
  }, [applyMetrics, ensureAudio, say, startLoop, stopLoop]);

  const beginLive = useCallback(async () => {
    if (!adultOk) {
      say("adultRequired");
      return;
    }
    if (!consent) {
      say("optIn");
      return;
    }
    const bridge = window.nefastide;
    if (!bridge?.isDesktop) {
      setBanner(translate(localeRef.current, "desktopOnly"));
      say("desktopOnly");
      return;
    }
    const gen = ++genRef.current;
    clearReplay();
    replayOnRef.current = false;
    lockedRef.current = false;
    acceptRef.current = true;
    samplesRef.current = [];
    saidWaitRef.current = false;
    lastCountdownRef.current = null;
    screenRef.current = "live";
    runRef.current = "idle";
    setEnded(false);
    setScreen("live");
    setRun("idle");
    setBanner("");
    setMetrics({ pulse: null, breathingRate: null, hrv: null });
    setPreview("");
    setCountdown(null);
    setTideLocked(false);
    setReadiness("");
    setSignalHz(null);
    setSignalLow(false);
    const ready = await bridge.checkReadiness({ apiKey, breathingOnly });
    if (gen !== genRef.current) return;
    if (ready.message === "key-missing") {
      say("keyMissing");
      return;
    }
    const verdict = normalizeReadiness(ready.verdict);
    setReadiness(verdict);
    if (verdict === "Blocked" || verdict === "Inconclusive") {
      say(verdict === "Blocked" ? "blocked" : "inconclusive");
      return;
    }
    if (verdict === "Limited") say("limitedContinue");
    const started = await bridge.startLive({ apiKey, cameraId, breathingOnly });
    if (gen !== genRef.current) return;
    if (!started.ok) {
      const key = STATUS_KEY[started.message ?? ""] ?? "sessionError";
      say(key);
      return;
    }
    calibrationStartRef.current = Date.now();
    liveStartRef.current = Date.now();
    talkingRef.current = false;
    holdRef.current = "";
    setElapsedSec(0);
    setSeenAt({ pulse: 0, breathingRate: 0, hrv: 0 });
    setTalking(false);
    setHold("");
    runRef.current = "calibrating";
    setRun("calibrating");
    say("calibrating");
    startLoop();
  }, [adultOk, apiKey, breathingOnly, cameraId, clearReplay, consent, say, startLoop]);

  const onSpace = useCallback(() => {
    const current = runRef.current;
    if (screenRef.current === "home") {
      startGentle();
      return;
    }
    if (current === "marking") {
      recordTap();
      return;
    }
    if (current === "guiding" || current === "calibrating") {
      pause();
      return;
    }
    if (current === "paused") resume();
  }, [pause, recordTap, resume, startGentle]);

  useEffect(() => {
    apiRef.current.startGentle = startGentle;
    apiRef.current.startMarking = startMarking;
    apiRef.current.stopAll = stopAll;
    apiRef.current.startReplay = startReplay;
    apiRef.current.onSpace = onSpace;
    apiRef.current.say = say;
    apiRef.current.cueStatus = cueStatus;
    apiRef.current.confirmStop = confirmStop;
  });

  useEffect(() => {
    const stored = loadPrefs();
    if (stored.locale === "am" || stored.locale === "om" || stored.locale === "en") setLocale(stored.locale);
    if (typeof stored.speech === "boolean") setSpeech(stored.speech);
    if (typeof stored.speakTide === "boolean") setSpeakTide(stored.speakTide);
    if (typeof stored.sound === "boolean") setSound(stored.sound);
    if (typeof stored.phaseChime === "boolean") setPhaseChime(stored.phaseChime);
    if (typeof stored.statusCues === "boolean") setStatusCues(stored.statusCues);
    if (typeof stored.cameraId === "string") setCameraId(stored.cameraId);
    if (typeof stored.breathingOnly === "boolean") setBreathingOnly(stored.breathingOnly);
    if (typeof stored.rememberKey === "boolean") setRememberKey(stored.rememberKey);
    if (stored.rememberKey && typeof stored.apiKey === "string") setApiKey(stored.apiKey);
    setDesktop(Boolean(window.nefastide?.isDesktop));
    setPrefsReady(true);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(motion.matches);
    apply();
    motion.addEventListener("change", apply);
    return () => motion.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    document.documentElement.lang = speechLang(locale);
  }, [locale]);

  useEffect(() => {
    if (!prefsReady) return;
    const prefs: Prefs = {
      locale,
      speech,
      speakTide,
      sound,
      phaseChime,
      statusCues,
      cameraId,
      breathingOnly,
      rememberKey,
      apiKey: rememberKey ? apiKey : "",
    };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* storage unavailable */
    }
  }, [apiKey, breathingOnly, cameraId, locale, phaseChime, prefsReady, rememberKey, sound, speakTide, speech, statusCues]);

  useEffect(() => {
    const bridge = window.nefastide;
    if (!bridge?.isDesktop) return;
    return bridge.onEvent((event: BridgeEvent) => {
      if (event.type === "stopped") {
        if (screenRef.current !== "home") apiRef.current.stopAll();
        return;
      }
      if (event.type === "preview") {
        if (event.dataUrl.startsWith("data:image/") && event.dataUrl.length < 200_000) setPreview(event.dataUrl);
        return;
      }
      if (event.type === "signal-rate") {
        if (replayOnRef.current) return;
        setSignalHz(typeof event.hz === "number" ? event.hz : null);
        setSignalLow(event.low);
        if (event.low) {
          setStatusNote(translate(localeRef.current, "metricSlow"));
          apiRef.current.cueStatus("signalPaused");
        }
        return;
      }
      if (event.type === "readiness") {
        const verdict = normalizeReadiness(event.verdict);
        setReadiness(verdict);
        if (verdict === "Blocked") apiRef.current.say("blocked");
        else if (verdict === "Limited") apiRef.current.say("limited");
        else if (verdict === "Inconclusive") apiRef.current.say("inconclusive");
        return;
      }
      if (event.type === "status") {
        if (event.status === "reconnecting") {
          acceptRef.current = false;
          setBanner(translate(localeRef.current, "reconnectBanner"));
          apiRef.current.say("reconnecting");
          return;
        }
        if (event.status === "reconnected") {
          acceptRef.current = true;
          setBanner("");
          apiRef.current.say("reconnected");
          return;
        }
        if (event.status === "running") return;
        const key = STATUS_KEY[event.status];
        if (!key) return;
        acceptRef.current = event.status === "breathing-only" || event.status === "low-fps";
        if (event.status !== "low-fps" && event.status !== "breathing-only") {
          runRef.current = "idle";
          setRun("idle");
        }
        if (event.status === "session-ended") setEnded(true);
        if (event.status === "low-fps" || event.status === "session-ended") {
          apiRef.current.cueStatus(event.status === "session-ended" ? "sessionEnded" : "signalPaused", true);
          return;
        }
        apiRef.current.say(key);
        return;
      }
      if (event.type === "validation") {
        const key = cueFromValidation(event.code, event.hint);
        const framing = key === "faceCamera" || key === "onePerson" || key === "brighterLight" || key === "softerLight" || key === "moveCloser" || key === "moveBack";
        const moving = key === "holdStill";
        if (hintSaysTalking(event.code, event.hint)) {
          talkingRef.current = true;
          holdRef.current = "talk";
          setTalking(true);
          setHold("talk");
          setMetrics({ pulse: null, breathingRate: null, hrv: null });
          setStatusNote(translate(localeRef.current, "talking"));
          apiRef.current.cueStatus("signalPaused");
        } else if (framing) {
          holdRef.current = "frame";
          setHold("frame");
          setMetrics({ pulse: null, breathingRate: null, hrv: null });
          setStatusNote(translate(localeRef.current, "centerFace"));
          apiRef.current.cueStatus("signalPaused");
          apiRef.current.say("centerFace");
          return;
        } else if (moving) {
          holdRef.current = "move";
          setHold("move");
          setMetrics({ pulse: null, breathingRate: null, hrv: null });
          setStatusNote(translate(localeRef.current, "holdStill"));
          apiRef.current.cueStatus("signalPaused");
        } else if (key === "ready") {
          talkingRef.current = false;
          holdRef.current = "";
          setTalking(false);
          setHold("");
        }
        if (key) sayCue(key);
        return;
      }
      if (event.type !== "metrics") return;
      applyMetrics(event.frame, event.timestampUs);
    });
  }, [applyMetrics, ensureAudio, sayCue, startLoop]);

  useEffect(() => {
    return () => {
      if (replayTimerRef.current != null) window.clearInterval(replayTimerRef.current);
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (screenRef.current === "home") {
          setSettingsOpen(false);
          return;
        }
        setSettingsOpen(false);
        apiRef.current.stopAll();
        apiRef.current.confirmStop();
        return;
      }
      if (event.key !== "m" && event.key !== "M" && event.key !== "r" && event.key !== "R" && event.key !== "l" && event.key !== "L" && event.code !== "Space") return;
      if (isField(event.target) || settingsRef.current) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "m" || event.key === "M") {
        event.preventDefault();
        setStatusCues((value) => !value);
        return;
      }
      if (event.key === "l" || event.key === "L") {
        event.preventDefault();
        setLocale((current) => (current === "en" ? "am" : current === "am" ? "om" : "en"));
        return;
      }
      if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        if (replayOnRef.current) apiRef.current.stopAll();
        else apiRef.current.startReplay();
        return;
      }
      if (screenRef.current === "home" && event.target instanceof HTMLElement && event.target.tagName === "BUTTON") {
        return;
      }
      event.preventDefault();
      apiRef.current.onSpace();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!hosted || hostedBootRef.current) return;
    hostedBootRef.current = true;
    startReplay();
  }, [hosted, startReplay]);

  useEffect(() => {
    if (!hosted) return;
    function arm() {
      mediaReadyRef.current = true;
      void ensureAudio();
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
    }
    window.addEventListener("pointerdown", arm);
    window.addEventListener("keydown", arm);
    return () => {
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
    };
  }, [ensureAudio, hosted]);

  useEffect(() => {
    if (screen !== "home") controlRef.current?.focus();
  }, [screen]);

  useEffect(() => {
    if (!settingsOpen) return;
    const root = dialogRef.current;
    if (!root) return;
    const focusable = () =>
      [...root.querySelectorAll<HTMLElement>("button, input, select, textarea, a[href]")].filter(
        (node) => !node.hasAttribute("disabled"),
      );
    focusable()[0]?.focus();
    function onTab(event: KeyboardEvent) {
      if (event.key !== "Tab") return;
      const nodes = focusable();
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    root.addEventListener("keydown", onTab);
    return () => root.removeEventListener("keydown", onTab);
  }, [settingsOpen]);

  useEffect(() => {
    if (!settingsOpen || !desktop || !consent || !window.nefastide) return;
    let cancel = false;
    void window.nefastide.listCameras().then((result) => {
      if (!cancel && result.ok) setCameras(result.cameras);
    });
    return () => {
      cancel = true;
    };
  }, [consent, desktop, settingsOpen]);

  useEffect(() => {
    if (!sound) {
      audioRef.current?.setSwell(0);
      return;
    }
    if (runRef.current === "guiding") void ensureAudio();
  }, [ensureAudio, sound]);

  function deletePrefs() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    try {
      localStorage.removeItem(PREFS_KEY);
    } catch {
      /* already empty */
    }
    setLocale("en");
    setSpeech(true);
    setSpeakTide(true);
    setSound(true);
    setPhaseChime(true);
    setStatusCues(true);
    setApiKey("");
    setRememberKey(false);
    setCameraId("");
    setBreathingOnly(false);
    setConfirmDelete(false);
    say("prefsCleared");
  }

  const amharic = locale === "am";
  const display = amharic ? "font-ethiopic" : "font-display";
  const inSession = screen !== "home";
  const primary =
    "min-h-11 rounded-full bg-sand px-5 text-base font-medium text-night hover:bg-sand-deep disabled:cursor-not-allowed disabled:opacity-55";
  const quiet = "min-h-11 rounded-full border border-mist/30 bg-deep px-5 text-base text-foam";
  const langOn = "bg-sand font-medium text-night";
  const langOff = "bg-transparent text-foam";

  const phaseLabel = !inSession
    ? translate(locale, "waitingTide")
    : run === "calibrating" && countdown != null
      ? formatSettle(locale, countdown)
      : run === "guiding"
        ? translate(locale, guidePhase)
        : run === "paused"
          ? translate(locale, "paused")
          : run === "marking"
            ? translate(locale, "breathMark")
            : translate(locale, "waitingTide");

  const phaseCaption = replayOn
    ? translate(locale, "sampleReplayNote")
    : !inSession
      ? ""
      : run === "calibrating"
        ? banner
        : run === "guiding"
          ? pace
          : banner;

  const elapsedMs = elapsedSec * 1000;
  const nowMs = Date.now();
  const paused = talking || hold !== "";
  const breathShown = vitalWindow("breathingRate", elapsedMs, paused ? null : metrics.breathingRate, paused);
  const pulseShown = vitalWindow("pulse", elapsedMs, paused ? null : metrics.pulse, paused);
  const hrvShown = vitalWindow("hrv", elapsedMs, paused ? null : metrics.hrv, paused);
  const breathStale = breathShown.show && metricStale(seenAt.breathingRate, nowMs);
  const pulseStale = pulseShown.show && metricStale(seenAt.pulse, nowMs);
  const hrvStale = hrvShown.show && metricStale(seenAt.hrv, nowMs);
  useEffect(() => {
    if (screen !== "live") return;
    if (breathStale || pulseStale || hrvStale) cueStatus("signalPaused");
  }, [breathStale, cueStatus, hrvStale, pulseStale, screen]);
  const vitalTone = (shown: boolean, stale: boolean): "steady" | "wait" | "stale" => {
    if (!shown || paused) return "wait";
    return stale ? "stale" : "steady";
  };
  const vitalText = (gate: { show: boolean; remainingSec: number }, value: number | null) => {
    if (gate.show && value != null && value > 0 && !paused) return String(Math.round(value));
    if (gate.remainingSec > 0) return translate(locale, "warmingUp");
    return translate(locale, "settling");
  };
  const warmDetail = (gate: { show: boolean; remainingSec: number }, stale: boolean, extra = "") => {
    if (stale) return translate(locale, "stale");
    if (extra) return extra;
    if (gate.remainingSec > 0) return formatWarm(locale, gate.remainingSec);
    return "";
  };
  const cameraValue =
    readiness === "Ready"
      ? translate(locale, "statusReady")
      : readiness === "Limited"
        ? translate(locale, "statusLimited")
        : readiness === "Blocked"
          ? translate(locale, "statusBlocked")
          : readiness === "Inconclusive"
            ? translate(locale, "statusUnclear")
            : run === "idle"
              ? translate(locale, "statusOff")
              : translate(locale, "settling");

  return (
    <div className={amharic ? "min-h-dvh text-foam font-ethiopic" : "min-h-dvh text-foam font-sans"}>
      {replayOn ? <p className="sample-pin">{translate(locale, "samplePin")}</p> : null}
      {hosted ? <p className="browser-banner">{translate(locale, "browserBanner")}</p> : null}
      <p className="wellbeing-banner" role="note">
        {translate(locale, "wellbeingBanner")}
      </p>
      <p className="sr-only" aria-live="assertive" aria-atomic="true">
        {coach}
      </p>
      <p className="sr-only" aria-live="polite">
        {statusNote}
      </p>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-20 focus:rounded-full focus:bg-sand focus:px-4 focus:py-2 focus:text-night"
      >
        {translate(locale, "skip")}
      </a>
      <div inert={settingsOpen ? true : undefined}>
        <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-8">
          <div className="flex items-center gap-3">
            <Waves className="size-6 text-sand" aria-hidden="true" />
            <div>
              <p className={`${display} text-xl leading-snug`}>NefasTide</p>
              <p className="text-sm leading-snug text-mist">{translate(locale, "tagline")}</p>
            </div>
            {screen === "live" ? (
              <p className={replayOn ? "replay-badge" : "replay-badge mode-live"}>
                {translate(locale, replayOn ? "sampleReplay" : "liveCamera")}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label={translate(locale, "language")} className="lang-switch">
              {LOCALES.map((code) => (
                <button
                  key={code}
                  type="button"
                  lang={code === "en" ? "en" : code === "am" ? "am" : "om"}
                  aria-pressed={locale === code}
                  className={locale === code ? langOn : langOff}
                  onClick={() => setLocale(code)}
                >
                  {LOCALE_LABELS[code]}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={quiet}
              aria-label={translate(locale, "settings")}
              onClick={() => {
                setConfirmDelete(false);
                setSettingsOpen(true);
              }}
            >
              <Settings className="size-5" aria-hidden="true" />
            </button>
          </div>
        </header>
        <main id="content" className="mx-auto w-full max-w-5xl px-5 pb-12 md:px-8">
          {!inSession ? (
            <div className="grid items-center gap-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <TidePool ref={tideRef} resting reduced={reduced} phaseLabel={phaseLabel} caption="" />
              <div className="grid gap-5">
                <h1 className={`${display} hero-title`}>{translate(locale, "homeTitle")}</h1>
                <p className="max-w-xl text-lg leading-relaxed text-mist">{translate(locale, "lede")}</p>
                <section aria-labelledby="adult-notice" className="grid max-w-xl gap-2 text-sm leading-relaxed">
                  <h2 id="adult-notice" className="text-base text-sand">
                    {translate(locale, "adultNotice")}
                  </h2>
                  <p>{translate(locale, "disclaimer")}</p>
                </section>
                <label className="check-row">
                  <input
                    type="checkbox"
                    className="mt-1 size-5 accent-sand"
                    checked={adultOk}
                    onChange={(event) => setAdultOk(event.target.checked)}
                  />
                  <span>{translate(locale, "adultConfirm")}</span>
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    className="mt-1 size-5 accent-sand"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                  />
                  <span>{translate(locale, "optIn")}</span>
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <button type="button" className={primary} onClick={startReplay}>
                    {translate(locale, "sampleReplay")}
                  </button>
                  <button type="button" className={quiet} onClick={startGentle}>
                    {translate(locale, "timerAction")}
                  </button>
                  <button
                    type="button"
                    className={quiet}
                    disabled={desktop && (!consent || !adultOk)}
                    onClick={() => {
                      void beginLive();
                    }}
                  >
                    {translate(locale, "liveAction")}
                  </button>
                </div>
                {desktop && !adultOk ? <p className="text-sm text-mist">{translate(locale, "adultRequired")}</p> : null}
                {desktop && adultOk && !consent ? (
                  <p className="text-sm text-mist">{translate(locale, "agreeFirst")}</p>
                ) : null}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="min-h-11 text-sm text-sand underline decoration-sand/40 underline-offset-4"
                    onClick={startMarking}
                  >
                    {translate(locale, "matchBreath")}
                  </button>
                  <button
                    type="button"
                    className="min-h-11 text-sm text-sand underline decoration-sand/40 underline-offset-4"
                    onClick={() => {
                      setCoach(translate(locale, "sampleCue"));
                      speakLine(translate(locale, "sampleCue"), locale);
                    }}
                  >
                    {translate(locale, "sampleButton")}
                  </button>
                </div>
                <ShortcutHints locale={locale} />
                <section aria-labelledby="disclosures" className="grid gap-2 text-sm leading-relaxed text-foam">
                  <h2 id="disclosures" className="text-base text-sand">
                    {translate(locale, "disclosures")}
                  </h2>
                  <ul className="grid list-disc gap-2 pl-5">
                    <li>{translate(locale, "cFrames")}</li>
                    <li>
                      {translate(locale, "cNetwork")}{" "}
                      <a
                        className="text-sand underline decoration-sand/40 underline-offset-4"
                        href="https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy"
                      >
                        presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy
                      </a>
                    </li>
                    <li>{translate(locale, "cStorage")}</li>
                    <li>{translate(locale, "cDeletion")}</li>
                    <li>{translate(locale, "cSdkTelemetry")}</li>
                    <li>{translate(locale, "cAi")}</li>
                  </ul>
                </section>
                <p className="text-sm leading-relaxed text-mist">{translate(locale, "captionsNote")}</p>
              </div>
            </div>
          ) : (
            <div className="mx-auto grid max-w-2xl justify-items-center gap-6 text-center">
              <h1 className={`${display} text-3xl leading-snug`}>
                {translate(
                  locale,
                  replayOn ? "sampleReplay" : screen === "live" ? "liveTitle" : "timerTitle",
                )}
              </h1>
              <TidePool
                ref={tideRef}
                resting={run !== "guiding"}
                reduced={reduced}
                compact={run === "calibrating"}
                phaseLabel={phaseLabel}
                caption={phaseCaption}
              />
              <div
                className="sr-only"
                role="meter"
                aria-label={translate(locale, "tideLabel")}
                aria-valuemin={0}
                aria-valuemax={1}
                aria-valuenow={phase === "inhale" ? 1 : 0}
                aria-valuetext={phaseLabel}
              />
              {screen === "live" ? (
                <div className="status-bar" aria-label={translate(locale, "liveTitle")}>
                  <StatusPill
                    label={translate(locale, "statusCamera")}
                    value={replayOn ? translate(locale, "sampleReplay") : cameraValue}
                    tone={replayOn || readiness === "Ready" || readiness === "Limited" ? "steady" : "wait"}
                  />
                  <StatusPill
                    label={translate(locale, "breathWindow")}
                    value={vitalText(breathShown, metrics.breathingRate)}
                    detail={warmDetail(
                      breathShown,
                      breathStale,
                      tideLocked && breathShown.show && !paused ? translate(locale, "breathLocked") : "",
                    )}
                    tone={vitalTone(breathShown.show, breathStale)}
                  />
                  <StatusPill
                    label={translate(locale, "pulseWindow")}
                    value={vitalText(pulseShown, metrics.pulse)}
                    detail={warmDetail(pulseShown, pulseStale)}
                    tone={vitalTone(pulseShown.show, pulseStale)}
                  />
                  <StatusPill
                    label={translate(locale, "hrvWindow")}
                    value={vitalText(hrvShown, metrics.hrv)}
                    detail={warmDetail(hrvShown, hrvStale)}
                    tone={vitalTone(hrvShown.show, hrvStale)}
                  />
                </div>
              ) : null}
              {screen === "live" && paused ? (
                <p className="replay-badge" role="status">
                  {translate(locale, hold === "move" ? "holdStill" : hold === "frame" ? "centerFace" : "talking")}
                </p>
              ) : null}
              {screen === "live" && !replayOn ? (
                <p className="text-sm leading-relaxed text-mist tabular-nums">
                  {translate(locale, "signalRate")}:{" "}
                  {signalHz == null ? translate(locale, "signalRateIdle") : `${signalHz.toFixed(1)} / s`}
                  {signalLow ? ` ${translate(locale, "metricSlow")}` : ""}
                </p>
              ) : null}
              {screen === "live" && !replayOn && preview ? (
                <img
                  src={preview}
                  alt={translate(locale, "previewAlt")}
                  className="h-24 w-32 rounded-2xl object-cover ring-1 ring-sand/40"
                />
              ) : null}
              {screen === "live" && !replayOn && !preview ? (
                <p className="text-sm text-mist">{translate(locale, "previewOff")}</p>
              ) : null}
              <div className="flex flex-wrap justify-center gap-3">
                {run === "idle" && screen === "timer" ? (
                  <>
                    <button ref={controlRef} type="button" className={primary} onClick={startGentle}>
                      {translate(locale, "gentleAction")}
                    </button>
                    <button type="button" className={quiet} onClick={startMarking}>
                      {translate(locale, "matchBreath")}
                    </button>
                  </>
                ) : null}
                {run === "marking" ? (
                  <button ref={controlRef} type="button" className={primary} onClick={recordTap}>
                    {translate(locale, "breathMark")}
                  </button>
                ) : null}
                {run === "guiding" || run === "calibrating" ? (
                  <button ref={controlRef} type="button" className={primary} onClick={pause}>
                    {translate(locale, "pause")}
                  </button>
                ) : null}
                {run === "paused" ? (
                  <button ref={controlRef} type="button" className={primary} onClick={resume}>
                    {translate(locale, "resume")}
                  </button>
                ) : null}
                {run === "idle" && screen === "live" ? (
                  <button ref={controlRef} type="button" className={primary} onClick={startGentle}>
                    {translate(locale, "timerAction")}
                  </button>
                ) : null}
                <button type="button" className={quiet} onClick={stopAll}>
                  {translate(locale, "stop")}
                </button>
                {ended && !replayOn ? (
                  <button
                    type="button"
                    className={primary}
                    onClick={() => {
                      setEnded(false);
                      void beginLive();
                    }}
                  >
                    {translate(locale, "tryCamera")}
                  </button>
                ) : null}
                <button
                  type="button"
                  className={sound ? quiet : `${quiet} opacity-70`}
                  aria-pressed={sound}
                  onClick={() => setSound((value) => !value)}
                >
                  {translate(locale, "audioPacer")}
                </button>
              </div>
              <ShortcutHints locale={locale} />
              <p className="text-sm leading-relaxed text-mist">{translate(locale, "noHistory")}</p>
            </div>
          )}
          <p aria-hidden="true" className={coach ? `mx-auto mt-8 max-w-xl text-center text-2xl leading-snug ${display}` : "hidden"}>
            {coach}
          </p>
          {inSession ? null : (
            <p aria-hidden="true" className="mx-auto mt-3 max-w-xl text-center text-sm text-mist">
              {banner || pace}
            </p>
          )}
        </main>
        <footer className="shortcut-bar mx-auto w-full max-w-5xl px-5 pb-8 md:px-8">
          <ShortcutHints locale={locale} />
        </footer>
      </div>
      {settingsOpen ? (
        <div
          className="settings-layer"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSettingsOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            className="settings-panel"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="settings-title" className={`${display} text-2xl leading-snug`}>
                {translate(locale, "settings")}
              </h2>
              <button type="button" className={quiet} onClick={() => setSettingsOpen(false)}>
                {translate(locale, "close")}
              </button>
            </div>
            <section className="settings-section" aria-labelledby="key-heading">
              <h3 id="key-heading">{translate(locale, "apiKey")}</h3>
              <label className="field">
                <span className="sr-only">{translate(locale, "apiKey")}</span>
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={apiKey}
                  placeholder={translate(locale, "keyPlaceholder")}
                  onChange={(event) => setApiKey(event.target.value.slice(0, 256))}
                />
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-sand"
                  checked={rememberKey}
                  onChange={(event) => setRememberKey(event.target.checked)}
                />
                <span>{translate(locale, "rememberKey")}</span>
              </label>
            </section>
            <section className="settings-section" aria-labelledby="camera-heading">
              <h3 id="camera-heading">{translate(locale, "camera")}</h3>
              {desktop && consent ? (
                <label className="field">
                  <span className="sr-only">{translate(locale, "camera")}</span>
                  <select value={cameraId} onChange={(event) => setCameraId(event.target.value)}>
                    <option value="">{translate(locale, "defaultCamera")}</option>
                    {cameras.map((camera) => (
                      <option key={camera.id} value={camera.id}>
                        {camera.name || camera.id}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="text-sm leading-relaxed text-mist">
                  {desktop ? translate(locale, "cameraLocked") : translate(locale, "desktopOnly")}
                </p>
              )}
              {desktop && consent && cameras.length === 0 ? (
                <p className="text-sm leading-relaxed text-mist">{translate(locale, "noCameras")}</p>
              ) : null}
            </section>
            <section className="settings-section" aria-labelledby="voice-heading">
              <h3 id="voice-heading">{translate(locale, "speech")}</h3>
              <label className="check-row">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-sand"
                  checked={speech}
                  onChange={(event) => setSpeech(event.target.checked)}
                />
                <span>{translate(locale, "speech")}</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-sand"
                  checked={speakTide}
                  onChange={(event) => setSpeakTide(event.target.checked)}
                />
                <span>{translate(locale, "speakTide")}</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-sand"
                  checked={sound}
                  onChange={(event) => setSound(event.target.checked)}
                />
                <span>{translate(locale, "sound")}</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-sand"
                  checked={phaseChime}
                  onChange={(event) => setPhaseChime(event.target.checked)}
                />
                <span>{translate(locale, "phaseChime")}</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-sand"
                  checked={statusCues}
                  onChange={(event) => setStatusCues(event.target.checked)}
                />
                <span>{translate(locale, "statusCues")}</span>
              </label>
              <p className="text-sm leading-relaxed text-mist">{translate(locale, "captionsNote")}</p>
            </section>
            <section className="settings-section" aria-labelledby="rate-heading">
              <h3 id="rate-heading">{translate(locale, "signalRate")}</h3>
              <p className="text-sm leading-relaxed text-foam tabular-nums">
                {replayOn || signalHz == null
                  ? translate(locale, "signalRateIdle")
                  : `${signalHz.toFixed(1)} / s`}
              </p>
              {signalLow && !replayOn ? (
                <p className="text-sm leading-relaxed text-mist">{translate(locale, "metricSlow")}</p>
              ) : null}
            </section>
            <section className="settings-section" aria-labelledby="session-heading">
              <h3 id="session-heading">{translate(locale, "liveTitle")}</h3>
              <label className="check-row">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-sand"
                  checked={breathingOnly}
                  onChange={(event) => setBreathingOnly(event.target.checked)}
                />
                <span>{translate(locale, "breathingOnlySetting")}</span>
              </label>
              <button type="button" className={quiet} onClick={deletePrefs}>
                {confirmDelete ? translate(locale, "confirmDelete") : translate(locale, "deletePrefs")}
              </button>
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function StatusPill({
  label,
  value,
  tone,
  detail = "",
}: {
  label: string;
  value: string;
  tone: "steady" | "wait" | "stale";
  detail?: string;
}) {
  return (
    <div className={`status-pill tone-${tone}`}>
      <span className="status-pill-label">{label}</span>
      <span className="status-pill-value">{value}</span>
      <span className="status-pill-detail">{detail || "\u00a0"}</span>
    </div>
  );
}

function ShortcutHints({ locale }: { locale: Locale }) {
  return (
    <ul className="shortcut-list" aria-label={translate(locale, "keyboard")}>
      <li>
        <kbd>Space</kbd>
        <span>{translate(locale, "hintSpace")}</span>
      </li>
      <li>
        <kbd>R</kbd>
        <span>{translate(locale, "hintReplay")}</span>
      </li>
      <li>
        <kbd>M</kbd>
        <span>{translate(locale, "hintMute")}</span>
      </li>
      <li>
        <kbd>L</kbd>
        <span>{translate(locale, "hintLang")}</span>
      </li>
    </ul>
  );
}
