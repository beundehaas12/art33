import { notFound, redirect } from "next/navigation";
import { getWork } from "@/lib/catalogue";
import { Checkout } from "@/app/components/checkout";
import "../checkout.css";

export const metadata = { title: "Checkout · ART33", robots: { index: false, follow: false } };

export default async function CheckoutPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ choice?: string; months?: string }>;
}) {
  const work = await getWork((await params).slug);
  if (!work) notFound();
  const { choice, months } = await searchParams;
  if (work.status !== "available" || (choice !== "buy" && choice !== "rent") ||
    (choice === "rent" && (typeof months !== "string" || !/^[1-9]\d{0,2}$/.test(months)))) {
    redirect("/work/" + work.slug);
  }
  return <Checkout key={work.slug + choice} work={work} choice={choice} initialMonths={Number(months || 1)} />;
}
