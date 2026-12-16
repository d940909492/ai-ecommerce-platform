import { Suspense } from "react";
import ProductsView from "../../components/ProductsView";

export default function ProductsPage() {
  return (
    <Suspense fallback={<p className="p-10 text-sm text-muted">Loading…</p>}>
      <ProductsView />
    </Suspense>
  );
}