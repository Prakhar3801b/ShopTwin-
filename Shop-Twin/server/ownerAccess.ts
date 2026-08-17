import crypto from "crypto";
import type { Request, Response } from "express";

const OWNER_COOKIE_NAME = "shop_twin_owner_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

function getOwnerAccessCode(): string {
  return process.env.OWNER_ACCESS_CODE || "demo-owner-code";
}

function getOwnerSessionSecret(): string {
  return process.env.OWNER_SESSION_SECRET || process.env.DATA_ENCRYPTION_KEY || getOwnerAccessCode();
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + padding, "base64");
}

function sign(value: string): string {
  return base64UrlEncode(crypto.createHmac("sha256", getOwnerSessionSecret()).update(value).digest());
}

function timingSafeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }

  return cookieHeader.split(";").reduce<Record<string, string>>((acc, part) => {
    const [rawName, ...rest] = part.trim().split("=");
    if (!rawName) {
      return acc;
    }
    acc[rawName] = decodeURIComponent(rest.join("="));
    return acc;
  }, {});
}

function createOwnerToken(): string {
  const payload = {
    role: "owner",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadSegment = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(payloadSegment);
  return `${payloadSegment}.${signature}`;
}

function verifyOwnerToken(token?: string): boolean {
  if (!token) {
    return false;
  }

  const [payloadSegment, signature] = token.split(".");
  if (!payloadSegment || !signature) {
    return false;
  }

  const expectedSignature = sign(payloadSegment);
  if (!timingSafeEquals(signature, expectedSignature)) {
    return false;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(payloadSegment).toString("utf8")) as { exp?: number };
    return typeof payload.exp === "number" && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function isOwnerRequest(req: Request): boolean {
  const cookies = parseCookies(req.headers.cookie);
  return verifyOwnerToken(cookies[OWNER_COOKIE_NAME]);
}

export function requireOwnerRequest(req: Request, res: Response): boolean {
  if (isOwnerRequest(req)) {
    return true;
  }

  res.status(401).json({
    error: "Owner access required.",
    ownerAccessRequired: true,
  });
  return false;
}

export function handleOwnerAccessLogin(req: Request, res: Response) {
  const { accessCode } = req.body || {};
  if (typeof accessCode !== "string" || !timingSafeEquals(accessCode, getOwnerAccessCode())) {
    return res.status(401).json({
      error: "Invalid owner access code.",
      ownerAccessRequired: true,
    });
  }

  const token = createOwnerToken();
  const secure = process.env.NODE_ENV === "production";
  res.setHeader(
    "Set-Cookie",
    `${OWNER_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secure ? "; Secure" : ""}`
  );

  return res.json({ verified: true });
}

export function handleOwnerAccessLogout(_req: Request, res: Response) {
  const secure = process.env.NODE_ENV === "production";
  res.setHeader(
    "Set-Cookie",
    `${OWNER_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`
  );

  return res.json({ verified: false });
}
