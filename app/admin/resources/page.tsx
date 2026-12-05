import type { Metadata } from "next";
import { AdminShell } from "../AdminShell";
import { ManageResources } from "../ManageResources";

export const metadata: Metadata = { title: "Manage Resources — Mela Admin" };

export default function ManageResourcesPage() {
  return (
    <AdminShell active="resources">
      <ManageResources />
    </AdminShell>
  );
}
