import type { Metadata } from "next";
import { AdminShell } from "../AdminShell";
import { Approvals } from "../Approvals";

export const metadata: Metadata = { title: "Partner Approvals — Mela Admin" };

export default function PartnerApprovalsPage() {
  return (
    <AdminShell active="partners">
      <Approvals />
    </AdminShell>
  );
}
