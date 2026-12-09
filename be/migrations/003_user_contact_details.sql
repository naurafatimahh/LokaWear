-- Add optional contact details to user profiles.
ALTER TABLE users
  ADD COLUMN phone VARCHAR(30) NULL,
  ADD COLUMN city VARCHAR(100) NULL;
