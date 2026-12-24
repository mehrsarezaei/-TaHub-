"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { courseId } from "@/lib/auth/validation";

type Props = {
  href: "/login" | "/register/student";
  children: ReactNode;
  className: string;
};

function Destination({ href, ...props }: Props) {
  const id = courseId(useSearchParams().get("course"));
  return <Link {...props} href={id ? href + "?course=" + id : href} />;
}

export default function StudentAuthLink(props: Props) {
  return (
    <Suspense fallback={<span className={props.className}>{props.children}</span>}>
      <Destination {...props} />
    </Suspense>
  );
}
