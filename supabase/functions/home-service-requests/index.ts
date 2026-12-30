import { createClient } from "npm:@supabase/supabase-js@2";

const CONTACT_EMAIL = "asseta197800@gmail.com";
const SERVICES = new Set(["Box Braids", "Cornrows", "Knotless Braids", "Stitch Braids"]);
const encoder = new TextEncoder();

function configuredValue(name: string): string | null {
  const value = Deno.env.get(name)?.trim();
  return value || null;
}

function response(
  status: number,
  body: Record<string, unknown> | null,
  origin: string | null,
): Response {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
    "Vary": "Origin",
  });
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "content-type");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  return new Response(body ? JSON.stringify(body) : null, { status, headers });
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function todayInNewYork(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function validEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function hashClientAddress(address: string, pepper: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(pepper),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(address));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request) => {
  const allowedOrigin = configuredValue("ASSETA_ALLOWED_ORIGIN");
  const requestOrigin = request.headers.get("origin");
  const corsOrigin = allowedOrigin && requestOrigin === allowedOrigin ? allowedOrigin : null;

  if (!allowedOrigin) {
    return response(503, { ok: false, error: "booking_not_configured" }, null);
  }
  if (requestOrigin !== allowedOrigin) {
    return response(403, { ok: false, error: "origin_not_allowed" }, null);
  }
  if (request.method === "OPTIONS") {
    return response(204, null, corsOrigin);
  }
  if (request.method !== "POST") {
    return response(405, { ok: false, error: "method_not_allowed" }, corsOrigin);
  }
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return response(415, { ok: false, error: "unsupported_media_type" }, corsOrigin);
  }

  const supabaseUrl = configuredValue("SUPABASE_URL");
  const serviceRoleKey = configuredValue("SUPABASE_SERVICE_ROLE_KEY");
  const resendApiKey = configuredValue("RESEND_API_KEY");
  const resendFromEmail = configuredValue("RESEND_FROM_EMAIL");
  const rateLimitPepper = configuredValue("RATE_LIMIT_PEPPER");
  if (!supabaseUrl || !serviceRoleKey || !resendApiKey || !resendFromEmail || !rateLimitPepper) {
    return response(503, { ok: false, error: "booking_not_configured" }, corsOrigin);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 8192) {
    return response(413, { ok: false, error: "request_too_large" }, corsOrigin);
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return response(400, { ok: false, error: "invalid_request" }, corsOrigin);
  }
  if (encoder.encode(rawBody).length > 8192) {
    return response(413, { ok: false, error: "request_too_large" }, corsOrigin);
  }

  let submitted: Record<string, unknown>;
  try {
    const body: unknown = JSON.parse(rawBody);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return response(400, { ok: false, error: "invalid_request" }, corsOrigin);
    }
    submitted = body as Record<string, unknown>;
  } catch {
    return response(400, { ok: false, error: "invalid_request" }, corsOrigin);
  }

  if (asString(submitted.website)) {
    return response(400, { ok: false, error: "invalid_request" }, corsOrigin);
  }

  const name = asString(submitted.name);
  const phone = asString(submitted.phone);
  const email = asString(submitted.email);
  const service = asString(submitted.service);
  const appointmentDate = asString(submitted.appointmentDate);
  const appointmentTime = asString(submitted.appointmentTime);
  const serviceAddress = asString(submitted.serviceAddress);
  const desiredHairstyle = asString(submitted.desiredHairstyle);
  const braidSize = asString(submitted.braidSize);
  const braidLength = asString(submitted.braidLength);
  const hasReferencePicture = asString(submitted.hasReferencePicture);
  const customerQuestions = asString(submitted.customerQuestions);
  const notes = asString(submitted.notes);
  const phoneDigits = phone.replace(/\D/g, "");

  if (
    name.length < 2 || name.length > 100 ||
    phone.length > 24 || !/^[+0-9().\-\s]+$/.test(phone) ||
    phoneDigits.length < 10 || phoneDigits.length > 15 ||
    (email !== "" && !validEmail(email)) ||
    !SERVICES.has(service) ||
    !isValidDate(appointmentDate) || appointmentDate < todayInNewYork() ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(appointmentTime) ||
    serviceAddress.length < 8 || serviceAddress.length > 500 ||
    desiredHairstyle.length > 1200 ||
    braidSize.length > 100 ||
    braidLength.length > 100 ||
    !["", "Yes", "No"].includes(hasReferencePicture) ||
    customerQuestions.length > 1200 ||
    notes.length > 2000
  ) {
    return response(400, { ok: false, error: "invalid_request" }, corsOrigin);
  }

  const clientAddress = request.headers.get("cf-connecting-ip")?.trim();
  if (!clientAddress) {
    return response(503, { ok: false, error: "rate_limit_unavailable" }, corsOrigin);
  }

  try {
    const clientHash = await hashClientAddress(clientAddress, rateLimitPepper);
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: allowed, error } = await supabase.rpc("consume_home_service_rate_limit", {
      p_client_hash: clientHash,
    });
    if (error || typeof allowed !== "boolean") {
      console.error("Home service rate-limit check failed.");
      return response(503, { ok: false, error: "request_temporarily_unavailable" }, corsOrigin);
    }
    if (!allowed) {
      return response(429, { ok: false, error: "rate_limit_exceeded" }, corsOrigin);
    }
  } catch {
    console.error("Home service rate-limit check failed.");
    return response(503, { ok: false, error: "request_temporarily_unavailable" }, corsOrigin);
  }

  const message = [
    "New Asseta Home Services appointment request",
    "",
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Email: ${email || "Not provided"}`,
    `Service: ${service}`,
    `Preferred date: ${appointmentDate}`,
    `Preferred time: ${appointmentTime} America/New_York`,
    `Private service address: ${serviceAddress}`,
    `Desired hairstyle: ${desiredHairstyle || "Not provided"}`,
    `Preferred braid size: ${braidSize || "Not provided"}`,
    `Preferred braid length: ${braidLength || "Not provided"}`,
    `Reference picture available: ${hasReferencePicture || "Not provided"}`,
    `Customer questions: ${customerQuestions || "None"}`,
    `Additional instructions: ${notes || "None"}`,
    "",
    "This is a request only. Review availability and contact the customer before accepting.",
  ].join("\n");

  let emailResponse: Response;
  try {
    emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: resendFromEmail,
        to: [CONTACT_EMAIL],
        ...(email ? { reply_to: email } : {}),
        subject: `New home braiding request: ${service}`,
        text: message,
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    console.error("Home service notification could not reach the email provider.");
    return response(502, { ok: false, error: "notification_delivery_failed" }, corsOrigin);
  }

  if (!emailResponse.ok) {
    console.error("Home service notification provider rejected the request.", emailResponse.status);
    return response(502, { ok: false, error: "notification_delivery_failed" }, corsOrigin);
  }

  return response(200, { ok: true }, corsOrigin);
});
