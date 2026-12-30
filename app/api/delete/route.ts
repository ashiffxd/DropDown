import { del } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { authorizeRequest, validateBlobUrl } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: 'Malformed JSON request body.' },
      { status: 400 },
    );
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, error: 'Invalid delete request payload.' },
      { status: 400 },
    );
  }

  const { url, passcode } = body as { url?: unknown; passcode?: unknown };

  const auth = authorizeRequest(request, passcode);
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status },
    );
  }

  const urlValidation = validateBlobUrl(url);
  if (!urlValidation.ok) {
    return NextResponse.json(
      { success: false, error: urlValidation.error },
      { status: 400 },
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

  try {
    await del(urlValidation.url);

    return NextResponse.json(
      {
        success: true,
        message: 'File permanently deleted from Vercel Blob storage.',
        data: { url: urlValidation.url },
      },
      { status: 200 },
    );
  } catch (error) {
    const errorName = error instanceof Error ? error.name : '';
    const errorMessage = error instanceof Error ? error.message : '';

    if (
      errorName === 'BlobNotFoundError' ||
      errorMessage.toLowerCase().includes('not found')
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'The requested file could not be found in storage.',
        },
        { status: 404 },
      );
    }

    if (errorName === 'BlobAccessError') {
      return NextResponse.json(
        {
          success: false,
          error: 'Storage access denied. Verify BLOB_READ_WRITE_TOKEN permissions.',
        },
        { status: 403 },
      );
    }

    console.error('[DropVault] Delete failed:', {
      name: errorName || 'Error',
      message: errorMessage,
    });

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete file from storage. Please try again.',
      },
      { status: 500 },
    );
  }
}
