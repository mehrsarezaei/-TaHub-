import { dashboardStats, type DashboardStat } from "@/lib/mock/dashboard";

// Keep mock data until a real dashboard endpoint is agreed.
// Use the shared API client for future contracted endpoints.
export async function getDashboardStats(): Promise<DashboardStat[]> {
  return dashboardStats;
}