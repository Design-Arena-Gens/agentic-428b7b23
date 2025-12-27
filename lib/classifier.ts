export type SenderType = "Client" | "Lead" | "Vendor" | "Internal" | "Spam" | "General";

export type Intent = "Inquiry" | "Complaint" | "Proposal" | "Payment" | "Follow-up" | "General";

export type Urgency = "High" | "Medium" | "Low";

export type NextAction =
  | "Respond now"
  | "Schedule follow-up"
  | "Forward internally"
  | "Acknowledge and monitor"
  | "Request clarification"
  | "Escalate to leadership"
  | "Ignore / mark as spam";

export interface EmailPayload {
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
  companyDomains: string[];
}

export interface ClassificationResult {
  senderType: SenderType;
  intent: Intent;
  urgency: Urgency;
  nextAction: NextAction;
  reasoning: string[];
  missingInformation: string[];
  followUpSuggestions: string[];
  flaggedIndicators: string[];
}

const normalize = (value: string) => value.trim().toLowerCase();

const containsAny = (haystack: string, needles: string[]) =>
  needles.some((needle) => haystack.includes(needle));

const spamKeywords = [
  "winner",
  "lottery",
  "claim your prize",
  "bitcoin",
  "crypto",
  "viagra",
  "weight loss",
  "act now",
  "risk-free",
  "100% free",
  "double your money",
  "wire transfer",
  "bank details"
];

const complaintKeywords = [
  "unhappy",
  "disappointed",
  "not acceptable",
  "issue",
  "problem",
  "complaint",
  "refund",
  "escalate",
  "angry",
  "frustrated",
  "broken",
  "delayed",
  "late",
  "failed",
  "does not work"
];

const paymentKeywords = [
  "invoice",
  "payment",
  "billing",
  "refund",
  "charge",
  "transaction",
  "remittance",
  "bank transfer",
  "wire",
  "credit card"
];

const followUpKeywords = [
  "following up",
  "just checking",
  "circle back",
  "any updates",
  "as discussed",
  "per our last"
];

const proposalKeywords = [
  "proposal",
  "partnership",
  "collaboration",
  "quote",
  "estimate",
  "pitch",
  "offer",
  "tender",
  "rfp",
  "rfi"
];

const vendorKeywords = [
  "supplier",
  "inventory",
  "shipment",
  "wholesale",
  "distributor",
  "purchase order",
  "restock",
  "deliveries",
  "logistics"
];

const highUrgencySignals = [
  "urgent",
  "asap",
  "immediately",
  "today",
  "before end of day",
  "critical",
  "escalate",
  "fail",
  "blocked"
];

const questionMarksThreshold = 3;

const ensureUnique = (values: string[]) => Array.from(new Set(values.filter(Boolean)));

export const classifyEmail = (email: EmailPayload): ClassificationResult => {
  const subject = normalize(email.subject);
  const body = normalize(email.body);
  const content = `${subject} ${body}`;
  const domain = email.senderEmail.split("@")[1]?.toLowerCase() ?? "";
  const senderName = email.senderName.trim();

  const reasons: string[] = [];
  const missing: string[] = [];
  const followUps: string[] = [];
  const flags: string[] = [];

  const isSpam =
    containsAny(content, spamKeywords) ||
    (!domain && body.length < 20) ||
    /\b(click here|unsubscribe|guaranteed)\b/.test(content);

  if (isSpam) {
    reasons.push("Multiple spam indicators detected in the message body.");
    return {
      senderType: "Spam",
      intent: "General",
      urgency: "Low",
      nextAction: "Ignore / mark as spam",
      reasoning: ensureUnique(reasons),
      missingInformation: ensureUnique(missing),
      followUpSuggestions: ensureUnique(followUps),
      flaggedIndicators: ensureUnique(flags.length ? flags : ["Spam keywords present"])
    };
  }

  const isInternal = email.companyDomains.some((companyDomain) =>
    domain && companyDomain ? domain.endsWith(companyDomain) : false
  );
  if (isInternal) {
    reasons.push(`Sender domain ${domain} matches internal company domains.`);
  }

  const mentionsCustomer =
    containsAny(content, ["contract", "project", "deliverable", "client", "renewal"]) ||
    containsAny(subject, ["account", "service", "support"]);
  const mentionsSale =
    containsAny(content, ["demo", "trial", "signup", "pricing", "plan", "service"]);
  const mentionsMoney = containsAny(content, paymentKeywords);
  const mentionsComplaint = containsAny(content, complaintKeywords);
  const mentionsProposal = containsAny(content, proposalKeywords);
  const mentionsFollowUp = containsAny(content, followUpKeywords);
  const mentionsVendor = containsAny(content, vendorKeywords);

  const questionCount = (email.body.match(/\?/g) || []).length;

  let senderType: SenderType = "General";
  if (isInternal) {
    senderType = "Internal";
  } else if (mentionsVendor) {
    senderType = "Vendor";
    reasons.push("Vendor-related terminology detected.");
  } else if (mentionsComplaint || mentionsMoney || mentionsCustomer) {
    senderType = "Client";
    reasons.push("Customer support or account management context identified.");
  } else if (mentionsProposal || mentionsSale || mentionsFollowUp) {
    senderType = "Lead";
    reasons.push("Sales opportunity language detected.");
  }

  let intent: Intent = "General";
  if (mentionsComplaint) {
    intent = "Complaint";
    reasons.push("Complaint keywords detected.");
  } else if (mentionsMoney) {
    intent = "Payment";
    reasons.push("Payment or billing keywords detected.");
  } else if (mentionsProposal) {
    intent = "Proposal";
    reasons.push("Proposal or partnership keywords detected.");
  } else if (mentionsFollowUp) {
    intent = "Follow-up";
    reasons.push("Follow-up terminology detected.");
  } else if (questionCount >= questionMarksThreshold || /can you|could you|would you|please advise/.test(content)) {
    intent = "Inquiry";
    reasons.push("Question-oriented phrasing detected.");
  }

  let urgency: Urgency = "Medium";
  const hasHighUrgencySignal = containsAny(content, highUrgencySignals);
  if (mentionsComplaint && hasHighUrgencySignal) {
    urgency = "High";
    reasons.push("Complaint paired with high-urgency keywords.");
  } else if (mentionsMoney && containsAny(content, ["overdue", "past due", "failed"])) {
    urgency = "High";
    reasons.push("Payment issue described as overdue.");
  } else if (hasHighUrgencySignal) {
    urgency = "High";
    reasons.push("High urgency keywords detected.");
  } else if (intent === "General") {
    urgency = "Low";
  }

  if (!email.body.trim()) {
    missing.push("Email body is blank; details needed to respond.");
  }
  if (!email.subject.trim()) {
    missing.push("Subject line missing; clarify topic before acting.");
  }
  if (!senderName && !email.senderEmail) {
    missing.push("Sender details missing; confirm identity before proceeding.");
  }

  if (urgency === "High" && intent === "Complaint") {
    flags.push("Customer complaint marked high urgency.");
  } else if (urgency === "High" && intent === "Payment") {
    flags.push("Payment-related issue flagged high urgency.");
  }

  let nextAction: NextAction = "Acknowledge and monitor";
  if (missing.length > 0) {
    nextAction = "Request clarification";
    reasons.push("Essential details are missing for a complete response.");
  } else if (intent === "Complaint") {
    nextAction = urgency === "High" ? "Respond now" : "Schedule follow-up";
  } else if (intent === "Payment") {
    nextAction = urgency === "High" ? "Escalate to leadership" : "Forward internally";
  } else if (intent === "Inquiry") {
    nextAction = urgency === "High" ? "Respond now" : "Schedule follow-up";
  } else if (intent === "Proposal") {
    nextAction = "Schedule follow-up";
  } else if (intent === "Follow-up") {
    nextAction = urgency === "High" ? "Respond now" : "Schedule follow-up";
  }

  if (
    nextAction !== "Request clarification" &&
    questionCount === 0 &&
    intent === "General" &&
    !mentionsSale &&
    !mentionsMoney &&
    !mentionsComplaint
  ) {
    nextAction = "Acknowledge and monitor";
  }

  if (intent !== "Complaint" && mentionsComplaint) {
    flags.push("Frustration cues present.");
  }

  if (intent !== "Payment" && mentionsMoney) {
    flags.push("Financial references present.");
  }

  if (!mentionsProposal && containsAny(content, ["clarify", "details", "specifics"])) {
    followUps.push("Clarify any missing specifics requested in the message.");
  }

  if (intent === "Proposal" && !containsAny(content, ["budget", "timeline"])) {
    followUps.push("Ask for budget, timeline, and decision process.");
  }

  if (intent === "Payment" && !containsAny(content, ["amount", "due", "date"])) {
    followUps.push("Confirm invoice amount and due date before proceeding.");
  }

  if (intent === "Complaint" && !containsAny(content, ["order", "ticket", "reference"])) {
    followUps.push("Request order reference or ticket number to investigate.");
  }

  return {
    senderType,
    intent,
    urgency,
    nextAction,
    reasoning: ensureUnique(reasons),
    missingInformation: ensureUnique(missing),
    followUpSuggestions: ensureUnique(followUps),
    flaggedIndicators: ensureUnique(flags)
  };
};
