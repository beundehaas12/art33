import type { Metadata } from "next";
import { LanguageProvider } from "../components/language";
import "./admin.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Admin",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <LanguageProvider initial="en">{children}</LanguageProvider>;
}
