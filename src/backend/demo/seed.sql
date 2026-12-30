-- Demo users with fixed ids. Safe to run twice. La Suite: demo/management/commands/create_demo.py
INSERT INTO users (id, name, email, is_demo) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Alice', 'alice@example.com', true),
  ('00000000-0000-4000-8000-000000000002', 'Bob',   'bob@example.com', true),
  ('00000000-0000-4000-8000-000000000003', 'Carol', 'carol@example.com', true)
ON CONFLICT DO NOTHING;
