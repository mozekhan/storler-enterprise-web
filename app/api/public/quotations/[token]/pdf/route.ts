import { NextRequest, NextResponse } from 'next/server';

const BACKEND_API = (
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:5000/api'
).replace(/\/$/, '');

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await context.params;
    const upstream = await fetch(
      `${BACKEND_API}/public/quotations/${encodeURIComponent(token)}/pdf`,
      { cache: 'no-store' },
    );

    if (!upstream.ok) {
      return NextResponse.json(
        { success: false, message: 'Quotation PDF unavailable' },
        { status: upstream.status },
      );
    }

    const buffer = await upstream.arrayBuffer();
    const disposition =
      upstream.headers.get('content-disposition') ||
      `attachment; filename="quotation-${token.slice(0, 8)}.pdf"`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': disposition,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Failed to download quotation PDF' },
      { status: 502 },
    );
  }
}
