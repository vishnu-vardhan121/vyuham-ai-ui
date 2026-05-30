/**
 * HirecruitAI-style Gemini Live WebSocket session.
 * Uses BidiGenerateContentConstrained + minimal setup (config locked in token).
 */

function parseMessageData(raw) {
  if (raw instanceof Blob) {
    return raw.text();
  }
  return Promise.resolve(raw);
}

export async function connectLiveSession({
  token,
  wsEndpoint,
  model,
  sessionHandle = null,
  onOpen,
  onMessage,
  onError,
  onClose,
}) {
  if (!token) {
    throw new Error("live_token_required");
  }
  if (!wsEndpoint) {
    throw new Error("ws_endpoint_required");
  }
  if (!model) {
    throw new Error("live_model_required");
  }

  const wsUrl = `${wsEndpoint}?access_token=${encodeURIComponent(token)}`;
  const ws = new WebSocket(wsUrl);

  const session = {
    sendRealtimeInput(payload = {}) {
      if (ws.readyState !== WebSocket.OPEN) return;
      const realtimeInput = {};
      if (payload.audio) {
        realtimeInput.audio = payload.audio;
      }
      if (payload.audioStreamEnd) {
        realtimeInput.audioStreamEnd = true;
      }
      ws.send(JSON.stringify({ realtimeInput }));
    },
    sendClientContent(payload = {}) {
      if (ws.readyState !== WebSocket.OPEN) return;
      ws.send(JSON.stringify({ clientContent: payload }));
    },
    close() {
      try {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        ws.close();
      } catch (_) {
        /* ignore */
      }
    },
  };

  return new Promise((resolve, reject) => {
    let settled = false;

    ws.onopen = () => {
      const setupConfig = {
        model: model.startsWith("models/") ? model : `models/${model}`,
      };
      if (sessionHandle) {
        setupConfig.sessionResumption = { handle: sessionHandle };
      }
      try {
        ws.send(JSON.stringify({ setup: setupConfig }));
      } catch (error) {
        if (!settled) {
          settled = true;
          reject(error);
        }
        return;
      }
      onOpen?.();
      if (!settled) {
        settled = true;
        resolve(session);
      }
    };

    ws.onmessage = async (event) => {
      try {
        const text = await parseMessageData(event.data);
        onMessage?.(JSON.parse(text));
      } catch (_) {
        /* ignore malformed frames */
      }
    };

    ws.onerror = (error) => {
      onError?.(error);
      if (!settled) {
        settled = true;
        reject(error);
      }
    };

    ws.onclose = (closeEvent) => {
      onClose?.(closeEvent);
      // After connect resolves, close is a normal lifecycle event (Hirecruit parity).
      if (!settled) {
        settled = true;
        reject(new Error(`live_ws_closed_${closeEvent?.code || "unknown"}`));
      }
    };
  });
}
