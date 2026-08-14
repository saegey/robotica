import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "PVR Assistant", description: "Public Vinyl Radio operations agent" };
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
