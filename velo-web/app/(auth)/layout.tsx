import Link from 'next/link';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background grid grid-cols-1 lg:grid-cols-2">
      {/* Left: form area */}
      <main className="flex flex-col justify-center px-6 py-12 lg:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-2xl font-bold text-foreground mb-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          <span className="text-primary">Velo</span>
        </Link>
        {children}
      </main>

      {/* Right: decorative panel - dark vibe, no gradient */}
      <aside className="hidden lg:flex flex-col justify-center px-12 py-16 bg-card/5 border-l border-border">
        <div className="max-w-md space-y-6">
          <h2 className="text-2xl font-bold text-foreground tracking-tight">
            Biến dữ liệu thành insight rõ ràng
          </h2>
          <p className="text-muted-foreground text-base leading-relaxed">
            Dự đoán cổ phiếu bằng AI và theo dõi Web3 trong một nền tảng. Ra quyết định dựa trên dữ liệu với Velo.
          </p>
          <div className="flex gap-2 pt-2">
            <div className="h-1.5 w-8 rounded-full bg-primary" />
            <div className="h-1.5 w-8 rounded-full bg-muted-foreground/30" />
            <div className="h-1.5 w-8 rounded-full bg-muted-foreground/30" />
          </div>
        </div>
      </aside>
    </div>
  );
}
