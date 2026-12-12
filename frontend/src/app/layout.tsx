import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FASHION HUB - Thời trang tối giản & Đương đại",
  description: "Cửa hàng thời trang trực tuyến FASHION HUB - Áo khoác blazer, quần tây, set đồ mặc nhà cao cấp. Hỗ trợ thanh toán VietQR và giao hàng toàn quốc.",
};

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
        {children}
      </body>
    </html>
  );
}
