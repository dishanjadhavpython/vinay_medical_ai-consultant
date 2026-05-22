import Link from "next/link";
import Head from "next/head";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import {
  ArrowRight,
  ClipboardCheck,
  FileText,
  Mail,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

export default function Home() {
  return (
    <>
      <Head>
        <title>Vinay AI Consultation Service</title>
        <meta
          name="description"
          content="AI-powered medical consultation summaries for healthcare professionals."
        />
      </Head>
      <main className="landing-root">
        <div className="page-shell">
        <header className="app-header">
          <div className="brand-block">
            <div className="brand-mark">
              <Stethoscope aria-hidden="true" size={20} />
              <span>Vinay AI Consultation Service</span>
            </div>
            <p>Clinical summaries for focused consultation work.</p>
          </div>

          <div className="auth-actions">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button className="btn btn-primary" type="button">
                  <ShieldCheck aria-hidden="true" size={17} />
                  Sign in
                </button>
              </SignInButton>
            </Show>

            <Show when="signed-in">
              <Link className="btn btn-primary" href="/product">
                Open app
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <UserButton showName />
            </Show>
          </div>
        </header>

        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">AI consultation workspace</div>
            <h1>Professional visit summaries from clinical notes.</h1>
            <p>
              Convert raw consultation notes into structured records, follow-up
              actions, and patient-ready communication in one authenticated
              workspace.
            </p>
            <div className="hero-cta">
              <Show when="signed-out">
                <SignInButton mode="modal">
                  <button className="btn btn-primary btn-large" type="button">
                    Start securely
                    <ArrowRight aria-hidden="true" size={18} />
                  </button>
                </SignInButton>
              </Show>

              <Show when="signed-in">
                <Link className="btn btn-primary btn-large" href="/product">
                  Generate a summary
                  <ArrowRight aria-hidden="true" size={18} />
                </Link>
              </Show>
            </div>
          </div>

          <div className="hero-preview" aria-hidden="true">
            <div className="preview-toolbar">
              <span />
              <span />
              <span />
            </div>
            <div className="preview-line preview-line-wide" />
            <div className="preview-line" />
            <div className="preview-section">
              <div className="preview-pill" />
              <div className="preview-line" />
              <div className="preview-line preview-line-short" />
            </div>
          </div>
        </section>

        <section className="feature-grid" aria-label="Core workflows">
          <article className="feature-card">
            <span className="feature-icon">
              <FileText aria-hidden="true" size={19} />
            </span>
            <h2>Record summary</h2>
            <p>Concise medical record output with the important clinical context.</p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">
              <ClipboardCheck aria-hidden="true" size={19} />
            </span>
            <h2>Doctor next steps</h2>
            <p>Clear follow-up items for treatment, review, and documentation.</p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">
              <Mail aria-hidden="true" size={19} />
            </span>
            <h2>Patient email</h2>
            <p>Plain-language communication ready for review before sending.</p>
          </article>
        </section>
        </div>
      </main>
    </>
  );
}
