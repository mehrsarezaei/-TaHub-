import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Topbar() {
  return (
    <header className="flex h-14 items-center justify-between border-b bg-background px-4">
      <h1 className="text-sm font-medium">Dashboard</h1>
      <Button asChild variant="outline" size="sm">
        <Link href="/login">Log out</Link>
      </Button>
    </header>
  );
}