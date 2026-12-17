import { NextRequest, NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getVerifiedServerUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      supabaseConfigured: false,
      profile: null,
    });
  }

  const { supabase, user } = await getVerifiedServerUser();
  if (!supabase || !user) {
    return NextResponse.json({ error: { message: 'Not authenticated' } }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, year, semester, preferences, completed_onboarding')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }

  return NextResponse.json({
    supabaseConfigured: true,
    user: { id: user.id, email: user.email },
    profile: data,
  });
}

export async function PUT(req: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      supabaseConfigured: false,
      savedLocallyOnly: true,
    });
  }

  const { supabase, user } = await getVerifiedServerUser();
  if (!supabase || !user) {
    return NextResponse.json({ error: { message: 'Authentication required' } }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: { message: 'Invalid JSON body' } }, { status: 400 });
  }

  const displayName =
    typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : undefined;
  const semesterNum =
    typeof body.semester === 'number' && body.semester >= 1 && body.semester <= 8
      ? Math.round(body.semester)
      : undefined;
  const style =
    typeof body.studyStyle === 'string' ? body.studyStyle.trim().slice(0, 40) : undefined;

  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (displayName) updatePayload.display_name = displayName;
  if (semesterNum) {
    updatePayload.semester = `Semester ${semesterNum}`;
    updatePayload.year = `Year ${Math.ceil(semesterNum / 2)}`;
    updatePayload.completed_onboarding = true;
  }
  if (style) {
    updatePayload.preferences = { studyStyle: style };
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: user.id, ...updatePayload }, { onConflict: 'id' })
    .select('id, display_name, year, semester, preferences, completed_onboarding')
    .single();

  if (error) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }

  return NextResponse.json({
    supabaseConfigured: true,
    profile: data,
  });
}
