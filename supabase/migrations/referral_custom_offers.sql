-- Optional custom discount, commission, and admin-only offer notes for referral codes
-- Run this in Supabase Dashboard -> SQL Editor

alter table public.referral_codes
  add column if not exists discount_inr integer,
  add column if not exists commission_inr integer,
  add column if not exists max_uses integer,
  add column if not exists offer_note text not null default '';

alter table public.referral_usages
  add column if not exists offer_note text not null default '';
