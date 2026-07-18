import { NextRequest, NextResponse } from 'next/server';
import { routeRequest } from '@/lib/ai/router';

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const { intent } = payload;

    const result = await routeRequest(payload, intent);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error in central API router route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
