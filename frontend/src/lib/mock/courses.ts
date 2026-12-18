// Display-only fixtures. Never use these IDs or values for real API requests.
export const demoTerm = "1405-1";

export const demoCourses = [
  { id: "demo-1", code: "CS101", title: "algorithm" },
  { id: "demo-2", code: "CS102", title: "database" },
  { id: "demo-3", code: "CS103", title: "networks" },
] as const;

export const demoOfferings = [
  { id: "demo-1", course: demoCourses[0], professor: "professorOne", enrollmentOpen: true },
  { id: "demo-2", course: demoCourses[1], professor: "professorTwo", enrollmentOpen: false },
] as const;
