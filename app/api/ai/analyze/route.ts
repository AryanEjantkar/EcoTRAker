import { NextRequest, NextResponse } from 'next/server';
import { routeRequest } from '@/lib/ai/router';

export async function POST(req: NextRequest) {
  try {
    const { bins } = await req.json();

    if (!bins || !Array.isArray(bins)) {
      return NextResponse.json(
        { error: 'Missing or invalid required parameter: bins (must be an array)' },
        { status: 400 }
      );
    }

    const payload = { bins, binsOnly: bins };
    const analysis = await routeRequest(payload, 'CSV Analysis');
    return NextResponse.json(analysis);
  } catch (error: any) {
    console.error('Error in API analyze route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
