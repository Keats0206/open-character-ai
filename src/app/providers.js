"use client";

import Traffic from "@/components/public/Traffic";
import Link from "next/link";
import { SessionProvider } from "next-auth/react";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

export function Providers({ children }) {
  return (
    <SessionProvider><Traffic/>
      <Theme theme={neutralTheme} mode="dark">
        <LinkProvider component={Link}>{children}</LinkProvider>
      </Theme>
    </SessionProvider>
  );
}
