// Both webhook URLs share one handler that grants each checkout once, whichever Stripe calls.
export { POST } from "@/app/api/webhook/stripe/route";
