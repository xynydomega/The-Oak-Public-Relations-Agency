import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getWriteClient } from "./_sanity.js";

const BREVO_SMTP_URL = "https://api.brevo.com/v3/smtp/email";
const RESEND_EMAILS_URL = "https://api.resend.com/emails";

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

type Payload = {
  name: string;
  organisation: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
};

function parseFrom(
  value: string,
  fallbackName: string
): { name: string; email: string } {
  const match = value.match(/^(.*?)\s*<([^<>]+)>\s*$/);
  if (match) {
    return {
      name: match[1].trim().replace(/^"|"$/g, "") || fallbackName,
      email: match[2].trim(),
    };
  }
  return { name: fallbackName, email: value.trim() };
}

function buildBodies(payload: Payload): {
  rows: Array<[string, string]>;
  htmlRows: string;
  textBody: string;
} {
  const rows: Array<[string, string]> = [
    ["Name", payload.name],
    ["Organisation", payload.organisation],
    ["Email", payload.email],
    ["Phone", payload.phone],
    ["Topic", payload.topic],
    ["Message", payload.message],
  ];

  const htmlRows = rows
    .filter(([, value]) => value)
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;font-weight:bold;vertical-align:top;">${label}</td><td style="padding:6px 0;white-space:pre-wrap;">${escapeHtml(
          value
        )}</td></tr>`
    )
    .join("");

  const textBody = rows
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");

  return { rows, htmlRows, textBody };
}

async function sendViaBrevo(
  payload: Payload,
  bodies: { htmlRows: string; textBody: string }
): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;

  if (!apiKey) return false;

  const from = parseFrom(
    process.env.BREVO_FROM_EMAIL || "The Oak PR <info@theoakpr.com>",
    "The Oak PR"
  );
  const to = (process.env.CONTACT_TO_EMAIL || "info@theoakpr.com")
    .trim()
    .toLowerCase();

  try {
    const response = await fetch(BREVO_SMTP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        sender: { name: from.name, email: from.email },
        to: [{ email: to, name: "The Oak PR" }],
        replyTo: { email: payload.email, name: payload.name },
        subject: `New website inquiry${
          payload.topic ? `: ${payload.topic}` : ""
        } - ${payload.name}`,
        htmlContent: `<h2>New website inquiry</h2><table>${bodies.htmlRows}</table>`,
        textContent: `New website inquiry\n\n${bodies.textBody}`,
      }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      console.error("Brevo notification error:", data);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Brevo notification error:", error);
    return false;
  }
}

async function sendViaResend(
  payload: Payload,
  bodies: { htmlRows: string; textBody: string }
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error("Missing RESEND_API_KEY environment variable");
    return false;
  }

  const from =
    process.env.CONTACT_FROM_EMAIL || "The Oak PR <onboarding@resend.dev>";
  const to = (process.env.CONTACT_TO_EMAIL || "info@theoakpr.com")
    .trim()
    .toLowerCase();

  try {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: payload.email,
        subject: `New website inquiry${
          payload.topic ? `: ${payload.topic}` : ""
        } - ${payload.name}`,
        html: `<h2>New website inquiry</h2><table>${bodies.htmlRows}</table>`,
        text: `New website inquiry\n\n${bodies.textBody}`,
      }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      console.error("Resend notification error:", data);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Resend notification error:", error);
    return false;
  }
}

async function sendNotification(payload: Payload): Promise<boolean> {
  const bodies = buildBodies(payload);

  if (process.env.BREVO_API_KEY) {
    if (await sendViaBrevo(payload, bodies)) return true;
    console.error("Brevo delivery failed, falling back to Resend");
  }

  return sendViaResend(payload, bodies);
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const client = getWriteClient();

  if (!client) {
    console.error("Missing SANITY_API_WRITE_TOKEN environment variable");
    return res.status(500).json({
      error: "Contact form is not configured yet. Please try again later.",
    });
  }

  const body = req.body ?? {};
  const name = asString(body.name);
  const email = asString(body.email);
  const organisation = asString(body.organisation);
  const phone = asString(body.phone);
  const topic = asString(body.topic);
  const message = asString(body.message);
  const honeypot = asString(body.website);

  if (honeypot) {
    return res.status(200).json({ success: true });
  }

  if (!name || !email || !phone || !message) {
    return res.status(400).json({
      error: "Name, email, phone and message are required.",
    });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }

  try {
    await client.create({
      _type: "contactInquiry",
      name,
      organisation,
      email,
      phone,
      topic,
      message,
      receivedAt: new Date().toISOString(),
      emailDelivered: false,
      status: "new",
    });

    const delivered = await sendNotification({
      name,
      organisation,
      email,
      phone,
      topic,
      message,
    });

    return res.status(200).json({
      success: true,
      message: "Thank you. Your message has been sent.",
      emailDelivered: delivered,
    });
  } catch (error) {
    console.error("Contact form error:", error);
    return res.status(500).json({
      error: "Something went wrong. Please try again or email Info@theoakpr.com directly.",
    });
  }
}
