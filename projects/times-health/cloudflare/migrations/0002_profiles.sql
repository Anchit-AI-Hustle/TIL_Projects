-- Profile metadata only for the PIN-only preview account.
-- Do not store diagnoses, medications, clinical records, biometrics or third-party health tokens here.
CREATE TABLE IF NOT EXISTS profiles (
  phone_key TEXT PRIMARY KEY REFERENCES accounts(phone_key) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en','hi')),
  activity_level TEXT NOT NULL CHECK (activity_level IN ('low','moderate','active','very_active')),
  goals_json TEXT NOT NULL DEFAULT '[]',
  activities_json TEXT NOT NULL DEFAULT '[]',
  unit_system TEXT NOT NULL CHECK (unit_system IN ('metric','imperial')),
  onboarding_complete INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_complete IN (0,1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
