-- Demo users are listed on the login screen; people invited by email are not.
ALTER TABLE users ADD COLUMN is_demo boolean NOT NULL DEFAULT false;
-- Until now only the seed could create users.
UPDATE users SET is_demo = true;
