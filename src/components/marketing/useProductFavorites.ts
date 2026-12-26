"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type { ProductFavorite } from "@/lib/models";
import type { ProductCategory } from "@/lib/product-collections";

const queryKey = ["product-favorites"];
const pendingFavoriteKey = "shineqr:pending-favorite";
const previewKey = "shineqr:physical-catalog-preview:favorites";
type Selection = { category: string; product_slug: string };

export function useProductFavorites({ preview = false, enabled = true } = {}) {
  const client = useQueryClient();
  const [local, setLocal] = useState<string[]>([]);
  const query = useQuery({
    queryKey,
    queryFn: () => api<ProductFavorite[]>("/favorites"),
    enabled,
    retry: false,
  });
  const guest = query.error instanceof ApiError && query.error.status === 401;

  useEffect(() => {
    if (!preview || !guest) return;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(previewKey) || "[]");
      if (Array.isArray(saved)) setLocal(saved.filter((id) => typeof id === "string"));
    } catch {
      toast.error("Önizleme favorileri okunamadı.");
    }
  }, [preview, guest]);

  const mutation = useMutation({
    mutationFn: async ({ selection, addOnly }: { selection: Selection; addOnly: boolean }) => {
      const key = `${selection.category}:${selection.product_slug}`;
      if (!addOnly && query.data?.some((item) => item.product_key === key)) {
        await api("/favorites", {
          method: "DELETE",
          body: JSON.stringify({ product_key: key }),
        });
        return null;
      }
      return api<ProductFavorite>("/favorites", {
        method: "POST",
        body: JSON.stringify(selection),
      });
    },
    onSuccess: (saved, { selection, addOnly }) => {
      const key = `${selection.category}:${selection.product_slug}`;
      client.setQueryData<ProductFavorite[]>(queryKey, (items = []) => {
        const remaining = items.filter((item) => item.product_key !== key);
        return saved ? [saved, ...remaining] : remaining;
      });
      if (addOnly) {
        window.history.replaceState(null, "", "/favoriler");
        sessionStorage.removeItem(pendingFavoriteKey);
      }
    },
    onError: (error, { selection }) => {
      if (error instanceof ApiError && error.status === 401) {
        try {
          sessionStorage.setItem(pendingFavoriteKey, JSON.stringify(selection));
          window.location.assign("/auth?returnTo=%2Ffavoriler%3Fresume%3D1");
        } catch {
          toast.error("Favori seçimi saklanamadı. Tarayıcı depolama iznini kontrol edin.");
        }
        return;
      }
      toast.error(error.message || "Favori güncellenemedi.");
    },
  });

  function has(category: ProductCategory, slug: string) {
    if (preview && guest) return local.includes(slug);
    return !guest && Boolean(query.data?.some((item) => item.product_key === `${category}:${slug}`));
  }

  function toggle(category: string, slug: string) {
    if (mutation.isPending) return;
    if (preview && guest) {
      const next = local.includes(slug) ? local.filter((id) => id !== slug) : [...local, slug];
      try {
        localStorage.setItem(previewKey, JSON.stringify(next));
        setLocal(next);
      } catch {
        toast.error("Önizleme favorisi kaydedilemedi.");
      }
      return;
    }
    mutation.mutate({ selection: { category, product_slug: slug }, addOnly: false });
  }

  function resume() {
    try {
      const pending = sessionStorage.getItem(pendingFavoriteKey);
      if (pending) mutation.mutate({ selection: JSON.parse(pending), addOnly: true });
      else window.history.replaceState(null, "", "/favoriler");
    } catch {
      toast.error("Favori seçimi okunamadı.");
    }
  }

  return { query, guest, has, toggle, resume, pending: query.isLoading || mutation.isPending, error: mutation.error };
}
