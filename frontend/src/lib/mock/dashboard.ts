export type DashboardStat = {
  id: number;
  label: "students" | "courses" | "assignments" | "attendance";
  value: string;
};

export const dashboardStats: DashboardStat[] = [
  { id: 1, label: "students", value: "1,248" },
  { id: 2, label: "courses", value: "36" },
  { id: 3, label: "assignments", value: "12" },
  { id: 4, label: "attendance", value: "92%" },
];