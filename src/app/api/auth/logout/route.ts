import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete('cap_auth');
  response.cookies.delete('cap_user_id');
  return response;
}
