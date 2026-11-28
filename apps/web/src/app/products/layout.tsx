import { AppShell } from "@/components/app-nav";
import type { ReactNode } from "react";

export default function ProductsLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
