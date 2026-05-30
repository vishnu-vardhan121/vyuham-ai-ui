import axios from "@/lib/axios";

export async function getInterviewToken(
  resumeText = "",
  voiceName = "",
  {
    interviewTopic = null,
    interviewMode = "",
    sessionId = "",
    reconnect = false,
  } = {},
) {
  const response = await axios.post("/api/v1/interview/token", {
    resume_text: resumeText,
    voice_name: voiceName,
    interview_topic: interviewTopic?.title || "",
    interview_topic_description:
      interviewTopic?.subtitle || interviewTopic?.description || "",
    interview_mode: interviewMode || "topic",
    session_id: sessionId || null,
    reconnect: Boolean(reconnect),
  });
  return response.data;
}

export async function getLiveConfig() {
  const response = await axios.get("/api/v1/interview/config");
  return response.data;
}

export async function getInterviewSessions({ limit = 8, offset = 0 } = {}) {
  const response = await axios.get("/api/v1/interview/sessions", {
    params: { limit, offset },
  });
  return response.data;
}

export async function getInterviewSessionDetail(sessionId) {
  if (!sessionId) throw new Error("interview_session_required");
  const response = await axios.get(`/api/v1/interview/sessions/${sessionId}`);
  return response.data;
}

export async function saveInterviewTurn(sessionId, payload) {
  if (!sessionId) throw new Error("interview_session_required");
  const response = await axios.post(
    `/api/v1/interview/sessions/${sessionId}/turns`,
    payload,
  );
  return response.data;
}

export async function finishInterviewSession(sessionId, payload = {}) {
  if (!sessionId) return null;
  const response = await axios.post(
    `/api/v1/interview/sessions/${sessionId}/finish`,
    payload,
  );
  return response.data;
}
