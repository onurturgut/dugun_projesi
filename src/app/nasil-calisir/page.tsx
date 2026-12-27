import { permanentRedirect } from "next/navigation";
import { howItWorksHref } from "@/components/marketing/data";

export default function HowItWorksRedirect() {
  permanentRedirect(howItWorksHref);
}
