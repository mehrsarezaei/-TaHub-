import { Bell, BookOpen, ClipboardCheck, GraduationCap, Users } from "lucide-react";

const featureItems = [
  { icon: BookOpen, label: "مدیریت درس‌ها" },
  { icon: ClipboardCheck, label: "تکالیف و نمرات" },
  { icon: Users, label: "گروه‌های آموزشی" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#F5F7FA] text-[#18283A] lg:grid lg:grid-cols-2">
      <section className="relative order-2 hidden min-h-screen overflow-hidden bg-[#24384D] px-10 py-10 text-white lg:order-1 lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="auth-orb auth-orb-one" aria-hidden="true" />
        <div className="auth-orb auth-orb-two" aria-hidden="true" />
        <div className="auth-grid absolute inset-0 opacity-20" aria-hidden="true" />

        <div className="relative z-10 flex items-center gap-3 auth-enter">
          <span className="flex size-11 items-center justify-center rounded-xl bg-[#EAF1F8] text-[#24384D] shadow-lg shadow-black/10">
            <GraduationCap className="size-6" />
          </span>
          <span className="text-xl font-bold tracking-tight">TAHub</span>
          <span className="ms-1 size-2 rounded-full bg-[#F08B3E] shadow-[0_0_12px_#F08B3E]" />
        </div>

        <div className="relative z-10 max-w-xl space-y-8">
          <div className="space-y-5 auth-enter auth-delay-1">
            <p className="text-xs font-bold tracking-[0.18em] text-[#F5A15F]">TAHUB · YOUR UNIVERSITY, CONNECTED</p>
            <h1 className="text-4xl font-extrabold leading-[1.35] tracking-tight xl:text-5xl">
              دانشگاهت،
              <br />
              <span className="relative inline-block text-5xl font-black tracking-tight text-[#FF9A4D] drop-shadow-[0_3px_18px_rgba(240,139,62,0.28)] xl:text-[3.5rem] after:absolute after:-bottom-2 after:right-0 after:h-1.5 after:w-2/3 after:rounded-full after:bg-gradient-to-l after:from-[#FF9A4D] after:to-[#FF9A4D]/0">یک‌جا و همیشه همراهت.</span>
            </h1>
            <p className="max-w-md text-base leading-8 text-[#D3DDE7]">
              درس‌ها، تکالیف و ارتباط با استادها را در یک فضای ساده و منظم مدیریت کن.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 auth-enter auth-delay-2">
            {featureItems.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-medium text-[#E7EDF4] backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-[#F08B3E]/60 hover:bg-white/15">
                <Icon className="size-4 text-[#F5A15F]" />
                {label}
              </div>
            ))}
          </div>

          <div className="relative h-64 max-w-lg auth-enter auth-delay-3" aria-label="پیش‌نمایش قابلیت‌های TAHub">
            <div className="auth-float auth-float-one absolute right-0 top-0 w-[min(82%,340px)] rounded-2xl border border-white/70 bg-white p-4 text-[#24384D] shadow-2xl shadow-black/20">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#EEF3F8] text-[#355A7A]"><Bell className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">اعلان جدید</p>
                  <p className="mt-1 text-xs text-[#718096]">نمره تمرین شما ثبت شد</p>
                </div>
                <span className="flex size-6 items-center justify-center rounded-full bg-[#F08B3E] text-xs font-bold text-white">۱</span>
              </div>
            </div>

            <div className="auth-float auth-float-two absolute left-0 top-24 w-[min(82%,360px)] rounded-2xl border border-white/70 bg-white p-4 text-[#24384D] shadow-2xl shadow-black/20">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#FFF1E7] text-[#D9772B]"><ClipboardCheck className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">تحویل تکلیف</p>
                  <p className="mt-1 text-xs text-[#718096]">مهلت ارسال: ۲ روز دیگر</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E8EDF2]"><div className="h-full w-2/3 rounded-full bg-[#F08B3E]" /></div>
                </div>
              </div>
            </div>

            <div className="auth-float auth-float-three absolute bottom-0 right-10 w-[min(76%,320px)] rounded-2xl border border-white/70 bg-white p-4 text-[#24384D] shadow-2xl shadow-black/20">
              <div className="flex items-center gap-3">
                <span className="size-2.5 rounded-full bg-emerald-500" />
                <p className="text-sm font-bold">درخواست همکاری آموزشی</p>
                <span className="ms-auto rounded-full bg-[#E8F4EE] px-2.5 py-1 text-[10px] font-bold text-[#26734D]">تأیید شد</span>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#AAB8C7]">ساخته‌شده برای تجربه بهتر یادگیری و همکاری دانشگاهی</p>
      </section>

      <section className="auth-pattern order-1 flex min-h-screen items-center justify-center bg-[#F7F9FC] px-5 py-10 lg:order-2 lg:px-10">
        <div className="w-full max-w-md auth-form-enter">{children}</div>
      </section>
    </main>
  );
}
