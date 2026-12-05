"use client";

import { Book, Phone, Shield, Target } from "@/components/icons";
import { useAdmin, type ResourceType } from "@/lib/admin";

const icons: Record<ResourceType, typeof Phone> = { Hotline: Phone, Guide: Book, Service: Target, "Digital Safety": Shield };

export function PublishedResources() {
  const { resources } = useAdmin();
  const visible = resources.filter((r) => r.visible);
  if (!visible.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">Hotlines &amp; Guides</h2>
      <p className="mt-1 text-[13px] text-muted">Maintained by the Mela team. Preview data — confirm numbers with the operating organization before relying on them.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((r) => {
          const Icon = icons[r.type];
          return (
            <li key={r.id} className="flex gap-3 rounded-xl border border-lilac-200 bg-white p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lilac-200 text-plum-800"><Icon width={15} height={15} /></span>
              <span>
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-plum-800">{r.type}</span>
                <span className="block font-semibold">{r.title}</span>
                <span className="block text-[12px] text-muted">{r.description}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
