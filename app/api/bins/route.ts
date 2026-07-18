import { NextRequest, NextResponse } from 'next/server';
import { generateInitialBins } from '@/lib/mockData';

export async function GET(req: NextRequest) {
  try {
    const bins = generateInitialBins();
    return NextResponse.json(bins);
  } catch (error: any) {
    console.error('Error in API bins GET route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const newBins = await req.json();
    if (!Array.isArray(newBins)) {
      return NextResponse.json(
        { error: 'Invalid bin data format: expected an array' },
        { status: 400 }
      );
    }
    // Echo back verified bins
    return NextResponse.json({ success: true, count: newBins.length, data: newBins });
  } catch (error: any) {
    console.error('Error in API bins POST route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
