import Store from "@/components/network/Store";
import { SHOP_ITEMS } from "@/lib/network/shop";

export const metadata = { title: "Store" };

export default function StorePage() {
  return <Store items={SHOP_ITEMS} />;
}
