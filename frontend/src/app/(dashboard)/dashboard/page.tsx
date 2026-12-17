import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboardStats } from "@/services/dashboard";

export default async function DashboardPage() {
  const t = await getTranslations("Dashboard");
  const stats = await getDashboardStats();

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((s) => (
        <Card key={s.id}>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">{t(s.label)}</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{s.value}</CardContent>
        </Card>
      ))}
    </div>
  );
}