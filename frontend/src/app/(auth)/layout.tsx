import { getTranslations } from "next-intl/server";
import { Bell, BookOpen, ClipboardCheck, GraduationCap, Users } from "lucide-react";

const featureItems = [
  { icon: BookOpen, label: "courses" as const },
  { icon: ClipboardCheck, label: "assignments" as const },
  { icon: Users, label: "groups" as const },
];

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("AuthLayout");
  return (
    <main className="auth-screen min-h-screen bg-[#F5F7FA] text-[#18283A] lg:grid lg:grid-cols-2">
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
            <p className="text-xs font-bold tracking-[0.18em] text-[#F5A15F]">{t("eyebrow")}</p>
            <h1 className="text-4xl font-extrabold leading-[1.35] tracking-tight xl:text-5xl">
              {t("tagline")}
              <br />
              <span className="auth-tagline-3d inline-block text-5xl font-black tracking-tight xl:text-[3.5rem]">{t("taglineAccent")}</span>
            </h1>
            <p className="max-w-md text-base leading-8 text-[#D3DDE7]">
              {t("description")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 auth-enter auth-delay-2">
            {featureItems.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-medium text-[#E7EDF4] backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-[#F08B3E]/60 hover:bg-white/15">
                <Icon className="size-4 text-[#F5A15F]" />
                {t(label)}
              </div>
            ))}
          </div>

          <div className="relative h-64 max-w-lg auth-enter auth-delay-3" aria-label={t("preview")}>
            <div className="auth-float auth-float-one absolute start-0 top-0 w-[min(82%,340px)] rounded-2xl border border-white/70 bg-white p-4 text-[#24384D] shadow-2xl shadow-black/20">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#EEF3F8] text-[#355A7A]"><Bell className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{t("notification")}</p>
                  <p className="mt-1 text-xs text-[#596B7D]">{t("grade")}</p>
                </div>
                <span className="flex size-6 items-center justify-center rounded-full bg-[#F08B3E] text-xs font-bold text-[#24384D]">{t("count")}</span>
              </div>
            </div>

            <div className="auth-float auth-float-two absolute end-0 top-24 w-[min(82%,360px)] rounded-2xl border border-white/70 bg-white p-4 text-[#24384D] shadow-2xl shadow-black/20">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#FFF1E7] text-[#D9772B]"><ClipboardCheck className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{t("assignment")}</p>
                  <p className="mt-1 text-xs text-[#596B7D]">{t("deadline")}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E8EDF2]"><div className="h-full w-2/3 rounded-full bg-[#F08B3E]" /></div>
                </div>
              </div>
            </div>

            <div className="auth-float auth-float-three absolute bottom-0 start-10 w-[min(76%,320px)] rounded-2xl border border-white/70 bg-white p-4 text-[#24384D] shadow-2xl shadow-black/20">
              <div className="flex items-center gap-3">
                <span className="size-2.5 rounded-full bg-emerald-500" />
                <p className="text-sm font-bold">{t("collaboration")}</p>
                <span className="ms-auto rounded-full bg-[#E8F4EE] px-2.5 py-1 text-[10px] font-bold text-[#26734D]">{t("approved")}</span>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#AAB8C7]">{t("footer")}</p>
      </section>

      <section className="auth-pattern order-1 flex min-h-screen items-center justify-center bg-[#F7F9FC] px-3 py-6 sm:px-5 sm:py-10 lg:order-2 lg:px-10">
        <div className="w-full min-w-0 max-w-md auth-form-enter">{children}</div>
      </section>
    </main>
  );
}
