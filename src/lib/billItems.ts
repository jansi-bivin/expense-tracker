import { supabase } from "./supabase";

/** One item read from an uploaded bill (table `bill_items`, migrations/003_bill_items.sql). */
export interface BillItemRow {
  id: number;
  transaction_id: number;
  part_transaction_id: number | null;
  item: string;
  name: string;
  category: string | null;
  qty: number | null;
  unit: string | null;
  rate: number | null;
  amount: number;
  store: string | null;
  phone_number: string | null;
  bought_at: number;
}

/** An item as it travels from the bill reader to saving. */
export interface ReadItem {
  name: string; item: string; amount: number; category: string;
  qty: number | null; unit: string | null; rate: number | null;
}

export async function fetchBillItems(): Promise<BillItemRow[]> {
  const { data, error } = await supabase.from("bill_items").select("*").order("bought_at", { ascending: false }).limit(5000);
  if (error) return []; // table not created yet
  return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount), qty: r.qty == null ? null : Number(r.qty), rate: r.rate == null ? null : Number(r.rate) }));
}

/**
 * Saves a bill's items against its payment, each pointing at the row its money sits in
 * (the payment, or one of its split parts). Replaces items saved earlier for the payment.
 */
export async function saveBillItems(
  txn: { id: number; sms_date: number | string; phone_number?: string | null },
  store: string | null,
  groups: { partTxnId: number; category: string; items: ReadItem[] }[],
): Promise<void> {
  const rows = groups.flatMap((g) => g.items.map((it) => ({
    transaction_id: txn.id,
    part_transaction_id: g.partTxnId,
    item: it.item || it.name,
    name: it.name,
    category: g.category,
    qty: it.qty, unit: it.unit, rate: it.rate,
    amount: it.amount,
    store,
    phone_number: txn.phone_number ?? null,
    bought_at: Number(txn.sms_date),
  })));
  if (rows.length === 0) return;
  await supabase.from("bill_items").delete().eq("transaction_id", txn.id);
  const { error } = await supabase.from("bill_items").insert(rows);
  if (error) console.warn("bill_items not saved", error.message);
}

/** "0.66 kg", "2 pc", "1.2 kg"… */
export function fmtQty(qty: number | null, unit: string | null): string {
  if (qty == null) return "";
  const q = Math.round(qty * 1000) / 1000;
  return `${q}${unit ? ` ${unit}` : ""}`;
}
