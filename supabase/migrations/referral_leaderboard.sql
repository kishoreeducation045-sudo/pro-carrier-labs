-- Referral Codes & Leaderboard Tables for ProCareerLabs
-- Run this in Supabase Dashboard -> SQL Editor

create table if not exists public.referral_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  owner_email text unique not null,
  owner_name text not null,
  owner_phone text default '',
  referrals_count integer not null default 0,
  commission_paid_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_referral_codes_count on public.referral_codes (referrals_count desc, created_at asc);
create index if not exists idx_referral_codes_code on public.referral_codes (code);

create table if not exists public.referral_usages (
  id uuid primary key default gen_random_uuid(),
  referral_code text not null,
  referrer_email text,
  buyer_email text not null,
  buyer_name text not null,
  buyer_phone text default '',
  course_id text not null,
  course_title text default '',
  original_price integer not null,
  discounted_price integer not null,
  commission_inr integer not null default 20,
  payment_id text unique,
  created_at timestamptz not null default now()
);

create index if not exists idx_referral_usages_code on public.referral_usages (referral_code);
create index if not exists idx_referral_usages_buyer on public.referral_usages (buyer_email, course_id);

alter table public.referral_codes enable row level security;
alter table public.referral_usages enable row level security;
