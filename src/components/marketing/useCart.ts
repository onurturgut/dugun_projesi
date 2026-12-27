"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { CartItem } from "@/lib/models";

const queryKey = ["customer-cart"];

async function loadCart(resume: boolean) {
  const requestId = resume && new URLSearchParams(window.location.search).get("resume");
  if (requestId) {
    const key = `shineqr:cart:${requestId}`;
    const body = sessionStorage.getItem(key);
    if (!body) throw new Error("Form bilgileri bulunamadı. Ürünü yeniden seçin.");
    await api("/cart", { method: "POST", body });
    window.history.replaceState(null, "", "/sepet");
    sessionStorage.removeItem(key);
  }
  return api<CartItem[]>("/cart");
}

export function useCart({ resume = false } = {}) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: () => loadCart(resume),
    retry: false,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/cart/${id}`, { method: "DELETE" }),
    onSuccess: async (_, id) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData<CartItem[]>(queryKey, items => items?.filter(item => item.id !== id));
    },
  });
  const guest = query.error instanceof ApiError && query.error.status === 401;
  const items = query.data ?? [];
  const total = items.reduce((sum, item) =>
    sum + (item.product_category === "qr-wedding-paketleri" ? item.package_snapshot.gross_cents : 0), 0);
  const hasQuoteOnlyItem = items.some(item => item.product_category === "fiziksel-davetiyeler");
  return { query, items, guest, total, hasQuoteOnlyItem, remove };
}
