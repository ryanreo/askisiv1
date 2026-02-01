-- RESET DATABASE (Drop all tables to start fresh)
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS daily_progress CASCADE;
DROP TABLE IF EXISTS workout_exercises CASCADE;
DROP TABLE IF EXISTS workout_logs CASCADE;
DROP TABLE IF EXISTS diet_items CASCADE;
DROP TABLE IF EXISTS diet_logs CASCADE;
DROP TABLE IF EXISTS goals CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Enable Row Level Security
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;

-- 1. PROFILES (Matches UserContext)
create table profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text,
  first_name text,
  last_name text,
  gender text check (gender in ('male', 'female', 'non_binary')),
  age integer,
  height numeric, -- in cm
  weight numeric, -- in kg
  username text unique,
  public_profile boolean default true,
  theme_preference text default 'light', -- 'light' or 'dark'
  coach_personality text default 'motivating', -- 'motivating', 'drill_sergeant', 'friend', 'analytical', 'stoic'
  is_premium boolean default false, -- Premium subscription status
  ai_insights_today integer default 0, -- Track AI insights used today (free users: max 1/day)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 1.5 PAYMENTS (M-Pesa transactions)
create table payments (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  
  -- M-Pesa transaction details
  merchant_request_id text,
  checkout_request_id text,
  phone_number text not null,
  amount numeric(10, 2) not null,
  mpesa_receipt_number text,
  transaction_date timestamptz,
  
  -- Payment status
  status text not null default 'pending', -- pending, completed, failed, cancelled
  result_code integer,
  result_desc text,
  
  -- Plan details
  plan_type text, -- monthly, yearly
  
  -- Metadata
  created_at timestamptz default timezone('utc'::text, now()) not null,
  updated_at timestamptz default timezone('utc'::text, now()) not null
);

-- 2. GOALS
create table goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  primary_goal text, -- e.g., "Build Muscle Mass", "Lose Body Fat"
  target_description text, -- Detailed description if needed
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. DIET LOGS (Stores the chat interaction)
create table diet_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  log_text text not null, -- "3 eggs and milk"
  image_url text,
  ai_advice text,
  next_meal_suggestion text,
  context_detected text, -- 'pre-workout', 'post-workout'
  total_calories integer,
  total_protein integer,
  total_carbs integer,
  total_fats integer,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. DIET ITEMS (Itemized breakdown from Diet Logs)
create table diet_items (
  id uuid default gen_random_uuid() primary key,
  diet_log_id uuid references diet_logs(id) on delete cascade not null,
  item_name text not null, -- "Chicken Breast"
  qty text, -- "3"
  calories integer,
  protein integer,
  carbs integer,
  fats integer
);

-- 5. WORKOUT LOGS (Stores the chat interaction)
create table workout_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  log_text text not null, -- "Bench 5x5 100kg"
  ai_feedback text,
  total_volume_kg integer,
  intensity_rating text, -- "High", "Moderate"
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. WORKOUT EXERCISES (Structured data from Workout Logs)
create table workout_exercises (
  id uuid default gen_random_uuid() primary key,
  workout_log_id uuid references workout_logs(id) on delete cascade not null,
  exercise_name text not null, -- "Bench Press"
  sets integer,
  reps integer,
  weight_kg numeric,
  duration_mins integer, -- For cardio
  volume_kg integer, -- Calculated volume
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. DAILY PROGRESS (For Trend Analysis)
create table daily_progress (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  date date not null default CURRENT_DATE,
  total_calories_intake integer default 0,
  total_protein_intake integer default 0,
  total_volume_lifted integer default 0,
  weight_body_lbs numeric,
  mood_rating integer,
  unique(user_id, date) -- One record per user per day
);

-- RLS POLICIES (Security)
alter table profiles enable row level security;
alter table payments enable row level security;
alter table goals enable row level security;
alter table diet_logs enable row level security;
alter table diet_items enable row level security;
alter table workout_logs enable row level security;
alter table workout_exercises enable row level security;
alter table daily_progress enable row level security;

-- Policy: Users can only see/edit their own data
create policy "Public profiles are viewable by everyone." on profiles for select using ( true );
create policy "Users can insert their own profile." on profiles for insert with check ( auth.uid() = id );
create policy "Users can update own profile." on profiles for update using ( auth.uid() = id );

create policy "Users can see own goals." on goals for select using ( auth.uid() = user_id );
create policy "Users can insert own goals." on goals for insert with check ( auth.uid() = user_id );

-- Generic policy for logs
create policy "Users can see own diet logs." on diet_logs for select using ( auth.uid() = user_id );
create policy "Users can insert own diet logs." on diet_logs for insert with check ( auth.uid() = user_id );

-- Workout Logs policies
create policy "Users can see own workout logs." on workout_logs for select using ( auth.uid() = user_id );
create policy "Users can insert own workout logs." on workout_logs for insert with check ( auth.uid() = user_id );

-- Workout Exercises policies (indirectly linked via workout_log but we'll simplify for now to allow insert if user owns the log? No, easier to just rely on user_id if we added it, but we didn't add user_id to workout_exercises table. 
-- Wait, workout_exercises only links to workout_log_id. 
-- For INSERT, we can check if the workout_log belongs to the user? 
-- Or simpler: just allow authenticated users to insert for now, or check via join.
-- Supabase RLS with Joins:
-- using ( exists ( select 1 from workout_logs where id = workout_log_id and user_id = auth.uid() ) )

create policy "Users can see own workout exercises." on workout_exercises for select using (
  exists ( select 1 from workout_logs where id = workout_log_id and user_id = auth.uid() )
);

create policy "Users can insert own workout exercises." on workout_exercises for insert with check (
   exists ( select 1 from workout_logs where id = workout_log_id and user_id = auth.uid() )
);

-- Diet Items policies
create policy "Users can see own diet items." on diet_items for select using (
  exists ( select 1 from diet_logs where id = diet_log_id and user_id = auth.uid() )
);

create policy "Users can insert own diet items." on diet_items for insert with check (
  exists ( select 1 from diet_logs where id = diet_log_id and user_id = auth.uid() )
);

-- Daily Progress policies
create policy "Users can see own progress." on daily_progress for select using ( auth.uid() = user_id );
create policy "Users can insert own progress." on daily_progress for insert with check ( auth.uid() = user_id );
create policy "Users can update own progress." on daily_progress for update using ( auth.uid() = user_id );

-- Goals update policy
create policy "Users can update own goals." on goals for update using ( auth.uid() = user_id );

-- TRIGGER: Create Profile on Signup
-- This ensures a row exists in 'profiles' whenever a new user signs up in 'auth.users'
-- and copies user metadata (first_name, last_name, username) from auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (
    id, 
    email,
    first_name,
    last_name,
    username
  )
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'last_name',
    COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Payments RLS Policies
create policy "Users can view own payments" on payments for select using ( auth.uid() = user_id );
create policy "Users can insert own payments" on payments for insert with check ( auth.uid() = user_id );
create policy "Service role can update payments" on payments for update using ( true ); -- M-Pesa callback needs this
