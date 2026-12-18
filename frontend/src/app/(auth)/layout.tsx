import { BookOpen, GraduationCap, Users } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-white text-[#202124] lg:grid lg:grid-cols-2">
      <section className="relative order-2 hidden min-h-screen overflow-hidden border-l-2 border-[#D5C9BE] bg-[#EAE1D8] px-10 py-12 lg:order-1 lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="absolute -left-28 top-28 size-80 rounded-full bg-[#356AE6]/15 blur-3xl" aria-hidden="true" />
        <div className="absolute bottom-20 right-0 size-64 rounded-full bg-white/70 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-[#356AE6] text-white">
            <GraduationCap className="size-6" />
          </span>
          <span className="text-xl font-bold tracking-tight">TAHub</span>
        </div>

        <div className="relative max-w-xl space-y-8">
          <div className="space-y-4">
            <p className="text-sm font-semibold tracking-wide text-[#356AE6]">TAHUB · YOUR UNIVERSITY, CONNECTED</p>
            <h1 className="text-4xl font-bold leading-[1.35] tracking-tight xl:text-5xl">
              دانشگاهت،
              <br />
              یک‌جا و همیشه همراهت.
            </h1>
            <p className="max-w-md text-base leading-8 text-[#62656B]">
              درس‌ها، تکالیف و ارتباط با استادها را در یک فضای ساده و منظم مدیریت کن.
            </p>
          </div>

          <div className="grid max-w-md grid-cols-3 gap-3">
            {[
              { icon: BookOpen, label: "مدیریت درس‌ها" },
              { icon: Users, label: "ارتباط آموزشی" },
              { icon: GraduationCap, label: "فضای دانشگاهی" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="rounded-2xl border border-white/90 bg-white/90 p-4 shadow-sm">
                <Icon className="mb-3 size-5 text-[#356AE6]" />
                <span className="text-xs font-medium text-[#45484F]">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-[#77716C]">ساخته‌شده برای تجربه بهتر یادگیری و همکاری دانشگاهی</p>
      </section>

      <section className="order-1 flex min-h-screen items-center justify-center bg-white px-5 py-10 lg:order-2 lg:px-10">
        <div className="w-full max-w-md">{children}</div>
      </section>
    </main>
  );
}
