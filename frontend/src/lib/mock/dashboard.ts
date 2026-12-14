export type DashboardStat = {
  id: number;
  label: string;
  value: string;
};

export const dashboardStats: DashboardStat[] = [
  { id: 1, label: "Total Students", value: "1,248" },
  { id: 2, label: "Active Courses", value: "36" },
  { id: 3, label: "Assignments Due", value: "12" },
  { id: 4, label: "Avg. Attendance", value: "92%" },
];