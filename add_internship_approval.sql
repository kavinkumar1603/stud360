-- Add advisor approval columns to internships table (idempotent)
ALTER TABLE public.internships
ADD COLUMN IF NOT EXISTS advisor_status text DEFAULT 'PENDING',
ADD COLUMN IF NOT EXISTS advisor_remarks text;

-- Backfill any existing rows with NULL advisor_status to PENDING
UPDATE public.internships
SET advisor_status = 'PENDING'
WHERE advisor_status IS NULL;
