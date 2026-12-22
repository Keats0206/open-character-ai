// Credit packs stay hidden until Stripe delivery is confirmed on the live domain. Read at build time.
export const CREDITS_ENABLED = process.env.NEXT_PUBLIC_CREDITS_ENABLED === "true";
