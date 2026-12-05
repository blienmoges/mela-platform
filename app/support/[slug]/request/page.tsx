import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SimpleFooter } from "@/components/SiteFooter";
import { getInstitution, institutions } from "@/lib/institutions";
import { RequestFlow } from "./RequestFlow";

export function generateStaticParams() {
  return institutions.map((i) => ({ slug: i.slug }));
}

export const metadata = { title: "Request Assistance — Mela" };

export default async function RequestPage({ params }: PageProps<"/support/[slug]/request">) {
  const { slug } = await params;
  const inst = getInstitution(slug);
  if (!inst) notFound();
  const { name, category, coverage, status, region } = inst;

  return (
    <>
      <SiteHeader active="support" />
      <main className="flex-1 bg-lilac-50">
        <div className="px-6 py-10">
          <RequestFlow inst={{ slug, name, category, coverage, status, region }} />
        </div>
      </main>
      <SimpleFooter />
    </>
  );
}
