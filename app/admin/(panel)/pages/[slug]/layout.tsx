import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function EditorLayout({ children }: { children: React.ReactNode }) {
  return <>
    <Link href="/admin/pages" className="back"><ArrowLeft size={17} /> Pages</Link>
    {children}
  </>;
}
