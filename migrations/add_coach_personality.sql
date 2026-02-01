
-- Add coach_personality column to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS coach_personality text DEFAULT 'motivating'; -- Options: 'motivating', 'drill_sergeant', 'empathetic', 'analytical', 'stoic'
