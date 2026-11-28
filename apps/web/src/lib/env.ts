// One place that reads required environment variables. Callers pass the value
// read with a literal `process.env.NAME`: Next only inlines NEXT_PUBLIC_* into
// the browser bundle when the access is written out in full, never via env[name].
export function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy apps/web/.env.example to apps/web/.env.local and fill it in (or open /demo, which needs no setup).`,
    );
  }
  return value;
}

// Public client-safe Supabase / Google OAuth fallbacks for the LAVIEM deployment
// when NEXT_PUBLIC_* variables are not manually configured in Vercel Project Settings.
// (Anon keys are intentionally public and protected by Supabase Row Level Security.)
const DEFAULT_PUBLIC_SUPABASE_URL = "https://gzecjsqnehgrvkgnznec.supabase.co";
const DEFAULT_PUBLIC_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd6ZWNqc3FuZWhncnZrZ256bmVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI4MTUxOTAsImV4cCI6MjEwODM5MTE5MH0.ADlTHsMLa8pVVSL7c8zhD6nUpX_wCRvpYFSYBgRf8CE";
const DEFAULT_PUBLIC_GOOGLE_WEB_CLIENT_ID =
  "338000412218-8s7c6pm30gu2t2olitifjk7554s8a2bp.apps.googleusercontent.com";

export function supabaseEnv() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || DEFAULT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || DEFAULT_PUBLIC_SUPABASE_ANON_KEY,
  };
}

export function googleWebClientId() {
  return process.env.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || DEFAULT_PUBLIC_GOOGLE_WEB_CLIENT_ID;
}
