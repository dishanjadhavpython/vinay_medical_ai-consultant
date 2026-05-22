import { SignUp } from "@clerk/nextjs";
import Head from "next/head";
import { ShieldCheck, Stethoscope } from "lucide-react";
import Link from "next/link";

export default function SignUpPage() {
  return (
    <>
      <Head>
        <title>Sign up | Vinay AI Consultation Service</title>
      </Head>
      <main className="workspace-root auth-page">
        <div className="auth-shell">
        <section className="auth-copy">
          <Link className="brand-mark" href="/">
            <Stethoscope aria-hidden="true" size={20} />
            <span>Vinay AI Consultation Service</span>
          </Link>
          <div className="center-icon">
            <ShieldCheck aria-hidden="true" size={24} />
          </div>
          <h1>Secure clinical workspace</h1>
          <p>Create an account to generate professional consultation summaries.</p>
        </section>

        <div className="auth-card">
          <SignUp
            fallbackRedirectUrl="/product"
            forceRedirectUrl="/product"
            path="/sign-up"
            routing="path"
            signInUrl="/sign-in"
          />
        </div>
        </div>
      </main>
    </>
  );
}
