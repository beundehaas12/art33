import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Star } from "@/app/components/marks";
import { getCopy } from "@/lib/content";
import { signIn } from "../actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const images = (await getCopy()).en;
  return (
    <main className="admin login" lang="en">
      <section>
        <Link href="/" className="brand"><img src={images.brandLogo} alt={images.wordmark} width="550" height="220" /></Link>
        <form action={signIn}>
          <div className="eyebrow">Gallery admin</div>
          <h1 className="display">Sign in<Star /></h1>
          {error === "1" && <p className="error" role="alert">That email or password was not accepted.</p>}
          {error === "owner" && <p className="error" role="alert">This account cannot open the gallery admin.</p>}
          <label>Email<input name="email" type="email" autoComplete="username" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          <button className="pill solid" type="submit">Sign in <ArrowUpRight size={19} /></button>
        </form>
        <Link href="/" className="back"><ArrowLeft size={17} /> Back to gallery</Link>
      </section>
      <img className="studio" src={images.workshopPhoto} alt="" />
    </main>
  );
}
