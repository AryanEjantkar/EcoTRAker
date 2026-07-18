import { NextRequest, NextResponse } from 'next/server';
import { routeRequest } from '@/lib/ai/router';

export async function POST(req: NextRequest) {
  try {
    const { question, bins, staff, event } = await req.json();

    if (!question || !bins || !staff || !event) {
      return NextResponse.json(
        { error: 'Missing required parameters: question, bins, staff, or event' },
        { status: 400 }
      );
    }

    const payload = { question, bins, staff, event };
    const answer = await routeRequest(payload, 'Chat');
    return NextResponse.json({ answer });
  } catch (error: any) {
    console.error('Error in direct API chat route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
