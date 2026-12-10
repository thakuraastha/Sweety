CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS readings (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE        NOT NULL,
  slot         VARCHAR(20) NOT NULL
               CHECK (slot IN ('morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner')),
  value        INTEGER     NOT NULL CHECK (value BETWEEN 40 AND 600),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- One reading per slot per day. Since there are only 4 slots,
  -- this also guarantees a maximum of 4 readings per day.
  CONSTRAINT readings_user_date_slot_unique UNIQUE (user_id, reading_date, slot)
);

CREATE INDEX IF NOT EXISTS idx_readings_user_date ON readings (user_id, reading_date);

-- Doctor role: every account is either a patient or a doctor.
-- ADD COLUMN IF NOT EXISTS also upgrades databases created before this column existed.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role VARCHAR(10) NOT NULL DEFAULT 'patient'
  CHECK (role IN ('patient', 'doctor'));

-- Which doctors can view which patients' reports. A patient adds a doctor by email.
CREATE TABLE IF NOT EXISTS doctor_patients (
  doctor_id  INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (doctor_id, patient_id),
  CHECK (doctor_id <> patient_id)
);

CREATE INDEX IF NOT EXISTS idx_doctor_patients_patient ON doctor_patients (patient_id);

-- Written by the daily reminder job (BullMQ worker) for patients with fewer than 4 readings that day.
-- One row per patient per day, so running the job twice doesn't create duplicates.
CREATE TABLE IF NOT EXISTS reminder_logs (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reminder_date  DATE        NOT NULL,
  readings_count INTEGER     NOT NULL,
  missing_slots  TEXT[]      NOT NULL,
  message        TEXT        NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT reminder_logs_user_date_unique UNIQUE (user_id, reminder_date)
);
