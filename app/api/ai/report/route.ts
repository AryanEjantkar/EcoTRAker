import { NextRequest, NextResponse } from 'next/server';
import { routeRequest } from '@/lib/ai/router';

export async function POST(req: NextRequest) {
  try {
    const { reportType, bins, staff, event, imagePayload } = await req.json();

    if (!bins || !staff || !event) {
      return NextResponse.json(
        { error: 'Missing required parameters: bins, staff, or event' },
        { status: 400 }
      );
    }

    const payload = { reportType: reportType || 'Sustainability', bins, staff, event, imagePayload };
    const report = await routeRequest(payload, 'Report');
    return NextResponse.json({ report });
  } catch (error: any) {
    console.error('Error in API report route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
