import { Profile } from "@/components/professors";
export const instant = false;
export default async function ProfessorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Profile id={(await params).id} />;
}
