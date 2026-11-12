-- Private auth tables: row security for a non-superuser app role.
-- The local Docker user is a superuser, and PostgreSQL superusers bypass RLS.
-- This migration does not change that connection. It prepares `commucircle_app`
-- (NOLOGIN, NOBYPASSRLS) so production can switch DATABASE_URL to it later.
-- Until that switch, the API's existing account checks remain the access control.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'commucircle_app') THEN
    CREATE ROLE commucircle_app
      NOLOGIN
      NOSUPERUSER
      NOBYPASSRLS
      NOCREATEDB
      NOCREATEROLE;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO commucircle_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO commucircle_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO commucircle_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO commucircle_app;

REVOKE ALL ON TABLE
  sessions,
  refresh_tokens,
  verification_challenges,
  trusted_devices,
  security_events,
  push_devices
FROM PUBLIC;

-- Enabled, not FORCEd: the table owner used by this API keeps working.
-- `commucircle_app` does not bypass these policies. FORCE is a deploy step
-- after DATABASE_URL uses that non-owner role inside a transaction that sets
-- app.account_id. Forcing it now would lock the current owner out.
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE trusted_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_devices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sessions_account ON sessions;
CREATE POLICY sessions_account ON sessions
  TO commucircle_app
  USING (account_id::text = current_setting('app.account_id', true))
  WITH CHECK (account_id::text = current_setting('app.account_id', true));

DROP POLICY IF EXISTS refresh_tokens_account ON refresh_tokens;
CREATE POLICY refresh_tokens_account ON refresh_tokens
  TO commucircle_app
  USING (
    EXISTS (
      SELECT 1 FROM sessions s
      WHERE s.id = refresh_tokens.session_id
        AND s.account_id::text = current_setting('app.account_id', true)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sessions s
      WHERE s.id = refresh_tokens.session_id
        AND s.account_id::text = current_setting('app.account_id', true)
    )
  );

DROP POLICY IF EXISTS verification_challenges_account ON verification_challenges;
CREATE POLICY verification_challenges_account ON verification_challenges
  TO commucircle_app
  USING (
    current_setting('app.service', true) = 'on'
    OR account_id::text = current_setting('app.account_id', true)
  )
  WITH CHECK (
    current_setting('app.service', true) = 'on'
    OR account_id::text = current_setting('app.account_id', true)
  );

DROP POLICY IF EXISTS trusted_devices_account ON trusted_devices;
CREATE POLICY trusted_devices_account ON trusted_devices
  TO commucircle_app
  USING (account_id::text = current_setting('app.account_id', true))
  WITH CHECK (account_id::text = current_setting('app.account_id', true));

DROP POLICY IF EXISTS security_events_account ON security_events;
CREATE POLICY security_events_account ON security_events
  TO commucircle_app
  USING (
    current_setting('app.service', true) = 'on'
    OR account_id::text = current_setting('app.account_id', true)
  )
  WITH CHECK (
    current_setting('app.service', true) = 'on'
    OR account_id::text = current_setting('app.account_id', true)
  );

DROP POLICY IF EXISTS push_devices_account ON push_devices;
CREATE POLICY push_devices_account ON push_devices
  TO commucircle_app
  USING (account_id::text = current_setting('app.account_id', true))
  WITH CHECK (account_id::text = current_setting('app.account_id', true));
