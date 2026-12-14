import { createSessionClient } from "@/lib/supabase";
import { Star } from "@/app/components/marks";
import { PricingEditor } from "./editor";

export default async function PricingPage() {
  const session = await createSessionClient();
  const [tiers, pricing] = await Promise.all([
    session.from("rental_tiers").select("min_months, discount_percent").order("min_months"),
    session.from("rental_pricing").select("round_to_cents, round_mode, round_apply").eq("id", 1).single(),
  ]);
  if (!pricing.data || !tiers.data) throw new Error("The rental pricing is unavailable");
  return (
    <main>
      <h1 className="display">Rental pricing<Star /></h1>
      <PricingEditor tiers={tiers.data} roundToCents={pricing.data.round_to_cents} roundMode={pricing.data.round_mode} roundApply={pricing.data.round_apply} />
    </main>
  );
}
