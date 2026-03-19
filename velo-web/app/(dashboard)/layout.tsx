import TopNav from '@/components/shared/TopNav';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="pt-14">{children}</main>
    </div>
  );
}
