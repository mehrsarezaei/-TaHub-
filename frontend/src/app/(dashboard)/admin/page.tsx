import { Suspense } from "react";
import Loading from "@/app/loading";
import View from "@/components/admin/admin-view";

// The session gate waits for client-side authentication.
export const instant = false;

export default function Page() {
  return <Suspense fallback={<Loading />}><View /></Suspense>;
}
