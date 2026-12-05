"use client";

import { useState } from "react";
import { btn } from "@/components/ui";
import { contactMethods, contactTimes } from "@/lib/report";
import { useReferrals, type Referral } from "@/lib/referrals";

export function ContactEditor({ r, onDone }: { r: Referral; onDone: () => void }) {
  const { patch } = useReferrals();
  const [method, setMethod] = useState(contactMethods.includes(r.contact.method) ? r.contact.method : contactMethods[0]);
  const [phone, setPhone] = useState(r.contact.phone);
  const [time, setTime] = useState(r.contact.time);
  const field = "mt-1 w-full rounded-md border border-lilac-200 bg-lilac-50 px-3 py-2 text-[12px] focus:border-plum-600 focus:outline-none";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        patch(r.ref, (x) => ({ ...x, contact: { method, phone: phone.trim(), time } }));
        onDone();
      }}
      className="mt-4 space-y-3 rounded-xl border border-lilac-200 bg-lilac-50 p-4"
    >
      <label className="block text-[11px] font-semibold">
        Preferred contact method
        <select value={method} onChange={(e) => setMethod(e.target.value)} className={field}>
          {contactMethods.map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      <label className="block text-[11px] font-semibold">
        Safe phone number (optional)
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+251 9XX XXX XXX" className={field} />
      </label>
      <label className="block text-[11px] font-semibold">
        Best time to reach you
        <select value={time} onChange={(e) => setTime(e.target.value)} className={field}>
          {contactTimes.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <div className="flex gap-2">
        <button type="submit" className={`${btn.primary} px-4 py-2 text-[12px]`}>Save contact</button>
        <button type="button" onClick={onDone} className={`${btn.ghost} px-3 py-2 text-[12px]`}>Cancel</button>
      </div>
    </form>
  );
}
