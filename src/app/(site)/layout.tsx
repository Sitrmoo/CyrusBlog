import { GlassBackground } from "@/components/glass-background";
import { GlassNavbar } from "@/components/glass-navbar";
import { SiteFooter } from "@/components/site-footer";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <GlassBackground />
      <GlassNavbar />
      <main className="site-main">{children}</main>
      <SiteFooter />
    </>
  );
}
