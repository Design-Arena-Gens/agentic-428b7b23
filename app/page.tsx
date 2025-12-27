"use client";

import { FormEvent, useMemo, useState } from "react";
import clsx from "clsx";
import {
  classifyEmail,
  ClassificationResult,
  EmailPayload
} from "../lib/classifier";

interface DraftEmail extends EmailPayload {
  id: string;
  preview: string;
}

const defaultCompanyDomain = "yourcompany.com";

const seedEmails: DraftEmail[] = [
  {
    id: "client-complaint",
    senderName: "Laura Chen",
    senderEmail: "laura.chen@atlasindustries.com",
    subject: "Escalation: delayed onboarding deliverables",
    body: `Hi team,

We are now two days past the onboarding milestone we agreed to and our internal stakeholders are frustrated. I need an immediate update on the project plan and contingency steps. This is becoming a serious issue for us — please respond ASAP.

Laura`,
    companyDomains: [defaultCompanyDomain],
    preview: "Delayed onboarding deliverables causing stakeholder frustration."
  },
  {
    id: "lead-proposal",
    senderName: "Jordan Patel",
    senderEmail: "jordan@northwindventures.io",
    subject: "Exploring partnership proposal",
    body: `Hello,

We met at the Expo and I'd like to submit a partnership proposal. Could you provide your preferred format and any budget ranges you typically work within? Happy to share a detailed pitch deck once I know what to include.

Jordan`,
    companyDomains: [defaultCompanyDomain],
    preview: "Partnership proposal request with missing budget context."
  },
  {
    id: "payment-followup",
    senderName: "Billing Dept",
    senderEmail: "billing@stellartransport.net",
    subject: "Outstanding invoice 98344",
    body: `Good afternoon,

Our records still show invoice 98344 for $18,750 as past due. Please confirm whether payment has been initiated. If there are any issues with the remittance advice, let us know and we can resend immediately.

Regards,
Stellar Transport Finance`,
    companyDomains: [defaultCompanyDomain],
    preview: "Past due invoice requiring confirmation of payment status."
  }
];

const blankEmail: DraftEmail = {
  id: "custom",
  senderName: "",
  senderEmail: "",
  subject: "",
  body: "",
  companyDomains: [defaultCompanyDomain],
  preview: ""
};

const buildPayload = (email: DraftEmail, companyDomainInput: string): EmailPayload => {
  const domains = companyDomainInput
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return {
    senderName: email.senderName,
    senderEmail: email.senderEmail,
    subject: email.subject,
    body: email.body,
    companyDomains: domains.length ? domains : [defaultCompanyDomain]
  };
};

const urgencyColor: Record<ClassificationResult["urgency"], string> = {
  High: "high",
  Medium: "medium",
  Low: "low"
};

export default function Page() {
  const [activeEmailId, setActiveEmailId] = useState<string>("client-complaint");
  const [draft, setDraft] = useState<DraftEmail>(seedEmails[0]);
  const [companyDomain, setCompanyDomain] = useState<string>(defaultCompanyDomain);
  const [result, setResult] = useState<ClassificationResult | null>(() =>
    classifyEmail(buildPayload(seedEmails[0], defaultCompanyDomain))
  );
  const [autoUpdate, setAutoUpdate] = useState<boolean>(true);

  const derivedList = useMemo<DraftEmail[]>(() => {
    return seedEmails.map((item) => ({
      ...item,
      companyDomains: [companyDomain || defaultCompanyDomain]
    }));
  }, [companyDomain]);

  const handleSelectPreset = (email: DraftEmail) => {
    setActiveEmailId(email.id);
    setDraft({
      ...email,
      companyDomains: [companyDomain || defaultCompanyDomain]
    });
    const payload = buildPayload(email, companyDomain);
    setResult(classifyEmail(payload));
  };

  const handleInputChange = (update: Partial<DraftEmail>) => {
    const updated = { ...draft, ...update };
    setActiveEmailId("custom");
    setDraft(updated);
    if (autoUpdate) {
      const payload = buildPayload(updated, companyDomain);
      setResult(classifyEmail(payload));
    }
  };

  const handleAnalyze = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const payload = buildPayload(draft, companyDomain);
    setResult(classifyEmail(payload));
  };

  const handleReset = () => {
    setActiveEmailId("custom");
    const resetEmail = { ...blankEmail, companyDomains: [companyDomain] };
    setDraft(resetEmail);
    setResult(null);
  };

  return (
    <main className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))" }}>
      <section className="card p-8">
        <header style={{ marginBottom: "2rem" }}>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>
            Executive Email Briefing Agent
          </h1>
          <p style={{ color: "#475569" }}>
            Paste any email to receive instant classification, urgency assessment, and the
            best next action.
          </p>
        </header>

        <div style={{ marginBottom: "2rem" }}>
          <label
            htmlFor="company-domain"
            style={{ display: "block", fontWeight: 600, marginBottom: "0.5rem" }}
          >
            Your company domains
          </label>
          <input
            id="company-domain"
            className="input"
            placeholder="e.g. yourcompany.com, sub.yourcompany.com"
            value={companyDomain}
            onChange={(event) => {
              const value = event.target.value;
              setCompanyDomain(value);
              if (autoUpdate) {
                const payload = buildPayload(
                  { ...draft, companyDomains: [value] },
                  value || defaultCompanyDomain
                );
                setResult(classifyEmail(payload));
              }
            }}
          />
          <p style={{ marginTop: "0.35rem", fontSize: "0.8rem", color: "#64748b" }}>
            Separate multiple domains with commas.
          </p>
        </div>

        <div style={{ marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: "1.1rem" }}>Sample inbox</h2>
            <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontSize: "0.85rem", color: "#475569" }}>
              <input
                type="checkbox"
                checked={autoUpdate}
                onChange={(event) => setAutoUpdate(event.target.checked)}
              />
              Auto-analyze
            </label>
          </div>
          <div className="grid-2" style={{ marginTop: "1rem" }}>
            {derivedList.map((email) => (
              <button
                key={email.id}
                type="button"
                onClick={() => handleSelectPreset(email)}
                className="button-muted"
                style={{
                  width: "100%",
                  justifyContent: "flex-start",
                  alignItems: "flex-start",
                  textAlign: "left",
                  padding: "1rem",
                  border:
                    activeEmailId === email.id ? "2px solid #2563eb" : "1px solid #cbd5f5",
                  background:
                    activeEmailId === email.id
                      ? "linear-gradient(135deg, #e0f2fe, #dbeafe)"
                      : "#f1f5f9"
                }}
              >
                <span className="badge" style={{ marginBottom: "0.5rem" }}>
                  {email.senderName || email.senderEmail}
                </span>
                <span style={{ fontWeight: 600 }}>{email.subject}</span>
                <span style={{ marginTop: "0.35rem", color: "#475569", fontSize: "0.9rem" }}>
                  {email.preview}
                </span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="grid" style={{ gap: "1rem" }}>
          <div className="grid" style={{ gap: "0.5rem" }}>
            <label htmlFor="sender-name" style={{ fontWeight: 600 }}>
              Sender name
            </label>
            <input
              id="sender-name"
              className="input"
              value={draft.senderName}
              onChange={(event) => handleInputChange({ senderName: event.target.value })}
            />
          </div>
          <div className="grid" style={{ gap: "0.5rem" }}>
            <label htmlFor="sender-email" style={{ fontWeight: 600 }}>
              Sender email
            </label>
            <input
              id="sender-email"
              className="input"
              type="email"
              value={draft.senderEmail}
              onChange={(event) => handleInputChange({ senderEmail: event.target.value })}
            />
          </div>
          <div className="grid" style={{ gap: "0.5rem" }}>
            <label htmlFor="subject" style={{ fontWeight: 600 }}>
              Subject
            </label>
            <input
              id="subject"
              className="input"
              value={draft.subject}
              onChange={(event) => handleInputChange({ subject: event.target.value })}
            />
          </div>
          <div className="grid" style={{ gap: "0.5rem" }}>
            <label htmlFor="body" style={{ fontWeight: 600 }}>
              Email body
            </label>
            <textarea
              id="body"
              className="textarea"
              value={draft.body}
              onChange={(event) => handleInputChange({ body: event.target.value })}
            />
          </div>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button type="submit" className="button-primary">
              Analyze email
            </button>
            <button type="button" className="button-muted" onClick={handleReset}>
              Clear fields
            </button>
          </div>
        </form>
      </section>

      <section className="card p-8" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        <header>
          <h2 style={{ fontSize: "1.4rem" }}>Classification summary</h2>
          <p style={{ color: "#475569", marginTop: "0.35rem" }}>
            Structured briefing with sender type, intent, urgency, and the most appropriate next step.
          </p>
        </header>

        {result ? (
          <div className="grid" style={{ gap: "1.5rem" }}>
            <div
              style={{
                display: "grid",
                gap: "0.75rem",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))"
              }}
            >
              <div
                style={{
                  padding: "1rem",
                  borderRadius: "12px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0"
                }}
              >
                <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Sender type</span>
                <p style={{ fontSize: "1.1rem", fontWeight: 600 }}>{result.senderType}</p>
              </div>
              <div
                style={{
                  padding: "1rem",
                  borderRadius: "12px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0"
                }}
              >
                <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Intent</span>
                <p style={{ fontSize: "1.1rem", fontWeight: 600 }}>{result.intent}</p>
              </div>
              <div
                style={{
                  padding: "1rem",
                  borderRadius: "12px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0"
                }}
              >
                <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Urgency</span>
                <span className={clsx("pill", urgencyColor[result.urgency])}>{result.urgency}</span>
              </div>
              <div
                style={{
                  padding: "1rem",
                  borderRadius: "12px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0"
                }}
              >
                <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Next action</span>
                <p style={{ fontSize: "1.1rem", fontWeight: 600 }}>{result.nextAction}</p>
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: "1.05rem", marginBottom: "0.65rem" }}>Why it matters</h3>
              <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "#1e293b" }}>
                {result.reasoning.map((reason) => (
                  <li key={reason} style={{ marginBottom: "0.35rem" }}>
                    {reason}
                  </li>
                ))}
              </ul>
            </div>

            {result.missingInformation.length > 0 && (
              <div>
                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.65rem" }}>Clarify before acting</h3>
                <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "#b91c1c" }}>
                  {result.missingInformation.map((item) => (
                    <li key={item} style={{ marginBottom: "0.35rem" }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.followUpSuggestions.length > 0 && (
              <div>
                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.65rem" }}>Guided follow-up</h3>
                <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "#0369a1" }}>
                  {result.followUpSuggestions.map((item) => (
                    <li key={item} style={{ marginBottom: "0.35rem" }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.flaggedIndicators.length > 0 && (
              <div>
                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.65rem" }}>Escalation indicators</h3>
                <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "#b45309" }}>
                  {result.flaggedIndicators.map((item) => (
                    <li key={item} style={{ marginBottom: "0.35rem" }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div
            style={{
              border: "2px dashed #cbd5f5",
              borderRadius: "16px",
              padding: "2rem",
              textAlign: "center",
              color: "#64748b"
            }}
          >
            Provide email details and select “Analyze email” to generate a briefing.
          </div>
        )}
      </section>
    </main>
  );
}
