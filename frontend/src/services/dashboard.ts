import { dashboardStats, type DashboardStat } from "@/lib/mock/dashboard";

// Mock for now. When the backend is ready, only this file changes:
// const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/dashboard/stats`);
// return res.json() as Promise<DashboardStat[]>;
export async function getDashboardStats(): Promise<DashboardStat[]> {
  return dashboardStats;
}