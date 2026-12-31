import type { Metadata } from "next";
import { AdminCsvImporter } from "@/components/AdminCsvImporter";

export const metadata: Metadata = {
  title: "Admin CSV Import",
};

export default function AdminCsvPage() {
  return <AdminCsvImporter />;
}
