import DashboardClient from "@/components/admin/DashboardClient";

export default function AdminDashboard() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl">Resumen</h1>
      </div>
      <DashboardClient />
    </div>
  );
}
