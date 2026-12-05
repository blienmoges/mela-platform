"use client";

import { useState } from "react";
import { ChevronDown, Plus } from "@/components/icons";
import { btn } from "@/components/ui";
import { resourceTypes, useAdmin, type ResourceType } from "@/lib/admin";

export function ManageResources() {
  const { resources, addResource, toggleResource } = useAdmin();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ResourceType>("Hotline");
  const [description, setDescription] = useState("");
  const [added, setAdded] = useState(false);
  const field = "mt-1.5 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2.5 text-[13px] focus:border-plum-600 focus:outline-none";

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-6 px-6 py-10 lg:grid-cols-[1.7fr_1fr]">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Manage Public Resources</h1>
        <p className="mt-1 text-[13px] text-muted">Keep emergency hotlines and survivor guides accurate on the public Resources page.</p>
        <div className="mt-6 overflow-hidden rounded-2xl border border-lilac-200 bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-lilac-100 text-[11px] text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Resource Title</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Visibility</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lilac-200">
              {resources.map((r) => (
                <tr key={r.id} className={r.visible ? undefined : "bg-lilac-50/60"}>
                  <td className="px-4 py-3">
                    <span className="block font-semibold">{r.title}</span>
                    <span className="block text-[12px] text-muted">{r.description}</span>
                  </td>
                  <td className="px-4 py-3">{r.type}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${r.visible ? "bg-emerald-50 text-emerald-700" : "bg-lilac-200 text-muted"}`}>{r.visible ? "Published" : "Hidden"}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => toggleResource(r.id)} className="rounded-md border border-lilac-200 px-3 py-1.5 text-[12px] font-medium hover:border-plum-600">{r.visible ? "Hide" : "Publish"}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-muted">Verify every hotline number with the operating organization before publishing.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || !description.trim()) return;
          addResource({ title: title.trim(), type, description: description.trim() });
          setTitle("");
          setDescription("");
          setAdded(true);
        }}
        className="rounded-2xl border border-lilac-200 bg-white p-6"
      >
        <h2 className="font-semibold">Add New Resource</h2>
        <label className="mt-4 block text-[12px] font-semibold">
          Title
          <input value={title} onChange={(e) => { setTitle(e.target.value); setAdded(false); }} placeholder="e.g., Regional Legal Hotline" className={field} required />
        </label>
        <label className="mt-4 block text-[12px] font-semibold">
          Type
          <span className="relative block">
            <select value={type} onChange={(e) => setType(e.target.value as ResourceType)} className={`${field} appearance-none pr-8`}>
              {resourceTypes.map((t) => <option key={t}>{t}</option>)}
            </select>
            <ChevronDown width={14} height={14} className="pointer-events-none absolute right-2.5 top-1/2 mt-[3px] -translate-y-1/2 text-muted" />
          </span>
        </label>
        <label className="mt-4 block text-[12px] font-semibold">
          Short Description
          <textarea value={description} onChange={(e) => { setDescription(e.target.value); setAdded(false); }} rows={3} placeholder="Brief summary shown to visitors..." className={field} required />
        </label>
        <button type="submit" className={`${btn.primary} mt-4 w-full`}><Plus width={14} height={14} /> Publish Resource</button>
        {added && <p role="status" className="mt-2 text-[12px] text-emerald-700">Published to the public Resources page.</p>}
      </form>
    </div>
  );
}
