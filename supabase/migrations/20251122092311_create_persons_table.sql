/*
  # Create persons table for photo app

  1. New Tables
    - `persons`
      - `id` (uuid, primary key) - Unique identifier for each person
      - `name` (text) - Person's name
      - `photo_url` (text) - URL of the person's photo
      - `created_at` (timestamptz) - Timestamp when record was created
      - `user_id` (uuid) - Reference to auth.users for multi-user support
  
  2. Security
    - Enable RLS on `persons` table
    - Add policy for authenticated users to read their own data
    - Add policy for authenticated users to insert their own data
    - Add policy for authenticated users to update their own data
    - Add policy for authenticated users to delete their own data
*/

CREATE TABLE IF NOT EXISTS persons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  photo_url text NOT NULL,
  created_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE persons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own persons"
  ON persons
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own persons"
  ON persons
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own persons"
  ON persons
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own persons"
  ON persons
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);