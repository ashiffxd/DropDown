import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { authorizeRequest } from '@/lib/auth';
import { ALLOWED_CONTENT_TYPES, MAX_FILE_SIZE_BYTES } from '@/lib/constants';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function extractPasscodeFromPayload(clientPayload: string | null): unknown {
  if (clientPayload === null || clientPayload === '') {
    return undefined;
  }

  try {
    const parsed: unknown = JSON.parse(clientPayload);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      if ('passcode' in parsed) {
        return (parsed as { passcode: unknown }).passcode;
      }
      return undefined;
    }
    if (typeof parsed === 'string') {
      return parsed;
    }
    return undefined;
  } catch {
    // Non-JSON payload: treat the raw string as an explicit passcode so it is strictly validated.
    return clientPayload;
  }
}

export async function POST(request: Request) {
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json(
      { success: false, error: 'Malformed JSON request body.' },
      { status: 400 },
    );
  }

  if (!body || typeof body !== 'object' || !('type' in body)) {
    return NextResponse.json(
      { success: false, error: 'Invalid upload request payload.' },
      { status: 400 },
    );
  }

  // Authorize token-generation requests before invoking handleUpload so
  // unauthenticated callers always receive 401 regardless of Blob token config.
  if (body.type === 'blob.generate-client-token') {
    const payloadObj =
      body.payload && typeof body.payload === 'object' ? body.payload : null;
    const rawClientPayload =
      payloadObj && 'clientPayload' in payloadObj
        ? (payloadObj.clientPayload ?? null)
        : null;
    const explicitPasscode = extractPasscodeFromPayload(rawClientPayload);
    const preAuth = authorizeRequest(request, explicitPasscode);

    if (!preAuth.ok) {
      return NextResponse.json(
        { success: false, error: preAuth.error },
        { status: preAuth.status },
      );
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json(
        {
          success: false,
          error: 'Server is missing BLOB_READ_WRITE_TOKEN configuration.',
        },
        { status: 500 },
      );
    }
  }

  let thrownStatus: number | null = null;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const explicitPasscode = extractPasscodeFromPayload(clientPayload);
        const auth = authorizeRequest(request, explicitPasscode);

        if (!auth.ok) {
          thrownStatus = auth.status;
          throw new HttpError(auth.status, auth.error);
        }

        if (!process.env.BLOB_READ_WRITE_TOKEN) {
          thrownStatus = 500;
          throw new HttpError(
            500,
            'Server is missing BLOB_READ_WRITE_TOKEN configuration.',
          );
        }

        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_FILE_SIZE_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            uploadedBy: 'admin',
            originalPathname: pathname,
          }),
        };
      },
      onUploadCompleted: async ({ blob }) => {
        console.info('[DropVault] Upload completed:', {
          pathname: blob.pathname,
          contentType: blob.contentType,
          url: blob.url,
        });
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    const status =
      error instanceof HttpError
        ? error.status
        : thrownStatus !== null
          ? thrownStatus
          : 400;

    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Unable to process upload request.';

    return NextResponse.json({ success: false, error: message }, { status });
  }
}
