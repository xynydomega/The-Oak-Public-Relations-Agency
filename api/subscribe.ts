import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash } from "crypto";
import { getWriteClient } from "./_sanity.js";

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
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
      error: "Newsletter is not configured yet. Please try again later.",
    });
  }

  try {
    const body = req.body ?? {};
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const honeypot =
      typeof body.website === "string" ? body.website.trim() : "";

    if (honeypot) {
      return res.status(200).json({ success: true });
    }

    if (!isValidEmail(email)) {
      return res
        .status(400)
        .json({ error: "Please enter a valid email address." });
    }

    const id =
      "newsletterSubscriber-" +
      createHash("sha1").update(email).digest("hex");

    await client.createOrReplace({
      _id: id,
      _type: "newsletterSubscriber",
      email,
      subscribedAt: new Date().toISOString(),
      source: "website",
      status: "subscribed",
    });

    return res.status(200).json({
      success: true,
      message: "You're subscribed. Watch your inbox.",
    });
  } catch (error) {
    console.error("Newsletter signup error:", error);

    return res.status(500).json({
      error: "Something went wrong. Please try again.",
    });
  }
}
