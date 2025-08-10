import { NextRequest, NextResponse } from 'next/server';

const YT_BASE = 'https://www.googleapis.com';

export async function GET(request: NextRequest) {
  try {
    const { searchParams, pathname } = new URL(request.url);
    // Expect incoming path like /api/youtube/youtube/v3/<endpoint>
    const upstreamPath = pathname.replace(/^\/api\/youtube/, '');
    const upstreamUrl = `${YT_BASE}${upstreamPath}?${searchParams.toString()}`;

    const response = await fetch(upstreamUrl, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      // No credentials forwarded
    });

    if (!response.ok) {
      throw new Error(`YouTube API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('YouTube API proxy error (GET):', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'YouTube API request failed',
        message: 'YouTube API request failed',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { searchParams, pathname } = new URL(request.url);
    const upstreamPath = pathname.replace(/^\/api\/youtube/, '');
    const upstreamUrl = `${YT_BASE}${upstreamPath}?${searchParams.toString()}`;

    const response = await fetch(upstreamUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`YouTube API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('YouTube API proxy error (POST):', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'YouTube API request failed',
        message: 'YouTube API request failed',
      },
      { status: 500 }
    );
  }
}