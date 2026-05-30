"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  HiOutlineArrowLeft,
  HiOutlineArrowUpTray,
  HiOutlineChevronRight,
  HiOutlineClock,
  HiOutlineDocumentText,
  HiOutlineMicrophone,
  HiOutlinePlay,
  HiOutlineXMark,
} from "react-icons/hi2";
import Navbar from "@/components/layout/Navbar";
import { getAccessToken } from "@/lib/auth/token";
import {
  getInterviewSessionDetail,
  getInterviewSessions,
} from "@/lib/interview/interviewApi";
import { TOPICS, getTopicById } from "@/components/interview/mockInterviewData";
import LiveInterviewStage from "@/components/interview/LiveInterviewStage";
import SessionReview from "@/components/interview/SessionReview";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return "—";
  }
}

function formatDuration(seconds = 0) {
  const total = Number(seconds) || 0;
  if (!total) return "0 min";
  return `${Math.max(1, Math.round(total / 60))} min`;
}

function TopicVisual() {
  return (
    <div className="relative hidden h-full min-h-[220px] overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--green-deep)] via-[var(--graphite-soft)] to-[var(--black)] md:block">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex h-28 w-28 items-center justify-center rounded-full border border-[var(--lime-border)] bg-[rgba(182,255,46,0.08)] backdrop-blur">
          <HiOutlineMicrophone className="h-14 w-14 text-[var(--lime)]" />
        </div>
      </div>
      <div className="absolute bottom-6 left-6 right-6">
        <p className="text-sm font-bold text-[var(--text-main)]">Voice-first practice</p>
        <p className="mt-1 text-xs text-[var(--muted)]">No video avatars — just you and AI</p>
      </div>
    </div>
  );
}

export default function InterviewHub() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState("pick");
  const [selectedTopicId, setSelectedTopicId] = useState("react");
  const [resumeText, setResumeText] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [resumeStatus, setResumeStatus] = useState("idle");
  const [resumeError, setResumeError] = useState("");
  const [completedSession, setCompletedSession] = useState(null);
  const [reviewDetail, setReviewDetail] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const extractTextFromPDF = useCallback(async (file) => {
    const pdfjsMod = await import("pdfjs-dist");
    const pdfjs = pdfjsMod.default ?? pdfjsMod;
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";
    for (let page = 1; page <= pdf.numPages; page += 1) {
      const currentPage = await pdf.getPage(page);
      const content = await currentPage.getTextContent();
      fullText += `${content.items.map((item) => item.str).join(" ")}\n`;
    }
    return String(fullText || "").replace(/\s+/g, " ").trim();
  }, []);

  const handleResumeFile = useCallback(
    async (event) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;

      setResumeError("");
      setResumeStatus("processing");
      setResumeFileName(file.name);
      setResumeText("");

      try {
        let extracted = "";
        if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
          extracted = await extractTextFromPDF(file);
        } else if (file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt")) {
          extracted = String(await file.text()).replace(/\s+/g, " ").trim();
        } else {
          throw new Error("unsupported_type");
        }

        if (!extracted) {
          throw new Error("empty_resume");
        }

        setResumeText(extracted.slice(0, 5000));
        setResumeStatus("ready");
      } catch (error) {
        setResumeStatus("failed");
        setResumeText("");
        setResumeError(
          error?.message === "unsupported_type"
            ? "Upload a PDF or TXT resume file."
            : "Could not read this resume. Try another file.",
        );
      }
    },
    [extractTextFromPDF],
  );

  const clearResume = useCallback(() => {
    setResumeText("");
    setResumeFileName("");
    setResumeStatus("idle");
    setResumeError("");
  }, []);

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      setHistoryData(await getInterviewSessions({ limit: 10, offset: 0 }));
    } catch {
      setHistoryData(null);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && !getAccessToken()) router.replace("/login");
  }, [ready, router]);

  useEffect(() => {
    if (ready && getAccessToken()) refreshHistory();
  }, [ready, refreshHistory]);

  useEffect(() => {
    const id = completedSession?.session_id;
    if (!id) return;
    getInterviewSessionDetail(id)
      .then(setReviewDetail)
      .catch(() => setReviewDetail(completedSession));
  }, [completedSession?.session_id]);

  const viewSavedReview = async (session) => {
    setCompletedSession(session);
    setReviewDetail(null);
    setStage("complete");
    if (session?.session_id) {
      try {
        setReviewDetail(await getInterviewSessionDetail(session.session_id));
      } catch {
        setReviewDetail(session);
      }
    }
  };

  if (!ready || !getAccessToken()) {
    return (
      <div className="vy-page-shell flex min-h-screen items-center justify-center">
        <p className="text-sm font-medium text-[var(--muted)]">Loading…</p>
      </div>
    );
  }

  if (stage === "live") {
    return (
      <LiveInterviewStage
        resumeText={resumeText}
        interviewTopic={getTopicById(selectedTopicId)}
        interviewMode={resumeText ? "full" : "topic"}
        onRestart={() => setStage("pick")}
        onEndInterview={(summary) => {
          setCompletedSession(summary);
          setReviewDetail(null);
          setStage("complete");
          refreshHistory();
        }}
      />
    );
  }

  if (stage === "complete") {
    return (
      <div className="vy-page-shell min-h-screen">
        <SessionReview
          session={reviewDetail}
          fallback={completedSession}
          onBack={() => {
            setStage("pick");
            setCompletedSession(null);
            setReviewDetail(null);
          }}
          onPracticeAgain={() => {
            setCompletedSession(null);
            setReviewDetail(null);
            setStage("pick");
          }}
        />
      </div>
    );
  }

  const selected = getTopicById(selectedTopicId);
  const sessions = historyData?.sessions || [];

  return (
    <div className="vy-page-shell min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-5xl px-5 py-8 md:px-8">
        <header className="mb-8 flex flex-wrap items-center gap-4">
          <Link
            href="/dashboard"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--panel)] text-[var(--silver)] shadow-sm transition hover:text-[var(--lime)]"
            aria-label="Back"
          >
            <HiOutlineArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--lime)]">
              Vyuham practice
            </p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-[var(--text-main)]">
              Interview lab
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Pick a stack, speak your answers, get an AI review.
            </p>
          </div>
        </header>

        <section className="vy-card mb-8 overflow-hidden">
          <div className="grid md:grid-cols-[1fr_280px]">
            <div className="p-8">
              <h2 className="text-xl font-bold text-[var(--text-main)]">{selected.title}</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">{selected.subtitle}</p>
              <div className="mt-5 rounded-xl border border-[var(--border)] bg-[rgba(255,255,255,0.02)] p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
                  Resume-based mode (optional)
                </p>
                {!resumeFileName ? (
                  <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--lime-border)] bg-[rgba(182,255,46,0.08)] px-3 py-2 text-xs font-semibold text-[var(--lime)] transition hover:bg-[rgba(182,255,46,0.14)]">
                    <HiOutlineArrowUpTray className="h-4 w-4" />
                    Upload Resume (PDF/TXT)
                    <input
                      type="file"
                      accept=".pdf,.txt,application/pdf,text/plain"
                      className="hidden"
                      onChange={handleResumeFile}
                    />
                  </label>
                ) : (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[rgba(0,0,0,0.2)] px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-main)]">
                        {resumeFileName}
                      </p>
                      <p className="text-[11px] text-[var(--muted)]">
                        {resumeStatus === "processing"
                          ? "Reading resume..."
                          : resumeStatus === "ready"
                            ? "Resume extracted. Questions will include resume context."
                            : "Resume parse failed. You can remove and re-upload."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearResume}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--muted)] transition hover:text-[var(--text-main)]"
                      aria-label="Remove resume"
                    >
                      <HiOutlineXMark className="h-4 w-4" />
                    </button>
                  </div>
                )}
                {!!resumeError && (
                  <p className="mt-2 text-[11px] text-rose-400">{resumeError}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setStage("live")}
                disabled={resumeStatus === "processing"}
                className="vy-btn-primary mt-6 inline-flex h-12 items-center gap-2 px-6 text-sm"
              >
                <HiOutlinePlay className="h-5 w-5" />
                {resumeText ? "Start resume-based session" : "Start voice session"}
              </button>
              {resumeText ? (
                <p className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--muted)]">
                  <HiOutlineDocumentText className="h-3.5 w-3.5" />
                  Resume mode enabled for this interview.
                </p>
              ) : null}
            </div>
            <TopicVisual />
          </div>
        </section>

        <section className="mb-8">
          <h3 className="mb-3 text-sm font-bold text-[var(--muted)]">Topics</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOPICS.map((topic) => {
              const active = topic.id === selectedTopicId;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setSelectedTopicId(topic.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? "border-[var(--lime-border)] bg-[rgba(182,255,46,0.1)] ring-2 ring-[rgba(182,255,46,0.2)]"
                      : "border-[var(--border)] bg-[var(--panel)] hover:border-[var(--lime-border)]"
                  }`}
                >
                  <p className="font-bold text-[var(--text-main)]">{topic.title}</p>
                  <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                    {topic.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="vy-card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HiOutlineClock className="h-5 w-5 text-[var(--lime)]" />
              <h2 className="text-lg font-bold text-[var(--text-main)]">Past sessions</h2>
            </div>
            <button
              type="button"
              onClick={refreshHistory}
              disabled={historyLoading}
              className="vy-link text-xs disabled:opacity-50"
            >
              {historyLoading ? "Refreshing…" : "Refresh"}
            </button>
          </div>

          {sessions.length ? (
            <ul className="space-y-2">
              {sessions.map((session) => (
                <li
                  key={session.session_id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[rgba(0,0,0,0.25)] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[var(--text-main)]">
                      {session.interview_topic}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {formatDate(session.created_at)} · {formatDuration(session.duration_seconds)}
                      {session.status === "completed"
                        ? ` · ${session.average_score || 0}% score`
                        : " · In progress"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => viewSavedReview(session)}
                    className="vy-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                  >
                    Review
                    <HiOutlineChevronRight className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-[var(--lime-border)] bg-[rgba(182,255,46,0.06)] px-4 py-8 text-center text-sm text-[var(--muted)]">
              Complete a session and tap End to save your transcript and review here.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
