import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PublicBusiness } from "@/lib/business-directory";

export function usePublicBusinesses() {
  return useQuery({
    queryKey: ["public-businesses"],
    queryFn: () => api<PublicBusiness[]>("/businesses"),
  });
}

export function businessCover(business: PublicBusiness) {
  return business.cover_images.find((image) => image.startsWith("/")) || "/marketing/celebration.webp";
}
