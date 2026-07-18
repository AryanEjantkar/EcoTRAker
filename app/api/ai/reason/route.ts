import { NextRequest, NextResponse } from 'next/server';
import { routeRequest } from '@/lib/ai/router';

export async function POST(req: NextRequest) {
  try {
    const { bin, staff, event, allBins } = await req.json();

    if (!bin || !staff || !event) {
      return NextResponse.json(
        { error: 'Missing required parameters: bin, staff, or event' },
        { status: 400 }
      );
    }

    const payload = { bin, allBins: allBins || [bin], staff, event };
    const reasoning = await routeRequest(payload, 'Cleaning Decision');
    return NextResponse.json(reasoning);
  } catch (error: any) {
    console.error('Error in direct API reason route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
