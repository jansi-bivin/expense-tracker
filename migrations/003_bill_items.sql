-- ============================================
-- Bill items: every item read from an uploaded bill (📷 Bill / Read bill),
-- so each category can show what was spent on which item.
-- Run this once in the Supabase SQL Editor.
-- ============================================

CREATE TABLE IF NOT EXISTS bill_items (
  id BIGSERIAL PRIMARY KEY,
  -- The bank payment the bill belongs to
  transaction_id BIGINT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  -- The row the item's money sits in after a split (the payment itself or a split part)
  part_transaction_id BIGINT REFERENCES transactions(id) ON DELETE SET NULL,
  item TEXT NOT NULL,          -- cleaned-up name, e.g. "Carrot", "Atta"
  name TEXT NOT NULL,          -- as printed on the bill
  category TEXT,
  qty NUMERIC(12,3),
  unit TEXT,                   -- kg, g, l, ml, pc
  rate NUMERIC(12,2),          -- price per unit, as printed
  amount NUMERIC(12,2) NOT NULL,
  store TEXT,
  phone_number TEXT,           -- whose payment
  bought_at BIGINT NOT NULL,   -- the payment's sms_date (ms)
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bill_items_bought ON bill_items(bought_at DESC);
CREATE INDEX IF NOT EXISTS idx_bill_items_txn ON bill_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_bill_items_item ON bill_items(item);

-- Same open policy as the other tables
ALTER TABLE bill_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on bill_items" ON bill_items
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Live updates for the Items view
ALTER PUBLICATION supabase_realtime ADD TABLE bill_items;
