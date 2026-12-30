import { NextResponse } from 'next/server';
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  createSessionToken,
  getSessionTokenFromRequest,
  isAuthConfigured,
  isSecureRequest,
  verifyPasscode,
  verifySessionToken,
} from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const configured = isAuthConfigured();
  if (!configured) {
    return NextResponse.json(
      {
        success: false,
        configured: false,
        authenticated: false,
        error: 'Server is missing ADMIN_PASSCODE configuration.',
      },
      { status: 500 },
    );
  }

  const token = getSessionTokenFromRequest(request);
  const authenticated = verifySessionToken(token);

  return NextResponse.json(
    {
      success: true,
      configured: true,
      authenticated,
    },
    { status: 200 },
  );
}

export async function POST(request: Request) {
  if (!isAuthConfigured()) {
    return NextResponse.json(
      {
        success: false,
        error: 'Server is missing ADMIN_PASSCODE configuration.',
      },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: 'Malformed JSON request body.' },
      { status: 400 },
    );
  }

  const passcode =
    body && typeof body === 'object' && 'passcode' in body
      ? (body as { passcode: unknown }).passcode
      : undefined;

  if (typeof passcode !== 'string' || passcode.length === 0) {
    return NextResponse.json(
      { success: false, error: 'Passcode is required.' },
      { status: 400 },
    );
  }

  if (!verifyPasscode(passcode)) {
    return NextResponse.json(
      { success: false, error: 'Incorrect passcode. Please try again.' },
      { status: 401 },
    );
  }

  const sessionToken = createSessionToken();
  if (!sessionToken) {
    return NextResponse.json(
      { success: false, error: 'Failed to create session token.' },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      success: true,
      message: 'Authentication successful.',
    },
    {
      status: 200,
      headers: {
        'Set-Cookie': buildSessionCookieHeader(sessionToken, isSecureRequest(request)),
      },
    },
  );
}

export async function DELETE(request: Request) {
  return NextResponse.json(
    {
      success: true,
      message: 'Signed out successfully.',
    },
    {
      status: 200,
      headers: {
        'Set-Cookie': buildClearSessionCookieHeader(isSecureRequest(request)),
      },
    },
  );
}
