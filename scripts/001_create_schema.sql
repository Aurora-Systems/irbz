-- IRBZ Consultant Management System - Database Schema
-- Step 1: Create all tables first, then add RLS policies

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text unique not null,
  phone text,
  role text not null default 'consultant' check (role in ('admin', 'consultant')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

-- 2. Visit Outcomes
create table if not exists public.visit_outcomes (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

-- 3. Clients table
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_person text,
  phone text,
  email text,
  address text,
  industry text,
  status text not null default 'new' check (status in ('new', 'contacted', 'visited', 'engaged', 'in_progress', 'completed', 'lost')),
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Client Assignments
create table if not exists public.client_assignments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  consultant_id uuid not null references auth.users(id) on delete cascade,
  assigned_by uuid references auth.users(id),
  assigned_at timestamptz not null default now(),
  is_active boolean not null default true
);

-- 5. Visits table
create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  consultant_id uuid not null references auth.users(id),
  visit_date timestamptz not null,
  visit_type text not null check (visit_type in ('in_person', 'phone_call', 'virtual', 'email_followup')),
  outcome_id uuid references public.visit_outcomes(id),
  notes text,
  document_url text,
  is_flagged boolean not null default false,
  flag_reason text,
  flag_resolved boolean not null default false,
  flag_resolved_by uuid references auth.users(id),
  flag_resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Client Status History
create table if not exists public.client_status_history (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  changed_by uuid references auth.users(id),
  previous_status text,
  new_status text not null,
  changed_at timestamptz not null default now(),
  note text
);

-- 7. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('flag_raised', 'client_assigned', 'clash_warning', 'request_access')),
  message text not null,
  reference_id uuid,
  reference_type text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
