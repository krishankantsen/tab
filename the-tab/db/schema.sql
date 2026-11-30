CREATE TABLE IF NOT EXISTS tab_accounts (
  owner_id text PRIMARY KEY,
  state jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS tab_reminders (
  owner_id text NOT NULL,
  id text NOT NULL,
  email text NOT NULL,
  label text NOT NULL,
  due_on date NOT NULL,
  sent_at timestamptz,
  PRIMARY KEY (owner_id,id)
);
CREATE INDEX IF NOT EXISTS tab_reminders_due ON tab_reminders(due_on) WHERE sent_at IS NULL;