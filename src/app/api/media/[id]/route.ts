import { NextResponse } from 'next/server';
import { getMediaAsset } from '@/lib/siteContent';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!/^[0-9a-f-]{8,64}$/i.test(id)) {
      return NextResponse.json({ error: 'Invalid asset ID.' }, { status: 400 });
    }

    const asset = await getMediaAsset(id);
    if (!asset || !ALLOWED_MIME_TYPES.has(asset.mimeType)) {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }

    const safeName = asset.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const disposition = asset.mimeType === 'application/pdf' ? 'attachment' : 'inline';

    return new NextResponse(new Uint8Array(asset.buffer), {
      status: 200,
      headers: {
        'Content-Type': asset.mimeType,
        'Content-Length': String(asset.sizeBytes),
        'Content-Disposition': `${disposition}; filename="${safeName}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (error) {
    console.error('Serve media error:', error);
    return NextResponse.json({ error: 'Failed to load file.' }, { status: 500 });
  }
}
