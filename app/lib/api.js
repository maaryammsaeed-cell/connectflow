import { NextResponse } from "next/server";

export function jsonOk(data = {}) {
  return NextResponse.json({ ok: true, ...data });
}

export function jsonError(message, status = 400, extra = {}) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}
