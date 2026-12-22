import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export const courseAction = "inline-flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-[#305FD0] px-5 py-2 font-bold text-white hover:bg-[#244EA9] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#356AE6] motion-safe:transition-colors";

export const courseField = "min-h-13 w-full min-w-0 rounded-xl border-2 border-[#D8E1E8] bg-white px-4 text-[#24384D] placeholder:text-[#637587] focus-visible:border-[#356AE6] focus-visible:ring-4 focus-visible:ring-[#356AE6]/10 focus-visible:outline-none aria-invalid:border-red-600";

type Props = {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  meta?: ReactNode;
  id?: string;
};

export function CoursePanel({ title, icon: Icon, meta, children, id }: Props) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className="scroll-mt-4 auth-enter auth-delay-1 relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-2xl sm:rounded-[1.75rem] border border-[#CBD7E3] bg-white p-4 sm:gap-5 text-[#24384D] shadow-[0_24px_70px_-35px_rgba(36,56,77,0.35)] focus-within:border-[#7597C2] sm:p-8">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[#F08B3E] via-[#356AE6] to-[#24384D]" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 sm:size-12 shrink-0 place-items-center rounded-2xl bg-[#24384D] text-white shadow-lg shadow-[#24384D]/20">
            <Icon aria-hidden="true" className="size-6" />
          </span>
          <h2 className="text-xl font-bold wrap-anywhere sm:text-2xl">
            {title}
            <span aria-hidden="true" className="mt-2 block h-1 w-10 rounded-full bg-[#F08B3E]" />
          </h2>
        </div>
        {meta}
      </div>
      {children}
    </section>
  );
}
