-- Google's permanent account id. Empty for demo users and for invited people who have not signed in.
ALTER TABLE users ADD COLUMN google_sub text UNIQUE;
