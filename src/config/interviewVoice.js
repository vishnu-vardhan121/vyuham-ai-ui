/** Gemini Live voice — no avatar images or videos. */
export const DEFAULT_INTERVIEW_VOICE = "Aoede";

export const INTERVIEW_VOICES = [
  { id: "aoede", label: "Calm", voiceName: "Aoede" },
  { id: "fenrir", label: "Deep", voiceName: "Fenrir" },
  { id: "puck", label: "Bright", voiceName: "Puck" },
];

export function getDefaultInterviewVoice() {
  return DEFAULT_INTERVIEW_VOICE;
}
