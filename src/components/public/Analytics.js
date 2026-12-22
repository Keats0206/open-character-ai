import Script from "next/script";
import { GA_ID } from "@/lib/ga";

// Loads gtag.js. Configuration and events live in src/lib/ga.js.
export default function Analytics() {
  if (!GA_ID) return null;
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />;
}
