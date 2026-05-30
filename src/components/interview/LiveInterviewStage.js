"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  HiOutlineArrowLeft,
  HiOutlineChatBubbleLeftRight,
  HiOutlineClock,
  HiOutlineDocumentText,
  HiOutlineMicrophone,
  HiOutlineNoSymbol,
  HiOutlineSparkles,
  HiOutlineVideoCamera,
} from "react-icons/hi2";

import {
  finishInterviewSession,
  getInterviewToken,
  getLiveConfig,
  saveInterviewTurn,
} from "@/lib/interview/interviewApi";
import {
  decodeBase64PcmToFloat32,
  formatTime,
  uint8ToBase64,
} from "@/lib/interview/audioUtils";
import { connectLiveSession } from "@/lib/interview/liveSessionClient";
import { mergeStreamingTranscript } from "@/lib/interview/transcriptMerge";
import { getDefaultInterviewVoice } from "@/config/interviewVoice";
import InterviewerVisual from "@/components/interview/InterviewerVisual";

const INTRO_CONTEXT_QUESTION_COUNT = 2;
const REQUIRED_TECHNICAL_QUESTIONS = 15;
// HirecruitAI live audio parity
const SILENCE_END_MS = 700;
const OUTPUT_SAMPLE_RATE = 24000;
const ENABLE_BARGE_IN = false;
const INTERRUPT_GUARD_MS = 700;
const USE_PRESENCE_RECOVERY = false;
const ENABLE_CLIENT_TURN_NUDGES = false;
const PRESENCE_FIRST_PROMPT_MS = 15000;
const PRESENCE_REPEAT_PROMPT_MS = 12000;
const PRESENCE_MAX_AI_PROMPTS = 3;

function normalizeClientConfig(config = {}) {
  const inputSampleRate = Number.parseInt(config.input_sample_rate, 10);
  const outputSampleRate = Number.parseInt(config.output_sample_rate, 10);
  const maxReconnectAttempts = Number.parseInt(
    config.max_reconnect_attempts,
    10,
  );

  if (
    !config.api_version ||
    !Number.isFinite(inputSampleRate) ||
    !Number.isFinite(outputSampleRate) ||
    !Number.isFinite(maxReconnectAttempts)
  ) {
    throw new Error("invalid_live_client_config");
  }

  const clientAudioStreamEndMs = Number.parseInt(
    config.client_audio_stream_end_ms,
    10,
  );

  return {
    apiVersion: config.api_version,
    wsEndpoint: config.ws_endpoint || "",
    inputSampleRate,
    outputSampleRate: OUTPUT_SAMPLE_RATE,
    maxReconnectAttempts,
    autoStartEnabled: Boolean(config.auto_start_enabled),
    initialClientTurnText: config.initial_client_turn_text || "",
    clientAudioStreamEndMs: Number.isFinite(clientAudioStreamEndMs)
      ? Math.max(0, clientAudioStreamEndMs)
      : SILENCE_END_MS,
  };
}

function getPcmRms(buffer) {
  const samples = new Int16Array(buffer);
  if (!samples.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const normalized = samples[i] / 32768;
    sum += normalized * normalized;
  }
  return Math.sqrt(sum / samples.length);
}

function getReadableErrorMessage(error) {
  const responseError =
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.data?.error ||
    error?.data?.message;
  const directMessage =
    error?.message ||
    error?.error?.message ||
    error?.details ||
    error?.statusText;

  return responseError || directMessage || "Failed to start the interview.";
}

function cleanTranscript(value = "") {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeTechnicalTranscript(value = "") {
  let text = cleanTranscript(value);
  if (!text) return "";

  const replacements = [
    [/\bl\s*m\s*s\b/gi, "LMS"],
    [/\bel\s*em\s*es\b/gi, "LMS"],
    [/\blearning management system\b/gi, "LMS"],
    [/\bl\s*l\s*m\b/gi, "LLM"],
    [/\bel\s*el\s*em\b/gi, "LLM"],
    [/\blarge language model\b/gi, "LLM"],
    [/\baws\b/gi, "AWS"],
    [/\bgcp\b/gi, "GCP"],
    [/\brest api\b/gi, "REST API"],
    [/\bjwt\b/gi, "JWT"],
    [/\bdsa\b/gi, "DSA"],
    [/\boop\b/gi, "OOP"],
    [/\bjpa\b/gi, "JPA"],
    [/\bapi\b/gi, "API"],
    [/\bsql\b/gi, "SQL"],
    [/\bhtml\b/gi, "HTML"],
    [/\bcss\b/gi, "CSS"],
    [/\bnode\s*(?:dot|\.)?\s*js\b/gi, "Node.js"],
    [/\bexpress\s*(?:dot|\.)?\s*js\b/gi, "Express.js"],
    [/\bvue\s*(?:dot|\.)?\s*js\b/gi, "Vue.js"],
    [/\bnext\s*(?:dot|\.)?\s*js\b/gi, "Next.js"],
    [/\bmongo\s*db\b/gi, "MongoDB"],
    [/\bpostgre\s*sql\b/gi, "PostgreSQL"],
    [/\bspring\s*boot\b/gi, "Spring Boot"],
    [/\bpower\s*bi\b/gi, "Power BI"],
    [/\breactive\b/gi, "React"],
    [/\b10\s*000\s+(?:borders|orders|photos|coders?)\b/gi, "10000 Coders"],
    [/\bten thousand\s+(?:borders|orders|photos|coders?)\b/gi, "10000 Coders"],
  ];

  replacements.forEach(([pattern, replacement]) => {
    text = text.replace(pattern, replacement);
  });

  if (
    /\belements?\b/i.test(text) &&
    /\b(student|course|assignment|learning|management|portal|dashboard|platform)\b/i.test(
      text,
    )
  ) {
    text = text.replace(/\belements?\b/gi, "LMS");
  }

  return cleanTranscript(text);
}

function normalizeQuestionKey(value = "") {
  return cleanTranscript(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isPresenceRecoveryPrompt(value = "") {
  const text = cleanTranscript(value).toLowerCase();
  if (!text) return false;
  return (
    text.includes("are you there") ||
    text.includes("waiting for your response") ||
    text.includes("unable to hear you") ||
    text.includes("check your microphone") ||
    text.includes("check microphone") ||
    text.includes("microphone or connection")
  );
}

function englishTranscriptScore(value = "") {
  const text = cleanTranscript(value);
  if (!text) return 0;
  if (!/[A-Za-z]/.test(text)) return 0;
  if (
    /[\u0900-\u097F\u0A00-\u0A7F\u0980-\u09FF\u0A80-\u0AFF\u0B80-\u0BFF]/.test(
      text,
    )
  ) {
    return 0;
  }

  const meaningfulChars = text.replace(/\s/g, "");
  if (!meaningfulChars) return 0;
  const englishLikeChars = meaningfulChars.replace(
    /[^A-Za-z0-9.,!?'"()\-/:;+#&@% ]/g,
    "",
  );
  return englishLikeChars.length / meaningfulChars.length;
}

function isLikelyEnglishTranscript(value = "") {
  return englishTranscriptScore(value) >= 0.82;
}

function pickEnglishTranscript(result) {
  const alternatives = Array.from({ length: result?.length || 0 }, (_, index) =>
    cleanTranscript(result[index]?.transcript || ""),
  ).filter(Boolean);

  if (!alternatives.length) return "";
  return alternatives
    .map((text) => ({ text, score: englishTranscriptScore(text) }))
    .sort((left, right) => right.score - left.score)[0].text;
}

function looksLikeQuestion(text = "") {
  const normalized = cleanTranscript(text).toLowerCase();
  if (!normalized) return false;
  const withoutGreeting = normalized.replace(
    /^(hello|hi|hey|good morning|good afternoon|good evening|okay|ok|right)[,.\s]+/,
    "",
  );
  return (
    normalized.includes("?") ||
    /^(can|could|would|what|why|how|when|where|tell|explain|describe|walk|please)\b/.test(
      withoutGreeting,
    )
  );
}

function hasInternalNarration(text = "") {
  return /initiating|protocol|persona|framework|confidence|checklist|technical interview framework|i've|i have successfully|i will initiate|my current focus|instructions|acknowledg|moving on|prioritizing|processed your input|defining interview|formulated/i.test(
    text,
  );
}

function looksLikeInternalMonologue(text = "") {
  const normalized = cleanTranscript(text).toLowerCase();
  if (!normalized) return false;

  return (
    hasInternalNarration(text) ||
    /\bi (?:am|'m) making sure\b/.test(normalized) ||
    /\bi will avoid\b/.test(normalized) ||
    /\bhow to elicit\b/.test(normalized) ||
    /\bprescribed flow\b/.test(normalized) ||
    /\bhyderabad[- ]accented\b/.test(normalized) ||
    /\bstarting with a warm\b/.test(normalized) ||
    /\bmoving to an open question\b/.test(normalized) ||
    /\binterview scenario\b/.test(normalized) ||
    /\bgeneric welcomes?\b/.test(normalized) ||
    (normalized.split(/\s+/).length > 35 &&
      /\bi (?:will|'ll|have|'ve|am)\b/.test(normalized))
  );
}

function formatQuestionForDisplay(value = "") {
  const text = cleanTranscript(value).replace(/\*\*/g, "");
  if (!text) return "";

  // Prefer the last spoken interviewer sentence, not planning text before it.
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => cleanTranscript(sentence))
    .filter(Boolean);

  for (let index = sentences.length - 1; index >= 0; index -= 1) {
    const sentence = sentences[index];
    if (!sentence.includes("?")) continue;
    if (looksLikeInternalMonologue(sentence)) continue;
    if (looksLikeQuestion(sentence)) return sentence;
  }

  const trailingQuestion = cleanTranscript(text.match(/([^.!?]*\?)\s*$/)?.[1] || "");
  if (
    trailingQuestion &&
    looksLikeQuestion(trailingQuestion) &&
    !looksLikeInternalMonologue(trailingQuestion)
  ) {
    return trailingQuestion;
  }

  const questionMatches = Array.from(
    text.matchAll(
      /((?:could you(?: please)?|can you(?: please)?|would you(?: please)?|please)\b[^?]{0,220}\?)/gi,
    ),
  )
    .map((match) => cleanTranscript(match[1]))
    .filter(
      (match) =>
        match &&
        looksLikeQuestion(match) &&
        !looksLikeInternalMonologue(match),
    );
  if (questionMatches.length) return questionMatches[questionMatches.length - 1];

  const requestMatches = Array.from(
    text.matchAll(
      /((?:could you please|can you please|tell me|give me|walk me through|explain|describe)\b[^.?!]{0,220}(?:[.?!]|$))/gi,
    ),
  )
    .map((match) =>
      cleanTranscript(match[1]).replace(
        /^(hello|hi|hey|good morning|good afternoon|good evening)[,.\s]+/i,
        "",
      ),
    )
    .filter(
      (match) =>
        match &&
        looksLikeQuestion(match) &&
        !looksLikeInternalMonologue(match),
    );
  if (requestMatches.length) return requestMatches[requestMatches.length - 1];

  if (looksLikeInternalMonologue(text)) return "";

  if (looksLikeQuestion(text) && !looksLikeInternalMonologue(text)) return text;

  return "";
}

function isLikelyHeadsetDevice(device) {
  const label = cleanTranscript(device?.label || "").toLowerCase();
  return /headset|headphone|earphone|airpod|airpods|bluetooth|buds|usb|jabra|boat|oneplus|realtek/.test(
    label,
  );
}

function isVirtualAudioDevice(device) {
  const label = cleanTranscript(device?.label || "").toLowerCase();
  return /virtual|teams|zoom|blackhole|aggregate|multi-output|screen|loopback/.test(
    label,
  );
}

function isLikelyNoiseAnswer(value = "") {
  const text = cleanTranscript(value).toLowerCase();
  if (!text) return true;
  if (isShortUnclearCompletion(text)) return false;

  const words = text.split(/\s+/).filter(Boolean);
  const explicitNegativeAnswer =
    /\b(no|not|don't|dont|didn't|didnt|never|nope|not sure|i do not|i don't)\b/.test(
      text,
    );

  if (words.length < 3 && !explicitNegativeAnswer) return true;

  const noisePatterns = [
    /\bare you there\b/,
    /\bhow are you there\b/,
    /^(hello|hi|hey|testing|test|check|mic check)(\s+\1)*$/,
    /^(yes|yeah|okay|ok|hmm|uh|um|ah)+$/,
  ];

  return noisePatterns.some((pattern) => pattern.test(text));
}

function isShortUnclearCompletion(value = "") {
  const text = cleanTranscript(value).toLowerCase();
  if (!text) return false;
  const compact = text.replace(/[^a-z0-9]/g, "");
  const words = text.split(/\s+/).filter(Boolean);

  if (
    /\b(i don't know|i dont know|don't know|dont know|not sure|no idea|skip|next question|move on|next|pass)\b/.test(
      text,
    )
  ) {
    return true;
  }

  if (/^(ah+|aah+|aw+|aww+|uh+|umm+|hm+|hmm+|ee+|eee+|aa+|aaa+|ok|okay|no|yes|yeah)$/i.test(text)) {
    return true;
  }

  return compact.length > 0 && compact.length <= 10 && words.length <= 2;
}

function isExplicitCompleteShortAnswer(value = "") {
  const text = cleanTranscript(value).toLowerCase();
  return /\b(no|not|don't|dont|didn't|didnt|never|nope|not sure|i do not|i don't|i have not|i haven't|i did not|i don't know|i dont know|skip|next question|move on|pass)\b/.test(
    text,
  );
}

function isAnswerReadyForTurn(value = "") {
  const text = cleanTranscript(value);
  if (isShortUnclearCompletion(text)) return true;
  if (!text || isLikelyNoiseAnswer(text)) {
    return false;
  }

  const words = text.split(/\s+/).filter(Boolean);
  if (isExplicitCompleteShortAnswer(text)) return true;
  // Hirecruit-style: accept short real answers; do not gate on English heuristics.
  return words.length >= 2;
}

function makeLocalTurn(sequence, question) {
  const now = new Date().toISOString();
  const questionType =
    sequence > INTRO_CONTEXT_QUESTION_COUNT ? "technical" : "context";
  return {
    id: `local-${sequence}-${Date.now()}`,
    sequence,
    questionType,
    question,
    answer: "",
    status: "current",
    matched: false,
    score: null,
    feedback: "",
    missing_keywords: [],
    strengths: [],
    asked_at: now,
    answered_at: null,
  };
}

export default function LiveInterviewStage({
  resumeText = "",
  voiceName: voiceNameProp,
  interviewTopic = null,
  interviewMode = "",
  preferredAudioDeviceId = "default",
  preferredAudioDeviceLabel = "System Default",
  preferredCameraEnabled = true,
  onRestart,
  onEndInterview,
}) {
  const voiceNameRef = useRef(voiceNameProp || getDefaultInterviewVoice());
  const resumeTextRef = useRef(resumeText);
  const interviewTopicRef = useRef(interviewTopic);
  const interviewModeRef = useRef(interviewMode);

  const [isRecording, setIsRecording] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isAISpeaking, setIsAISpeaking] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [errorMessage, setErrorMessage] = useState(null);
  const [sessionTime, setSessionTime] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [showStartPrompt, setShowStartPrompt] = useState(true);
  const [turns, setTurns] = useState([]);
  const [currentQuestionText, setCurrentQuestionText] = useState("");
  const [answerCaptureStatus, setAnswerCaptureStatus] = useState("idle");
  const [presenceNotice, setPresenceNotice] = useState("");
  const [studentName, setStudentName] = useState("");
  const [isFinishingReview, setIsFinishingReview] = useState(false);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState(
    preferredAudioDeviceId || "default",
  );
  const [activeAudioDeviceLabel, setActiveAudioDeviceLabel] =
    useState(preferredAudioDeviceLabel || "System Default");
  const [micStatusMessage, setMicStatusMessage] = useState(
    "Preparing microphone",
  );

  const sessionRef = useRef(null);
  const micResourcesRef = useRef(null);
  const inputAudioContextRef = useRef(null);
  const outputAudioContextRef = useRef(null);
  const outputGainRef = useRef(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef(new Set());
  const cameraStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const sessionTimerRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const clientConfigRef = useRef(null);
  const isAISpeakingRef = useRef(false);
  const isMutedRef = useRef(false);
  const isRecordingRef = useRef(false);
  const isShuttingDownRef = useRef(false);
  const interviewEndingRef = useRef(false);
  const connectingRef = useRef(false);
  const hasSetupCompleteRef = useRef(false);
  const hasSentInitialTurnRef = useRef(false);
  const receivedGoAwayRef = useRef(false);
  const sessionHandleRef = useRef(null);
  const audioStreamClosedRef = useRef(false);
  const connectSessionRef = useRef(null);
  const didBootstrapRef = useRef(false);
  const startRecordingRef = useRef(null);
  const stopRecordingRef = useRef(null);
  const startMicAfterGreetingRef = useRef(false);
  const greetingFallbackTimerRef = useRef(null);
  const sessionIdRef = useRef("");
  const turnsRef = useRef([]);
  const outputTranscriptRef = useRef("");
  const inputTranscriptRef = useRef("");
  const turnSequenceRef = useRef(0);
  const lastSavedAnswerKeyRef = useRef("");
  const addAnswerToLatestTurnRef = useRef(null);
  const speechRecognitionRef = useRef(null);
  const speechFinalTranscriptRef = useRef("");
  const speechInterimTranscriptRef = useRef("");
  const flushSpeechAnswerRef = useRef(null);
  const flushGeminiAnswerRef = useRef(null);
  const speechFlushRetryRef = useRef(null);
  const geminiFlushRetryRef = useRef(null);
  const selectedAudioDeviceIdRef = useRef(preferredAudioDeviceId || "default");
  const userSelectedAudioDeviceRef = useRef(
    Boolean(preferredAudioDeviceId && preferredAudioDeviceId !== "default"),
  );
  const activeAudioDeviceLabelRef = useRef(
    preferredAudioDeviceLabel || "System Default",
  );
  const lastVoiceDetectedAtRef = useRef(0);
  const micStatusLastUpdateRef = useRef(0);
  const lastAcceptedAnswerAtRef = useRef(0);
  const acceptedAnswerRef = useRef({ sequence: 0, answer: "" });
  const stuckPromptedSequenceRef = useRef(0);
  const lastTranscriptUpdateAtRef = useRef(0);
  const lastForcedTurnEndAtRef = useRef(0);
  const duplicateQuestionPromptKeyRef = useRef("");
  const lastInteractionAtRef = useRef(Date.now());
  const currentQuestionAskedAtRef = useRef(0);
  const presencePromptCountRef = useRef(0);
  const lastPresencePromptAtRef = useRef(0);
  const presencePromptActiveRef = useRef(false);
  // VAD only closes turns; selected-mic audio is streamed continuously.
  const lastSpeechAtRef = useRef(0);
  const sentAudioStreamEndRef = useRef(false);
  const SPEECH_RMS_THRESHOLD = 0.012;
  const INPUT_SAMPLE_RATE = 16000;

  const markInteraction = useCallback(() => {
    lastInteractionAtRef.current = Date.now();
  }, []);

  const startMicAfterGreeting = useCallback(() => {
    if (!startMicAfterGreetingRef.current) return;
    startMicAfterGreetingRef.current = false;
    if (greetingFallbackTimerRef.current) {
      window.clearTimeout(greetingFallbackTimerRef.current);
      greetingFallbackTimerRef.current = null;
    }
    startRecordingRef.current?.().catch(() => {});
  }, []);

  useEffect(() => {
    isAISpeakingRef.current = isAISpeaking;
  }, [isAISpeaking]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    const events = ["click", "keydown", "pointerdown", "touchstart"];
    events.forEach((eventName) =>
      window.addEventListener(eventName, markInteraction, { passive: true }),
    );
    return () => {
      events.forEach((eventName) =>
        window.removeEventListener(eventName, markInteraction),
      );
    };
  }, [markInteraction]);

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  const getAudioInputLabel = useCallback(
    (deviceId = selectedAudioDeviceIdRef.current) => {
      if (!deviceId || deviceId === "default") return "System Default";
      return (
        audioDevices.find((device) => device.deviceId === deviceId)?.label ||
        "Selected microphone"
      );
    },
    [audioDevices],
  );

  const refreshAudioDevices = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices) return;

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices
        .filter((device) => device.kind === "audioinput")
        .filter((device) => !isVirtualAudioDevice(device))
        .map((device, index) => ({
          deviceId: device.deviceId || `audio-${index}`,
          groupId: device.groupId || "",
          label: device.label || `Microphone ${index + 1}`,
        }));
      setAudioDevices(inputs);

      const selectedId = selectedAudioDeviceIdRef.current;
      const preferredDevice = inputs.find(isLikelyHeadsetDevice);
      if (
        selectedId !== "default" &&
        !inputs.some((device) => device.deviceId === selectedId)
      ) {
        selectedAudioDeviceIdRef.current = "default";
        userSelectedAudioDeviceRef.current = false;
        setSelectedAudioDeviceId("default");
        setActiveAudioDeviceLabel("System Default");
        activeAudioDeviceLabelRef.current = "System Default";
        setMicStatusMessage("Selected mic unavailable. Using system default.");
        if (isRecordingRef.current) {
          stopRecordingRef.current?.();
          window.setTimeout(() => {
            startRecordingRef.current?.().catch(() => {});
          }, 150);
        }
      } else if (
        preferredDevice &&
        selectedId === "default" &&
        !userSelectedAudioDeviceRef.current
      ) {
        selectedAudioDeviceIdRef.current = preferredDevice.deviceId;
        setSelectedAudioDeviceId(preferredDevice.deviceId);
        setActiveAudioDeviceLabel(preferredDevice.label);
        activeAudioDeviceLabelRef.current = preferredDevice.label;
        setMicStatusMessage(`Using ${preferredDevice.label}`);
        if (isRecordingRef.current) {
          stopRecordingRef.current?.();
          window.setTimeout(() => {
            startRecordingRef.current?.().catch(() => {});
          }, 150);
        }
      }
    } catch (error) {
      console.warn("Could not list audio input devices:", error);
    }
  }, []);

  useEffect(() => {
    let permissionStream = null;

    async function prepareAudioDevices() {
      if (typeof navigator === "undefined" || !navigator.mediaDevices) return;

      try {
        permissionStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
      } catch (error) {
        console.warn("Microphone permission preflight failed:", error);
        setMicStatusMessage("Microphone permission is required.");
      } finally {
        permissionStream?.getTracks().forEach((track) => track.stop());
        refreshAudioDevices();
      }
    }

    prepareAudioDevices();

    const handleDeviceChange = () => {
      refreshAudioDevices();
    };

    navigator.mediaDevices?.addEventListener?.(
      "devicechange",
      handleDeviceChange,
    );

    return () => {
      permissionStream?.getTracks().forEach((track) => track.stop());
      navigator.mediaDevices?.removeEventListener?.(
        "devicechange",
        handleDeviceChange,
      );
    };
  }, [refreshAudioDevices]);

  useEffect(() => {
    if (!isConnected) return undefined;
    sessionTimerRef.current = window.setInterval(() => {
      setSessionTime((previous) => previous + 1);
    }, 1000);

    return () => {
      if (sessionTimerRef.current) {
        window.clearInterval(sessionTimerRef.current);
        sessionTimerRef.current = null;
      }
      if (greetingFallbackTimerRef.current) {
        window.clearTimeout(greetingFallbackTimerRef.current);
        greetingFallbackTimerRef.current = null;
      }
    };
  }, [isConnected]);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const clearPlaybackQueue = useCallback(() => {
    sourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch (_) {}
    });
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsAISpeaking(false);
    isAISpeakingRef.current = false;
  }, []);

  const stopOutputAudio = useCallback(() => {
    clearPlaybackQueue();
    if (outputAudioContextRef.current) {
      try {
        outputAudioContextRef.current.close();
      } catch (_) {}
    }
    outputAudioContextRef.current = null;
    outputGainRef.current = null;
  }, [clearPlaybackQueue]);

  const ensureOutputAudio = useCallback(() => {
    if (
      outputAudioContextRef.current &&
      outputAudioContextRef.current.state !== "closed"
    ) {
      return outputAudioContextRef.current;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContextClass({
      sampleRate: OUTPUT_SAMPLE_RATE,
    });
    const gain = ctx.createGain();
    gain.gain.value = isMutedRef.current ? 0 : 1;
    gain.connect(ctx.destination);

    outputAudioContextRef.current = ctx;
    outputGainRef.current = gain;
    nextStartTimeRef.current = ctx.currentTime;

    return ctx;
  }, []);

  const playAudioChunk = useCallback(
    (base64Data) => {
      const ctx = ensureOutputAudio();
      const gain = outputGainRef.current;
      if (!ctx || !gain) return;

      try {
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }

        const float32 = decodeBase64PcmToFloat32(base64Data);
        if (!float32.length) return;

        const audioBuffer = ctx.createBuffer(
          1,
          float32.length,
          OUTPUT_SAMPLE_RATE,
        );
        audioBuffer.getChannelData(0).set(float32);

        nextStartTimeRef.current = Math.max(
          nextStartTimeRef.current,
          ctx.currentTime,
        );

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(gain);
        source.addEventListener("ended", () => {
          sourcesRef.current.delete(source);
          if (sourcesRef.current.size === 0) {
            setIsAISpeaking(false);
            isAISpeakingRef.current = false;
          }
        });

        source.start(nextStartTimeRef.current);
        nextStartTimeRef.current += audioBuffer.duration;
        sourcesRef.current.add(source);
        setIsAISpeaking(true);
        isAISpeakingRef.current = true;
      } catch (error) {
        console.error("Playback error:", error);
      }
    },
    [ensureOutputAudio],
  );

  const startCamera = useCallback(async () => {
    try {
      setCameraError("");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      cameraStreamRef.current = stream;
      setIsCameraOn(true);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch(() => {});
      }
    } catch (error) {
      console.error("Camera error:", error);
      setCameraError("Camera unavailable");
      setIsCameraOn(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
  }, []);

  useEffect(() => {
    if (preferredCameraEnabled) startCamera();
    return () => {
      stopCamera();
    };
  }, [preferredCameraEnabled, startCamera, stopCamera]);

  useEffect(() => {
    if (isAISpeaking) setShowStartPrompt(false);
  }, [isAISpeaking]);

  const sendInitialTurn = useCallback(() => {
    if (
      !sessionRef.current ||
      !clientConfigRef.current.autoStartEnabled ||
      hasSentInitialTurnRef.current
    ) {
      return;
    }

    const topicTitle = interviewTopicRef.current?.title || "";
    const topicSubtitle =
      interviewTopicRef.current?.subtitle ||
      interviewTopicRef.current?.description ||
      "";
    const initialText = topicTitle
      ? [
          `The candidate selected ${topicTitle} for this mock interview.`,
          "Ask one concise question at a time.",
          "Wait until the candidate fully finishes each answer before you speak again.",
          "First ask for a short self-introduction.",
          topicSubtitle ? `Topic focus: ${topicSubtitle}.` : "",
        ]
          .filter(Boolean)
          .join(" ")
      : clientConfigRef.current.initialClientTurnText ||
        "The candidate has joined. Ask for a short introduction, then begin the mock interview. Wait for a complete answer before each next question.";

    try {
      sessionRef.current.sendClientContent({
        turns: [
          {
            role: "user",
            parts: [{ text: initialText }],
          },
        ],
        turnComplete: true,
      });
      hasSentInitialTurnRef.current = true;
      setShowStartPrompt(false);
    } catch (error) {
      console.error("Initial turn send error:", error);
    }
  }, []);

  const flushSpeechRecognitionAnswer = useCallback(() => {
    const answer = normalizeTechnicalTranscript(
      `${speechFinalTranscriptRef.current} ${speechInterimTranscriptRef.current}`,
    );
    if (!answer) return;
    if (!isAnswerReadyForTurn(answer)) {
      setAnswerCaptureStatus("unclear");
      return;
    }

    const selectedMicHadRecentVoice =
      Date.now() - lastVoiceDetectedAtRef.current <= 5000;
    if (!selectedMicHadRecentVoice) return;
    const msSinceTranscript = Date.now() - lastTranscriptUpdateAtRef.current;
    if (msSinceTranscript < 250) {
      window.clearTimeout(speechFlushRetryRef.current);
      speechFlushRetryRef.current = window.setTimeout(() => {
        flushSpeechAnswerRef.current?.();
      }, 300 - msSinceTranscript);
      return;
    }

    setAnswerCaptureStatus("saved");
    addAnswerToLatestTurnRef.current?.(answer);
    speechFinalTranscriptRef.current = "";
    speechInterimTranscriptRef.current = "";
  }, []);

  const flushGeminiInputAnswer = useCallback(() => {
    const answer = normalizeTechnicalTranscript(inputTranscriptRef.current);
    if (!answer) return;
    if (!isAnswerReadyForTurn(answer)) {
      setAnswerCaptureStatus("unclear");
      return;
    }
    const msSinceTranscript = Date.now() - lastTranscriptUpdateAtRef.current;
    if (msSinceTranscript < 250) {
      window.clearTimeout(geminiFlushRetryRef.current);
      geminiFlushRetryRef.current = window.setTimeout(() => {
        flushGeminiAnswerRef.current?.();
      }, 300 - msSinceTranscript);
      return;
    }
    setAnswerCaptureStatus("saved");
    addAnswerToLatestTurnRef.current?.(answer);
    inputTranscriptRef.current = "";
  }, []);

  useEffect(() => {
    flushSpeechAnswerRef.current = flushSpeechRecognitionAnswer;
  }, [flushSpeechRecognitionAnswer]);

  useEffect(() => {
    flushGeminiAnswerRef.current = flushGeminiInputAnswer;
  }, [flushGeminiInputAnswer]);

  const stopSpeechRecognition = useCallback(() => {
    flushSpeechAnswerRef.current?.();
    const recognition = speechRecognitionRef.current;
    speechRecognitionRef.current = null;
    if (!recognition) return;
    try {
      recognition.onend = null;
      recognition.onerror = null;
      recognition.onresult = null;
      recognition.stop();
    } catch (_) {}
  }, []);

  const startSpeechRecognition = useCallback(() => {
    if (typeof window === "undefined") return;
    if (speechRecognitionRef.current) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("SpeechRecognition is not available in this browser.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      recognition.lang = "en-IN";

      recognition.onresult = (event) => {
        let interim = "";
        let finalText = "";
        for (
          let index = event.resultIndex;
          index < event.results.length;
          index += 1
        ) {
          const transcript = normalizeTechnicalTranscript(
            pickEnglishTranscript(event.results[index]),
          );
          if (event.results[index]?.isFinal) {
            finalText = cleanTranscript(`${finalText} ${transcript}`);
          } else {
            interim = cleanTranscript(`${interim} ${transcript}`);
          }
        }

        if (finalText) {
          speechFinalTranscriptRef.current = cleanTranscript(
            `${speechFinalTranscriptRef.current} ${finalText}`,
          );
        }
        speechInterimTranscriptRef.current = interim;
        if (finalText || interim) {
          lastTranscriptUpdateAtRef.current = Date.now();
        }

        const visibleAnswer = normalizeTechnicalTranscript(
          `${speechFinalTranscriptRef.current} ${speechInterimTranscriptRef.current}`,
        );
        const selectedMicHasRecentVoice =
          Date.now() - lastVoiceDetectedAtRef.current <= 2500;
        if (visibleAnswer && selectedMicHasRecentVoice && !isLikelyNoiseAnswer(visibleAnswer)) {
          setAnswerCaptureStatus("listening");
        }
      };

      recognition.onerror = (event) => {
        if (!["aborted", "no-speech"].includes(event?.error)) {
          console.warn("SpeechRecognition error:", event?.error);
        }
      };

      recognition.onend = () => {
        if (!isRecordingRef.current || isShuttingDownRef.current) return;
        try {
          recognition.start();
        } catch (_) {}
      };

      speechRecognitionRef.current = recognition;
      recognition.start();
    } catch (error) {
      console.warn("SpeechRecognition start failed:", error);
      speechRecognitionRef.current = null;
    }
  }, []);

  const stopRecording = useCallback(() => {
    window.clearTimeout(speechFlushRetryRef.current);
    window.clearTimeout(geminiFlushRetryRef.current);
    if (sessionRef.current && !audioStreamClosedRef.current) {
      try {
        sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
        audioStreamClosedRef.current = true;
      } catch (_) {}
    }

    isRecordingRef.current = false;
    setIsRecording(false);
    setMicStatusMessage("Microphone paused");

    if (micResourcesRef.current) {
      const { source, workletNode, stream } = micResourcesRef.current;
      try {
        source?.disconnect();
        workletNode?.disconnect();
        stream?.getTracks().forEach((track) => track.stop());
      } catch (_) {}
      micResourcesRef.current = null;
    }

    if (inputAudioContextRef.current?.state !== "closed") {
      try {
        inputAudioContextRef.current.close();
      } catch (_) {}
    }
    inputAudioContextRef.current = null;
  }, []);

  useEffect(() => {
    stopRecordingRef.current = stopRecording;
  }, [stopRecording]);

  const startRecording = useCallback(async () => {
    if (!sessionRef.current) return;
    if (isRecordingRef.current) return;

    // Ensure client configuration is loaded before starting recording
    if (!clientConfigRef.current || !clientConfigRef.current.inputSampleRate) {
      console.error("Cannot start recording: client configuration not loaded");
      return;
    }

    setMicStatusMessage("Preparing microphone...");

    const buildAudioConstraints = (
      deviceId = selectedAudioDeviceIdRef.current,
    ) => {
      const base = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      };
      if (deviceId && deviceId !== "default") {
        return { ...base, deviceId: { exact: deviceId } };
      }
      return base;
    };

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: buildAudioConstraints(),
        });
      } catch (deviceError) {
        if (selectedAudioDeviceIdRef.current === "default") throw deviceError;
        console.warn("Selected microphone unavailable:", deviceError);
        selectedAudioDeviceIdRef.current = "default";
        setSelectedAudioDeviceId("default");
        setActiveAudioDeviceLabel("System Default");
        activeAudioDeviceLabelRef.current = "System Default";
        setMicStatusMessage("Selected mic unavailable. Using system default.");
        stream = await navigator.mediaDevices.getUserMedia({
          audio: buildAudioConstraints("default"),
        });
      }

      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      // Initialize AudioContext explicitly at 16000 Hz. The browser will natively
      // resample the 48kHz microphone stream down to 16kHz, adhering to the Live API
      // best practices without manual resampling in JS.
      const inputContext = new AudioContextClass({
        sampleRate: clientConfigRef.current.inputSampleRate || 16000,
      });
      inputAudioContextRef.current = inputContext;
      await inputContext.audioWorklet.addModule(
        "/worklets/mic-processor.worklet.js",
      );

      const activeTrack = stream.getAudioTracks()[0];
      const activeLabel =
        activeTrack?.label ||
        getAudioInputLabel(selectedAudioDeviceIdRef.current);
      if (activeTrack) {
        activeTrack.onended = () => {
          setErrorMessage(
            "Microphone disconnected. Reconnect your microphone or select another input, then restart the interview.",
          );
          setMicStatusMessage("Microphone disconnected.");
          stopRecordingRef.current?.();
        };
      }
      setActiveAudioDeviceLabel(activeLabel || "System Default");
      activeAudioDeviceLabelRef.current = activeLabel || "System Default";

      const source = inputContext.createMediaStreamSource(stream);
      const workletNode = new AudioWorkletNode(inputContext, "mic-processor");
      audioStreamClosedRef.current = false;
      lastSpeechAtRef.current = Date.now();
      lastVoiceDetectedAtRef.current = Date.now();
      sentAudioStreamEndRef.current = false;

      workletNode.port.onmessage = (event) => {
        if (!sessionRef.current || !isRecordingRef.current) return;

        try {
          if (isAISpeakingRef.current && !ENABLE_BARGE_IN) return;

          const clientConfig = clientConfigRef.current;
          if (!clientConfig) return;

          const now = Date.now();
          const rms = getPcmRms(event.data);
          const speaking = rms >= SPEECH_RMS_THRESHOLD;
          const silenceEndMs =
            clientConfig.clientAudioStreamEndMs ?? SILENCE_END_MS;

          if (speaking) {
            lastVoiceDetectedAtRef.current = now;
            lastSpeechAtRef.current = now;
            sentAudioStreamEndRef.current = false;
            if (now - micStatusLastUpdateRef.current >= 600) {
              setMicStatusMessage(
                `Using ${activeAudioDeviceLabelRef.current}`,
              );
              micStatusLastUpdateRef.current = now;
            }
          } else if (
            !sentAudioStreamEndRef.current &&
            now - lastSpeechAtRef.current >= silenceEndMs
          ) {
            sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
            sentAudioStreamEndRef.current = true;
          }

          const base64Data = uint8ToBase64(new Uint8Array(event.data));
          sessionRef.current.sendRealtimeInput({
            audio: {
              data: base64Data,
              mimeType: `audio/pcm;rate=${INPUT_SAMPLE_RATE}`,
            },
          });
        } catch (error) {
          console.error("Audio send error:", error);
        }
      };

      source.connect(workletNode);
      micResourcesRef.current = { source, workletNode, stream };
      setIsRecording(true);
      isRecordingRef.current = true;
      setMicStatusMessage(`Using ${activeLabel || "System Default"}`);
      refreshAudioDevices();
    } catch (error) {
      console.error("Microphone error:", error);
      setMicStatusMessage("Microphone permission or device access failed.");
      setErrorMessage("Could not access microphone. Please check permissions.");
    }
  }, [getAudioInputLabel, refreshAudioDevices]);

  useEffect(() => {
    startRecordingRef.current = startRecording;
  }, [startRecording]);

  const handleAudioDeviceChange = useCallback(
    (event) => {
      const nextDeviceId = event.target.value || "default";
      userSelectedAudioDeviceRef.current = true;
      selectedAudioDeviceIdRef.current = nextDeviceId;
      setSelectedAudioDeviceId(nextDeviceId);
      const nextLabel = getAudioInputLabel(nextDeviceId);
      setActiveAudioDeviceLabel(nextLabel);
      activeAudioDeviceLabelRef.current = nextLabel;
      setMicStatusMessage(`Switching to ${nextLabel}...`);

      if (isRecordingRef.current) {
        stopRecording();
        window.setTimeout(() => {
          startRecordingRef.current?.().catch(() => {});
        }, 150);
      }
    },
    [getAudioInputLabel, stopRecording],
  );

  // HirecruitAI uses Gemini input transcription only (no browser SpeechRecognition).

  const addQuestionTurn = useCallback((rawQuestion) => {
    const question = formatQuestionForDisplay(rawQuestion);
    if (!question || !looksLikeQuestion(question)) return;
    if (isPresenceRecoveryPrompt(question)) return;
    const questionKey = normalizeQuestionKey(question);

    const latest = turnsRef.current[turnsRef.current.length - 1];
    if (
      latest?.question &&
      normalizeQuestionKey(latest.question) === questionKey
    ) {
      setCurrentQuestionText(question);
      return;
    }

    const repeatedTurn = turnsRef.current.find(
      (turn) => normalizeQuestionKey(turn.question) === questionKey,
    );
    if (repeatedTurn) {
      setCurrentQuestionText("Requesting a fresh technical question...");
      if (
        sessionRef.current &&
        duplicateQuestionPromptKeyRef.current !== questionKey
      ) {
        duplicateQuestionPromptKeyRef.current = questionKey;
        try {
          sessionRef.current.sendClientContent({
            turns: [
              {
                role: "user",
                parts: [
                  {
                    text: [
                      "You repeated a question already asked in this session.",
                      "Do not save or continue this repeated question.",
                      "Ask one different technical question from the selected tech stack now.",
                      `Repeated question: "${question}".`,
                    ].join(" "),
                  },
                ],
              },
            ],
            turnComplete: true,
          });
        } catch (error) {
          console.warn("Could not request non-duplicate question:", error);
        }
      }
      return;
    }

    turnSequenceRef.current += 1;
    const nextTurn = makeLocalTurn(turnSequenceRef.current, question);
    currentQuestionAskedAtRef.current = Date.now();
    presencePromptCountRef.current = 0;
    lastPresencePromptAtRef.current = 0;
    presencePromptActiveRef.current = false;
    setPresenceNotice("");
    setCurrentQuestionText(question);
    setAnswerCaptureStatus("idle");
    setTurns((previous) => [...previous, nextTurn]);

    const sessionId = sessionIdRef.current;
    if (sessionId) {
      saveInterviewTurn(sessionId, {
        sequence: nextTurn.sequence,
        question: nextTurn.question,
        answer: "",
        topic:
          interviewTopicRef.current?.title || interviewModeRef.current || "",
        asked_at: nextTurn.asked_at || new Date().toISOString(),
        answered_at: null,
      })
        .then((savedTurn) => {
          setTurns((previous) =>
            previous.map((item) =>
              item.sequence === nextTurn.sequence
                ? {
                    ...item,
                    id: savedTurn.id || item.id,
                    status: savedTurn.status || item.status,
                  }
                : item,
            ),
          );
        })
        .catch((error) => {
          console.error("Question persistence error:", error);
        });
    }
  }, []);

  const persistAnsweredTurn = useCallback((turn, answer) => {
    const sessionId = sessionIdRef.current;
    if (!sessionId || !turn?.question || !answer) return;

    const answerKey = `${sessionId}:${turn.sequence}:${answer}`;
    if (lastSavedAnswerKeyRef.current === answerKey) return;
    lastSavedAnswerKeyRef.current = answerKey;

    saveInterviewTurn(sessionId, {
      sequence: turn.sequence,
      question: turn.question,
      answer,
      topic: interviewTopicRef.current?.title || interviewModeRef.current || "",
      asked_at: turn.asked_at || null,
      answered_at: new Date().toISOString(),
    })
      .then((savedTurn) => {
        setTurns((previous) =>
          previous.map((item) =>
            item.sequence === turn.sequence
              ? {
                  ...item,
                  id: savedTurn.id || item.id,
                  answer: savedTurn.answer || answer,
                  status: savedTurn.status || "pending",
                  matched: false,
                  score: 0,
                  marks_gained: 0,
                  total_marks: 10,
                  feedback: "",
                  missing_keywords: [],
                  strengths: [],
                  answered_at: new Date().toISOString(),
                }
              : item,
          ),
        );
      })
      .catch((error) => {
        console.error("Turn save error:", error);
        setTurns((previous) =>
          previous.map((item) =>
            item.sequence === turn.sequence
              ? {
                ...item,
                  status: "pending",
                  matched: false,
                  feedback:
                    "Answer saved locally. It will be reviewed after the interview.",
                }
              : item,
          ),
        );
      });
  }, []);

  const promptForNextQuestion = useCallback((sequence, answer, delay = 1500) => {
    window.setTimeout(() => {
      const latest = turnsRef.current[turnsRef.current.length - 1];
      const accepted =
        acceptedAnswerRef.current.sequence === sequence
          ? acceptedAnswerRef.current.answer
          : "";
      const latestAnswer = latest?.answer || accepted || cleanTranscript(answer);
      if (
        !sessionRef.current ||
        isAISpeakingRef.current ||
        interviewEndingRef.current ||
        !latestAnswer ||
        latest?.sequence !== sequence ||
        sequence !== turnSequenceRef.current ||
        stuckPromptedSequenceRef.current === sequence
      ) {
        return;
      }

      try {
        const topicTitle =
          interviewTopicRef.current?.title || interviewModeRef.current || "";
        const technicalAnswered = turnsRef.current.filter(
          (turn) =>
            turn.sequence > INTRO_CONTEXT_QUESTION_COUNT && Boolean(turn.answer),
        ).length;
        sessionRef.current.sendClientContent({
          turns: [
            {
              role: "user",
              parts: [
                {
                  text: [
                    `Candidate answered: "${latestAnswer}".`,
                    "Only speak the next interviewer response. Do not narrate your reasoning, planning, or instructions.",
                    "Acknowledge in one short phrase only if needed.",
                    topicTitle
                      ? `Ask the next ${topicTitle} interview question now.`
                      : "Ask the next relevant interview question now.",
                    `This session requires at least ${REQUIRED_TECHNICAL_QUESTIONS} technical questions after intro and project context. Technical answers completed so far: ${technicalAnswered}/${REQUIRED_TECHNICAL_QUESTIONS}.`,
                    "Do not repeat any question already asked in this session.",
                    "Do not give feedback yet. Ask only one question.",
                  ].join(" "),
                },
              ],
            },
          ],
          turnComplete: true,
        });
        stuckPromptedSequenceRef.current = sequence;
      } catch (error) {
        console.warn("Could not prompt next interview question:", error);
      }
    }, delay);
  }, []);

  const addAnswerToLatestTurn = useCallback(
    (rawAnswer) => {
      const answer = normalizeTechnicalTranscript(rawAnswer);
      if (!answer) return;
      if (!isAnswerReadyForTurn(answer)) {
        setAnswerCaptureStatus("unclear");
        return;
      }
      setAnswerCaptureStatus("saved");

      const latestOpenTurn = [...turnsRef.current]
        .reverse()
        .find((turn) => !turn.answer);

      if (!latestOpenTurn) return;

      setAnswerCaptureStatus("saved");
      setPresenceNotice("");
      presencePromptActiveRef.current = false;
      presencePromptCountRef.current = 0;
      lastPresencePromptAtRef.current = 0;
      lastAcceptedAnswerAtRef.current = Date.now();
      acceptedAnswerRef.current = {
        sequence: latestOpenTurn.sequence,
        answer,
      };
      stuckPromptedSequenceRef.current = 0;
      turnsRef.current = turnsRef.current.map((turn) =>
        turn.sequence === latestOpenTurn.sequence
          ? {
              ...turn,
              answer,
              status: "pending",
              answered_at: new Date().toISOString(),
            }
          : turn,
      );
      setTurns((previous) =>
        previous.map((turn) =>
          turn.sequence === latestOpenTurn.sequence
              ? {
                ...turn,
                answer,
                status: "pending",
                answered_at: new Date().toISOString(),
              }
            : turn,
        ),
      );

      persistAnsweredTurn(latestOpenTurn, answer);
      if (ENABLE_CLIENT_TURN_NUDGES) {
        promptForNextQuestion(latestOpenTurn.sequence, answer, 700);
      }
    },
    [persistAnsweredTurn, promptForNextQuestion],
  );

  useEffect(() => {
    addAnswerToLatestTurnRef.current = addAnswerToLatestTurn;
  }, [addAnswerToLatestTurn]);

  useEffect(() => {
    if (!USE_PRESENCE_RECOVERY || !isConnected || !isRecording) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      if (
        !sessionRef.current ||
        isAISpeakingRef.current ||
        interviewEndingRef.current
      ) {
        return;
      }

      const latest = turnsRef.current[turnsRef.current.length - 1];
      if (!latest || latest.answer || latest.sequence !== turnSequenceRef.current) {
        return;
      }

      const now = Date.now();
      const questionAskedAt =
        currentQuestionAskedAtRef.current || new Date(latest.asked_at).getTime();
      if (!Number.isFinite(questionAskedAt) || !questionAskedAt) return;

      const lastVoiceAfterQuestion = Math.max(
        questionAskedAt,
        lastVoiceDetectedAtRef.current || 0,
      );
      const noVoiceFor = now - lastVoiceAfterQuestion;

      if (noVoiceFor < PRESENCE_FIRST_PROMPT_MS) return;
      if (
        lastPresencePromptAtRef.current &&
        now - lastPresencePromptAtRef.current < PRESENCE_REPEAT_PROMPT_MS
      ) {
        return;
      }

      const promptCount = presencePromptCountRef.current;
      if (promptCount >= PRESENCE_MAX_AI_PROMPTS) return;

      const recoveryText =
        promptCount === 0
          ? "The candidate has been silent. Briefly say: Are you there? I'm waiting for your response. Do not ask a new interview question."
          : "The candidate is still silent. Briefly ask them to check their microphone or connection and continue when ready. Do not ask a new interview question.";

      try {
        presencePromptActiveRef.current = true;
        lastPresencePromptAtRef.current = now;
        presencePromptCountRef.current = promptCount + 1;
        sessionRef.current.sendClientContent({
          turns: [{ role: "user", parts: [{ text: recoveryText }] }],
          turnComplete: true,
        });
      } catch (error) {
        console.warn("Could not send presence recovery prompt:", error);
      }
    }, 3000);

    return () => window.clearInterval(interval);
  }, [isConnected, isRecording]);

  useEffect(() => {
    if (!isConnected || !ENABLE_CLIENT_TURN_NUDGES) return undefined;

    const interval = window.setInterval(() => {
      if (
        !sessionRef.current ||
        isAISpeakingRef.current ||
        interviewEndingRef.current
      ) {
        return;
      }

      const latest = turnsRef.current[turnsRef.current.length - 1];
      const accepted =
        acceptedAnswerRef.current.sequence === latest?.sequence
          ? acceptedAnswerRef.current.answer
          : "";
      const latestAnswer = latest?.answer || accepted;
      if (!latestAnswer || latest.sequence !== turnSequenceRef.current) {
        return;
      }

      if (
        stuckPromptedSequenceRef.current === latest.sequence ||
        Date.now() - lastAcceptedAnswerAtRef.current < 1800
      ) {
        return;
      }

      try {
        const technicalAnswered = turnsRef.current.filter(
          (turn) =>
            turn.sequence > INTRO_CONTEXT_QUESTION_COUNT && Boolean(turn.answer),
        ).length;
        sessionRef.current.sendClientContent({
          turns: [
            {
              role: "user",
              parts: [
                {
                  text: `Candidate answered: "${latestAnswer}". Only speak the next interviewer response. Do not narrate reasoning, planning, or instructions. Briefly acknowledge and ask one next relevant question. This session needs at least ${REQUIRED_TECHNICAL_QUESTIONS} technical questions after intro/project context; completed technical answers: ${technicalAnswered}/${REQUIRED_TECHNICAL_QUESTIONS}. Do not repeat a previous question.`,
                },
              ],
            },
          ],
          turnComplete: true,
        });
        stuckPromptedSequenceRef.current = latest.sequence;
      } catch (error) {
        console.warn("Could not recover stuck interview turn:", error);
      }
    }, 4000);

    return () => window.clearInterval(interval);
  }, [isConnected]);

  const handleServerMessage = useCallback(
    (message) => {
      if (interviewEndingRef.current) return;

      if (
        message.sessionResumptionUpdate?.resumable &&
        message.sessionResumptionUpdate?.newHandle
      ) {
        sessionHandleRef.current = message.sessionResumptionUpdate.newHandle;
      }

      if (message.goAway) {
        receivedGoAwayRef.current = true;
        setErrorMessage("Refreshing interviewer connection...");
      }

      if (message.setupComplete && !hasSetupCompleteRef.current) {
        hasSetupCompleteRef.current = true;
        connectingRef.current = false;
        reconnectAttemptsRef.current = 0;
        setConnectionStatus("connected");
        setIsConnected(true);
        setErrorMessage(null);
        startRecordingRef.current?.().catch(() => {});
        setShowStartPrompt(true);
        setMicStatusMessage("Listening — say hi to begin.");
        return;
      }

      const serverContent = message.serverContent;
      if (!serverContent) return;

      // Hirecruit order: play model audio first, then handle interrupt.
      if (serverContent.modelTurn?.parts) {
        for (const part of serverContent.modelTurn.parts) {
          const inlineAudio = part?.inlineData;
          if (inlineAudio?.data) {
            playAudioChunk(inlineAudio.data);
          }
        }
      }

      if (serverContent.interrupted) {
        if (!ENABLE_BARGE_IN) return;
        const likelyRealBargeIn =
          Date.now() - lastSpeechAtRef.current <= INTERRUPT_GUARD_MS;
        if (!likelyRealBargeIn) return;
        clearPlaybackQueue();
      }

      const outputText = cleanTranscript(
        serverContent.outputTranscription?.text || "",
      );
      if (outputText) {
        outputTranscriptRef.current = mergeStreamingTranscript(
          outputTranscriptRef.current,
          outputText,
        );
        if (!presencePromptActiveRef.current) {
          setCurrentQuestionText(
            formatQuestionForDisplay(outputTranscriptRef.current) ||
              "Preparing the next question...",
          );
        }
      }

      const inputText = normalizeTechnicalTranscript(
        serverContent.inputTranscription?.text || "",
      );
      if (inputText) {
        inputTranscriptRef.current = normalizeTechnicalTranscript(
          mergeStreamingTranscript(inputTranscriptRef.current, inputText),
        );
        lastTranscriptUpdateAtRef.current = Date.now();
        setAnswerCaptureStatus("listening");
      }

      if (serverContent.inputTranscription?.finished) {
        const finalAnswer = normalizeTechnicalTranscript(
          inputTranscriptRef.current,
        );
        if (finalAnswer) {
          flushGeminiAnswerRef.current?.();
        } else {
          setAnswerCaptureStatus("idle");
        }
        inputTranscriptRef.current = "";
      }

      if (serverContent.turnComplete) {
        flushGeminiAnswerRef.current?.();
        if (outputTranscriptRef.current) {
          if (
            !presencePromptActiveRef.current ||
            !isPresenceRecoveryPrompt(outputTranscriptRef.current)
          ) {
            addQuestionTurn(outputTranscriptRef.current);
          }
          presencePromptActiveRef.current = false;
          outputTranscriptRef.current = "";
        } else if (presencePromptActiveRef.current) {
          presencePromptActiveRef.current = false;
        }
      }
    },
    [addQuestionTurn, clearPlaybackQueue, playAudioChunk],
  );

  const teardownSession = useCallback(() => {
    clearReconnectTimer();
    stopRecording();
    stopOutputAudio();

    if (sessionTimerRef.current) {
      window.clearInterval(sessionTimerRef.current);
      sessionTimerRef.current = null;
    }
    if (greetingFallbackTimerRef.current) {
      window.clearTimeout(greetingFallbackTimerRef.current);
      greetingFallbackTimerRef.current = null;
    }

    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch (_) {}
    }
    sessionRef.current = null;
    connectingRef.current = false;
    hasSetupCompleteRef.current = false;
    hasSentInitialTurnRef.current = false;
    receivedGoAwayRef.current = false;
    startMicAfterGreetingRef.current = false;
    setIsConnected(false);
    setConnectionStatus("disconnected");
    setIsRecording(false);
    isRecordingRef.current = false;
  }, [clearReconnectTimer, stopOutputAudio, stopRecording]);

  const handleReconnect = useCallback(() => {
    if (
      isShuttingDownRef.current ||
      interviewEndingRef.current ||
      !connectSessionRef.current
    ) {
      return;
    }

    const maxAttempts = clientConfigRef.current?.maxReconnectAttempts || 6;
    if (reconnectAttemptsRef.current >= maxAttempts) {
      setConnectionStatus("disconnected");
      setErrorMessage(
        "The interviewer connection could not be restored. Please restart the interview.",
      );
      return;
    }

    reconnectAttemptsRef.current += 1;
    setConnectionStatus("reconnecting");
    setMicStatusMessage("Reconnecting interviewer...");
    setErrorMessage(
      `Reconnecting interviewer (${reconnectAttemptsRef.current}/${maxAttempts})...`,
    );

    reconnectTimerRef.current = window.setTimeout(() => {
      connectSessionRef.current(true);
    }, 1000 * reconnectAttemptsRef.current);
  }, []);

  const connectSession = useCallback(
    async (isReconnect = false) => {
      if (connectingRef.current || isShuttingDownRef.current) return;

      connectingRef.current = true;
      setConnectionStatus(isReconnect ? "reconnecting" : "connecting");
      setMicStatusMessage(
        isReconnect ? "Reconnecting AI..." : "Connecting AI...",
      );

      try {
        const tokenResponse = await getInterviewToken(
          resumeTextRef.current,
          voiceNameRef.current,
          {
            interviewTopic: interviewTopicRef.current,
            interviewMode: interviewModeRef.current,
            sessionId: isReconnect ? sessionIdRef.current : "",
            reconnect: isReconnect && Boolean(sessionIdRef.current),
          },
        );

        sessionIdRef.current = tokenResponse.session_id || "";
        setStudentName(tokenResponse.user_name || "");

        let runtimeConfig = tokenResponse.client_config || null;
        if (!runtimeConfig) {
          const liveConfigResponse = await getLiveConfig();
          runtimeConfig =
            liveConfigResponse?.config || liveConfigResponse || null;
        }

        clientConfigRef.current = normalizeClientConfig(runtimeConfig || {});
        if (!clientConfigRef.current.wsEndpoint) {
          throw new Error(
            "Live WebSocket endpoint is not configured. Restart the API server.",
          );
        }
        hasSetupCompleteRef.current = false;
        hasSentInitialTurnRef.current = false;

        ensureOutputAudio();

        const session = await connectLiveSession({
          token: tokenResponse.token,
          wsEndpoint: clientConfigRef.current.wsEndpoint,
          model: tokenResponse.model,
          sessionHandle: sessionHandleRef.current,
          onOpen: () => {},
          onMessage: handleServerMessage,
          onError: (error) => {
            console.error("Live session error:", error);
          },
          onClose: (closeEvent) => {
            if (closeEvent) {
              console.warn("Live session closed:", closeEvent);
            }
            connectingRef.current = false;
            stopRecording();
            stopOutputAudio();
            setIsConnected(false);

            if (isShuttingDownRef.current || interviewEndingRef.current) {
              setConnectionStatus("disconnected");
              return;
            }

            if (receivedGoAwayRef.current) {
              receivedGoAwayRef.current = false;
            }

            handleReconnect();
          },
        });

        sessionRef.current = session;
        if (hasSetupCompleteRef.current) {
          startRecordingRef.current?.().catch(() => {});
        }
      } catch (error) {
        connectingRef.current = false;

        if (
          error?.status === 403 &&
          error?.data?.error === "interview_limit_reached"
        ) {
          interviewEndingRef.current = true;
          setErrorMessage(
            "Unlimited mock interviews are enabled for this dashboard, but the voice session could not start. Please refresh and try again.",
          );
          setConnectionStatus("disconnected");
          return;
        }

        console.error("Connection error:", error);
        setErrorMessage(getReadableErrorMessage(error));
        setConnectionStatus("disconnected");
      }
    },
    [handleReconnect, handleServerMessage, stopOutputAudio, stopRecording],
  );

  useEffect(() => {
    connectSessionRef.current = connectSession;
  }, [connectSession]);

  useEffect(() => {
    if (didBootstrapRef.current) return;
    didBootstrapRef.current = true;
    isShuttingDownRef.current = false;
    interviewEndingRef.current = false;
    connectSession();

    return () => {
      isShuttingDownRef.current = true;
      teardownSession();
      stopCamera();
    };
  }, [connectSession, stopCamera, teardownSession]);

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (outputGainRef.current) {
      outputGainRef.current.gain.value = nextMuted ? 0 : 1;
    }
  };

  const toggleCamera = () => {
    if (isCameraOn) {
      stopCamera();
      return;
    }
    startCamera();
  };

  const restartInterview = () => {
    isShuttingDownRef.current = true;
    interviewEndingRef.current = true;
    finishInterviewSession(sessionIdRef.current, {
      duration_seconds: sessionTime,
      completed_questions: turnsRef.current.filter((turn) => turn.answer)
        .length,
    }).catch(() => {});
    teardownSession();
    onRestart?.();
  };

  const beginInterview = () => {
    setShowStartPrompt(false);
    setMicStatusMessage("Listening — speak when ready.");
    if (!isRecordingRef.current) {
      startRecordingRef.current?.().catch(() => {});
    }
  };

  const endInterview = async () => {
    if (isFinishingReview) return;
    setIsFinishingReview(true);
    isShuttingDownRef.current = true;
    interviewEndingRef.current = true;
    const completedTurnsCount = turnsRef.current.filter(
      (turn) => turn.answer,
    ).length;
    let finishResult = null;
    try {
      finishResult = await finishInterviewSession(sessionIdRef.current, {
        duration_seconds: sessionTime,
        completed_questions: completedTurnsCount,
      });
    } catch (_) {
      setIsFinishingReview(false);
    }
    teardownSession();
    if (onEndInterview) {
      onEndInterview({
        ...(finishResult || {}),
        session_id: finishResult?.session_id || sessionIdRef.current,
        duration_seconds: finishResult?.duration_seconds || sessionTime,
        completed_questions:
          finishResult?.completed_questions || completedTurnsCount,
        average_score:
          finishResult?.average_score ?? 0,
        interview_topic: interviewTopicRef.current?.title || topicLabel,
        topic: interviewTopicRef.current,
        turns: finishResult?.turns || turnsRef.current,
      });
      return;
    }
    onRestart?.();
  };

  const completedTurns = turns.filter((turn) => turn.answer).length;
  const technicalTurns = turns.filter(
    (turn) => turn.sequence > INTRO_CONTEXT_QUESTION_COUNT,
  );
  const completedTechnicalTurns = technicalTurns.filter(
    (turn) => turn.answer,
  ).length;
  const totalTurns = Math.max(turns.length, 1);
  const overallProgressPercent = Math.min(
    100,
    Math.round((completedTurns / totalTurns) * 100),
  );
  const technicalProgressPercent = Math.min(
    100,
    Math.round((completedTechnicalTurns / REQUIRED_TECHNICAL_QUESTIONS) * 100),
  );
  const topicLabel =
    interviewTopicRef.current?.title ||
    (resumeText ? "Resume-based interview" : "General mock interview");
  const displayQuestionText = formatQuestionForDisplay(currentQuestionText);
  const isInterviewerPreparing =
    !errorMessage &&
    !turns.length &&
    !displayQuestionText &&
    (connectionStatus === "connecting" ||
      connectionStatus === "reconnecting" ||
      isConnected ||
      /connecting|preparing/i.test(micStatusMessage || ""));
  const answerStatusLabel =
    answerCaptureStatus === "listening"
      ? "Listening to your answer…"
      : answerCaptureStatus === "saved"
        ? "Answer saved — full transcript in review after you exit."
        : answerCaptureStatus === "unclear"
          ? "Could not capture clearly. Try again or say “next question”."
          : "Speak when the interviewer finishes the question.";

  return (
    <div className="mx-auto w-full max-w-[1480px] space-y-4 px-4 py-5 md:px-6">
      <div className="rounded-[22px] border border-[var(--border)] bg-[var(--panel)] p-4 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={restartInterview}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--lime-border)] bg-[rgba(182,255,46,0.1)] text-[var(--lime)] transition hover:bg-[rgba(182,255,46,0.15)]"
              aria-label="Back"
            >
              <HiOutlineArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
                Mock Interview <span className="text-[var(--muted)]">›</span> Live
                Session
              </p>
              <h1 className="mt-1 truncate text-[21px] font-black leading-tight text-[var(--text-main)] md:text-[24px]">
                {topicLabel} Mock Interview
              </h1>
              <p className="mt-1 flex items-center gap-2 text-[12px] font-semibold text-[var(--muted)]">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                Live conversation with AI interviewer
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--lime-border)] bg-[rgba(182,255,46,0.1)] px-3 font-mono text-[13px] font-bold text-[var(--text-main)]">
              <HiOutlineClock className="h-4 w-4 text-[var(--lime)]" />
              {formatTime(sessionTime)}
            </span>
            <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-green-100 bg-green-50 px-3 text-[12px] font-black uppercase tracking-wide text-green-700">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              {connectionStatus === "connected" ? "Live" : connectionStatus}
            </span>
            <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3 text-[12px] font-bold text-[var(--silver)]">
              <span className="h-4 w-4 rounded-sm bg-gradient-to-t from-green-500 via-green-400 to-green-300" />
              Good Connection
            </span>
            <button
              onClick={() => {
                if (
                  window.confirm(
                    "Restart the interview? Current progress will be saved.",
                  )
                ) {
                  restartInterview();
                }
              }}
              className="h-10 rounded-xl border border-[var(--lime-border)] bg-[var(--panel)] px-4 text-[12px] font-bold text-[var(--lime)] transition hover:bg-[rgba(182,255,46,0.1)]"
            >
              Restart
            </button>
            <button
              onClick={endInterview}
              disabled={isFinishingReview}
              className="h-10 rounded-xl border border-red-100 bg-red-50 px-4 text-[12px] font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isFinishingReview ? "Generating Review..." : "Exit"}
            </button>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div
          className={`rounded-2xl border p-4 text-[13px] ${
            connectionStatus === "reconnecting"
              ? "border-yellow-300 bg-yellow-50"
              : "border-red-200 bg-red-50"
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <p
              className={
                connectionStatus === "reconnecting"
                  ? "font-semibold text-yellow-700"
                  : "font-semibold text-red-700"
              }
            >
              {errorMessage}
            </p>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-lg font-bold hover:opacity-70"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {isConnected && showStartPrompt && (
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-[var(--lime-border)] bg-[rgba(182,255,46,0.1)] p-4 sm:flex-row">
          <p className="text-center text-[13px] font-semibold text-[var(--text-main)] sm:text-left">
            Start the interview when you are ready.
          </p>
          <button
            type="button"
            onClick={beginInterview}
            className="h-10 shrink-0 rounded-xl bg-[var(--lime)] px-5 text-[13px] font-bold text-white transition hover:brightness-95"
          >
            Begin now
          </button>
        </div>
      )}

      {isFinishingReview && (
        <div className="rounded-2xl border border-[var(--lime-border)] bg-[rgba(182,255,46,0.1)] px-5 py-4 text-[13px] font-black text-[var(--lime)] shadow-sm">
          Generating your strict interview report... Please wait while we
          validate every saved answer.
        </div>
      )}

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_390px] 2xl:grid-cols-[minmax(0,1fr)_410px]">
        <div className="min-w-0 space-y-4">
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="relative h-[clamp(300px,32vw,420px)] min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] shadow-sm">
              <InterviewerVisual
                isSpeaking={isAISpeaking}
                isListening={isConnected && isRecording}
                isConnecting={isInterviewerPreparing}
                label="Vyuham Coach"
              />
              {isInterviewerPreparing && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 px-5 backdrop-blur-sm">
                  <div className="w-full max-w-[300px] rounded-2xl border border-[var(--lime-border)]/30 bg-[var(--panel)] p-5 text-center shadow-xl">
                    <p className="text-base font-bold text-white">Starting session</p>
                    <p className="mx-auto mt-2 max-w-[240px] text-xs font-medium leading-5 text-[var(--muted)]">
                      Connecting your AI interviewer. The first question will
                      begin shortly.
                    </p>
                    <div className="mt-4 flex justify-center gap-1.5">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--lime)]" />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--acid)] [animation-delay:150ms]" />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--lime)]/60 [animation-delay:300ms]" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative h-[clamp(300px,32vw,420px)] min-w-0 overflow-hidden rounded-[24px] border border-[var(--border)] bg-[rgba(0,0,0,0.2)] shadow-sm">
              <video
                ref={localVideoRef}
                className={`absolute inset-0 h-full w-full scale-x-[-1] object-cover ${
                  isCameraOn ? "block" : "hidden"
                }`}
                muted
                playsInline
                autoPlay
              />
              {!isCameraOn && (
                <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-[rgba(182,255,46,0.1)] text-[var(--muted)]">
                  <HiOutlineVideoCamera className="h-12 w-12" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />
              <div className="absolute left-4 top-4 z-10 flex items-center gap-3 rounded-2xl bg-[var(--panel)]/90 px-3 py-2.5 shadow-lg backdrop-blur">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--graphite)] text-[12px] font-black text-white">
                  You
                </div>
                <div>
                  <p className="text-[13px] font-black text-[var(--text-main)]">
                    Candidate
                  </p>
                  <p className="text-[11px] font-semibold text-[var(--muted)]">
                    Student video
                  </p>
                </div>
              </div>
              {isRecording && (
                <div className="absolute bottom-4 right-4 z-10 rounded-full bg-[var(--panel)]/90 px-4 py-2 text-[12px] font-bold text-[var(--text-main)] shadow backdrop-blur">
                  <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-green-500" />
                  Listening
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-center">
            <div className="flex items-center gap-3 rounded-[22px] border border-[var(--border)] bg-[var(--panel)] px-5 py-3 shadow-sm">
              <button
                onClick={toggleMute}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                  isMuted
                    ? "bg-red-500 text-white"
                    : "bg-[var(--panel)] text-[var(--text-main)] shadow"
                }`}
                aria-label={isMuted ? "Unmute audio" : "Mute audio"}
              >
                {isMuted ? (
                  <HiOutlineNoSymbol className="h-5 w-5" />
                ) : (
                  <HiOutlineMicrophone className="h-5 w-5" />
                )}
              </button>
              <button
                onClick={toggleCamera}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                  isCameraOn
                    ? "bg-[var(--lime)] text-white"
                    : "bg-[var(--panel)] text-[var(--text-main)] shadow"
                }`}
                aria-label={isCameraOn ? "Turn camera off" : "Turn camera on"}
              >
                <HiOutlineVideoCamera className="h-5 w-5" />
              </button>
              <button className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--panel)] text-[var(--text-main)] shadow">
                <HiOutlineDocumentText className="h-5 w-5" />
              </button>
              <button
                onClick={endInterview}
                disabled={isFinishingReview}
                className="flex h-11 items-center justify-center rounded-full bg-red-500 px-5 text-[13px] font-black text-white shadow-lg transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isFinishingReview ? "Reviewing..." : "End"}
              </button>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(260px,1fr)_auto_auto]">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex min-w-0 flex-1 items-center gap-2 text-[12px] font-bold text-[var(--silver)]">
                  <HiOutlineMicrophone className="h-4 w-4 text-[var(--lime)]" />
                  <span className="shrink-0">Microphone</span>
                  <select
                    value={selectedAudioDeviceId}
                    onChange={handleAudioDeviceChange}
                    className="min-w-[190px] flex-1 rounded-lg border border-[var(--border)] bg-[rgba(0,0,0,0.25)] px-2 py-1.5 text-[12px] font-semibold text-[var(--text-main)] outline-none transition focus:border-[var(--lime-border)] focus:bg-[var(--panel)]"
                  >
                    <option value="default">System Default</option>
                    {audioDevices
                      .filter((device) => device.deviceId !== "default")
                      .map((device) => (
                        <option key={device.deviceId} value={device.deviceId}>
                          {device.label}
                        </option>
                      ))}
                  </select>
                </label>
                <span className="rounded-full bg-[rgba(182,255,46,0.1)] px-2.5 py-1 text-[11px] font-black text-[var(--lime)]">
                  {isRecording ? "Listening" : "Preparing"}
                </span>
              </div>
              <p className="mt-2 truncate text-[11px] font-semibold text-[var(--muted)]">
                {micStatusMessage || `Using ${activeAudioDeviceLabel}`}
              </p>
            </div>
          </div>

          {presenceNotice && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] font-bold leading-5 text-amber-800 shadow-sm">
              {presenceNotice} If you are speaking and this message stays,
              check the selected microphone or reconnect your headset.
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-[var(--lime-border)] bg-[var(--panel)] p-5 shadow-sm">
              <p className="mb-3 flex items-center gap-2 text-[13px] font-black text-[var(--text-main)]">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[rgba(182,255,46,0.1)] text-[var(--lime)]">
                  <HiOutlineChatBubbleLeftRight className="h-4 w-4" />
                </span>
                Current Question
              </p>
              <p className="min-h-[62px] text-[13px] font-semibold leading-6 text-[var(--text-main)]">
                {displayQuestionText || "Waiting for interviewer question..."}
              </p>
              <p className="mt-4 flex items-center gap-2 text-[12px] font-medium text-[var(--muted)]">
                <HiOutlineClock className="h-4 w-4 text-[var(--lime)]" />
                Suggested time: 2 - 3 min
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-sm">
              <p className="mb-3 flex items-center gap-2 text-[13px] font-black text-[var(--text-main)]">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <HiOutlineMicrophone className="h-4 w-4" />
                </span>
                Answer capture
              </p>
              <p className="min-h-[62px] text-[13px] font-medium leading-6 text-[var(--muted)]">
                {answerStatusLabel}
              </p>
              <p className="mt-2 text-[11px] text-[var(--muted)]">
                Full Q&amp;A transcript and scores appear only after you end the
                interview.
              </p>
            </div>
          </div>

          {cameraError && (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-3 text-[12px] font-semibold text-red-600">
              {cameraError}
            </div>
          )}
        </div>

        <aside className="min-w-0 overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--panel)] shadow-sm xl:sticky xl:top-4">
          <div className="flex max-h-[calc(100vh-150px)] min-h-[560px] flex-col p-4">
            <p className="text-[13px] font-black text-[var(--text-main)]">
              Session progress
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[var(--muted)]">
              Questions only — transcript and review after exit.
            </p>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
                {turns.length === 0 ? (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-[var(--lime-border)] bg-[rgba(182,255,46,0.06)] p-4">
                      <p className="flex items-center gap-2 text-[12px] font-black text-[var(--lime)]">
                        <HiOutlineChatBubbleLeftRight className="h-4 w-4" />
                        Current Question
                      </p>
                      <p className="mt-3 text-[13px] font-bold leading-6 text-[var(--text-main)]">
                        {isInterviewerPreparing
                          ? "Your interviewer is connecting..."
                          : displayQuestionText ||
                            "The first interviewer question will appear here."}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-dashed border-[var(--lime-border)] bg-[rgba(182,255,46,0.1)]/40 p-5 text-center">
                      {isInterviewerPreparing ? (
                        <HiOutlineSparkles className="mx-auto h-8 w-8 text-[var(--lime)]" />
                      ) : (
                        <HiOutlineDocumentText className="mx-auto h-8 w-8 text-[var(--lime)]" />
                      )}
                      <p className="mt-3 text-[13px] font-black text-[var(--text-main)]">
                        {isInterviewerPreparing
                          ? "Interview starting"
                          : "Transcript capture is ready"}
                      </p>
                      <p className="mx-auto mt-1 max-w-[260px] text-[12px] font-semibold leading-5 text-[var(--muted)]">
                        {isInterviewerPreparing
                          ? "Your interviewer is preparing the first question now."
                          : "Scores and feedback will be generated after the interview ends."}
                      </p>
                    </div>
                  </div>
                ) : (
                  turns.map((turn) => (
                    <div
                      key={turn.id || turn.sequence}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--lime)] text-[14px] font-black text-white">
                          {String(turn.sequence).padStart(2, "0")}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[13px] font-black leading-6 text-[var(--text-main)]">
                              {turn.question}
                            </p>
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                                turn.answer
                                  ? "bg-[rgba(182,255,46,0.1)] text-[var(--lime)]"
                                  : "bg-[rgba(0,0,0,0.2)] text-[var(--muted)]"
                              }`}
                            >
                              {turn.answer ? (
                                <HiOutlineDocumentText className="h-4 w-4" />
                              ) : (
                                <span className="h-2 w-2 rounded-full bg-current" />
                              )}
                            </span>
                          </div>
                          <p
                            className={`mt-3 rounded-xl p-3 text-[12px] font-semibold ${
                              turn.answer
                                ? "bg-[rgba(182,255,46,0.06)] text-[var(--lime)]"
                                : "bg-[rgba(0,0,0,0.25)] text-[var(--muted)]"
                            }`}
                          >
                            {turn.answer ? "Answer recorded" : "Waiting for answer"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
            </div>

            <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[rgba(182,255,46,0.06)] p-4">
              <div className="flex items-center justify-between text-[12px] font-black text-[var(--text-main)]">
                <span>Technical Questions</span>
                <span>
                  {completedTechnicalTurns} / {REQUIRED_TECHNICAL_QUESTIONS}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[rgba(182,255,46,0.15)]">
                <div
                  className="h-full rounded-full bg-[var(--lime)] transition-all"
                  style={{ width: `${technicalProgressPercent}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-[var(--muted)]">
                <span>{completedTurns} total answers captured</span>
                <span>{overallProgressPercent}% overall progress</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="rounded-2xl border border-[var(--lime-border)] bg-[rgba(182,255,46,0.06)] px-5 py-4 text-[13px] font-semibold text-[var(--silver)]">
        <span className="mr-2 font-black text-[var(--lime)]">Interview Tip:</span>
        Structure your answers using real-world examples and stay concise. It
        helps the AI understand your thought process better.
      </div>
    </div>
  );
}
