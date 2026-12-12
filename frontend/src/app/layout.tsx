import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "FASHION HUB - Thời trang tối giản & Đương đại",
  description: "Cửa hàng thời trang trực tuyến FASHION HUB - Áo khoác blazer, quần tây, set đồ mặc nhà cao cấp. Hỗ trợ thanh toán VietQR và giao hàng toàn quốc.",
};

const WIT_GATE_GUARD_KEY =
  process.env.NEXT_PUBLIC_WIT_GATE_KEY || "wit-live-Uq70The2fGK0LuJ1xUmZzLUi0kBplBnvMHiJej7i-a8";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="scroll-smooth" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="antialiased min-h-screen bg-stone-50 text-stone-900 selection:bg-stone-900 selection:text-white"
      >
        <Script
          src={`https://wit-gate-backend.vercel.app/sdk/guard.js?key=${WIT_GATE_GUARD_KEY}`}
          strategy="beforeInteractive"
        />
        {children}
      </body>
    </html>
  );
}
