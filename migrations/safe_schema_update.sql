-- Safe migration to add new columns if they don't exist
-- Run this in the Supabase SQL Editor

-- 1. Add coach_personality to profiles
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'coach_personality') THEN
        ALTER TABLE profiles ADD COLUMN coach_personality text DEFAULT 'motivating'; -- 'motivating', 'drill_sergeant', 'friend', 'analytical', 'stoic'
    END IF;
END $$;

-- 2. Add total_calories/protein/etc columns to diet_logs (if missing from older schema versions)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'diet_logs' AND column_name = 'total_calories') THEN
        ALTER TABLE diet_logs ADD COLUMN total_calories integer;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'diet_logs' AND column_name = 'total_protein') THEN
        ALTER TABLE diet_logs ADD COLUMN total_protein integer;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'diet_logs' AND column_name = 'total_carbs') THEN
        ALTER TABLE diet_logs ADD COLUMN total_carbs integer;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'diet_logs' AND column_name = 'total_fats') THEN
        ALTER TABLE diet_logs ADD COLUMN total_fats integer;
    END IF;
END $$;

-- 3. Add context_detected to diet_logs (if missing)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'diet_logs' AND column_name = 'context_detected') THEN
        ALTER TABLE diet_logs ADD COLUMN context_detected text;
    END IF;
END $$;
