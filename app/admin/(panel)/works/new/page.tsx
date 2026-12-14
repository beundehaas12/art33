import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { WorkForm } from "../form";

export default function NewWorkPage() {
  return (
    <main className="work-page admin-work">
      <Link href="/admin" className="back"><ArrowLeft size={17} /> Works</Link>
      <h1 className="display">New work</h1>
      <WorkForm />
    </main>
  );
}
