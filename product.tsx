import { FormEvent, useRef, useState } from "react";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import { fetchEventSource } from "@microsoft/fetch-event-source";
import {
  AlertCircle,
  ArrowLeft,
  FileText,
  Loader2,
  ShieldCheck,
  Sparkles,
  Square,
  Stethoscope,
} from "lucide-react";
import Link from "next/link";
import Head from "next/head";
import DatePicker from "react-datepicker";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

type GenerationStatus = "idle" | "validating" | "streaming";

function ConsultationForm() {
  const streamControllerRef = useRef<AbortController | null>(null);
  const apiEndpoint = "/api/consultation-summary";

  const [patientName, setPatientName] = useState("");
  const [visitDate, setVisitDate] = useState<Date | null>(new Date());
  const [notes, setNotes] = useState("");
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState<GenerationStatus>("idle");
  const [error, setError] = useState("");

  const loading = status !== "idle";

  function stopGeneration() {
    streamControllerRef.current?.abort();
    streamControllerRef.current = null;
    setStatus("idle");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = patientName.trim();
    const trimmedNotes = notes.trim();

    if (trimmedName.length < 2) {
      setError("Enter a valid patient name.");
      return;
    }

    if (!visitDate) {
      setError("Select a visit date.");
      return;
    }

    if (trimmedNotes.length < 20) {
      setError("Add at least 20 characters of consultation notes.");
      return;
    }

    setOutput("");
    setError("");
    setStatus("validating");

    try {
      streamControllerRef.current?.abort();

      const controller = new AbortController();
      streamControllerRef.current = controller;
      let buffer = "";
      setStatus("streaming");

      await fetchEventSource(apiEndpoint, {
        signal: controller.signal,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          patient_name: trimmedName,
          date_of_visit: visitDate.toISOString().slice(0, 10),
          notes: trimmedNotes,
        }),
        async onopen(response) {
          if (!response.ok) {
            let message = `Request failed (${response.status})`;
            try {
              const body = await response.json();
              if (typeof body?.detail === "string" && body.detail.trim()) {
                message = body.detail;
              }
            } catch {
              if (response.status === 404) {
                message = "API endpoint not found.";
              }
            }
            throw new Error(message);
          }
        },
        onmessage(event) {
          buffer += event.data === "  " ? "\n" : event.data;
          setOutput(buffer);
        },
        onerror(err) {
          if (err instanceof TypeError) {
            throw new Error("Could not reach the API service. Try again in a moment.");
          }
          throw err;
        },
      });
    } catch (err) {
      if (streamControllerRef.current?.signal.aborted) return;

      const message =
        err instanceof Error && err.message
          ? err.message
          : "Failed to generate the professional summary.";
      setError(message);
    } finally {
      streamControllerRef.current = null;
      setStatus("idle");
    }
  }

  return (
    <div className="workspace-root">
      <div className="page-shell">
        <header className="app-header">
          <div className="brand-block">
            <Link className="back-link" href="/">
              <ArrowLeft aria-hidden="true" size={16} />
              Home
            </Link>
            <div className="brand-mark">
              <Stethoscope aria-hidden="true" size={20} />
              <span>Vinay AI Consultation Service</span>
            </div>
            <p>Authenticated consultation summary workspace.</p>
          </div>

          <div className="auth-actions">
            <div className="session-badge">
              <ShieldCheck aria-hidden="true" size={16} />
              Protected
            </div>
            <UserButton showName />
          </div>
        </header>

        <div className="workspace-title">
          <FileText aria-hidden="true" size={18} />
          Consultation Notes
        </div>

        <div className="workspace-grid">
          <section className="panel">
            <div className="panel-heading">
              <h1>Visit Details</h1>
              <p>Patient information and raw consultation notes.</p>
            </div>

            <form className="consultation-form" onSubmit={handleSubmit}>
              <div className="field-group">
                <label htmlFor="patient">Patient name</label>
                <input
                  id="patient"
                  autoComplete="name"
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Example: Riya Sharma"
                />
              </div>

              <div className="field-group">
                <label htmlFor="date">Date of visit</label>
                <DatePicker
                  id="date"
                  selected={visitDate}
                  onChange={(date) => setVisitDate(date)}
                  dateFormat="yyyy-MM-dd"
                  placeholderText="Select date"
                  className="date-input"
                />
              </div>

              <div className="field-group">
                <label htmlFor="notes">Consultation notes</label>
                <textarea
                  id="notes"
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="History, symptoms, findings, assessment, medication changes, investigations, and follow-up plan..."
                />
                <p className="field-hint">{notes.trim().length} characters</p>
              </div>

              {error && (
                <div className="form-error" role="alert">
                  <AlertCircle aria-hidden="true" size={16} />
                  {error}
                </div>
              )}

              <div className="form-actions">
                <button className="btn btn-primary form-submit" disabled={loading} type="submit">
                  {loading ? (
                    <Loader2 aria-hidden="true" className="icon-spin" size={18} />
                  ) : (
                    <Sparkles aria-hidden="true" size={18} />
                  )}
                  {loading ? "Creating summary" : "Create professional summary"}
                </button>

                {loading && (
                  <button
                    className="btn btn-secondary form-cancel"
                    onClick={stopGeneration}
                    type="button"
                  >
                    <Square aria-hidden="true" size={15} />
                    Stop
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="panel output-panel" aria-live="polite">
            <div className="panel-heading">
              <h2>Professional Summary</h2>
              <p>Generated output from the secure server-side OpenAI request.</p>
            </div>

            {output ? (
              <div className="markdown-content">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
                  {output}
                </ReactMarkdown>
              </div>
            ) : (
              <div className="output-placeholder">
                <Sparkles aria-hidden="true" size={18} />
                Summary output will appear here.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function SignedOutState() {
  return (
    <main className="workspace-root">
      <div className="page-shell">
        <section className="center-panel">
          <div className="center-icon">
            <ShieldCheck aria-hidden="true" size={24} />
          </div>
          <h1>Sign in to continue</h1>
          <p>Consultation summaries are available inside the authenticated workspace.</p>
          <SignInButton mode="modal">
            <button className="btn btn-primary" type="button">
              Sign in
            </button>
          </SignInButton>
        </section>
      </div>
    </main>
  );
}

export default function Product() {
  return (
    <>
      <Head>
        <title>Consultation Workspace | Vinay AI Consultation Service</title>
      </Head>
      <Show when="signed-in" fallback={<SignedOutState />}>
        <ConsultationForm />
      </Show>
    </>
  );
}
