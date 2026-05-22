import "./globals.css";

export const metadata = {
  title: "Student Voice Writer",
  description:
    "Viết và humanize văn tiếng Việt giọng sinh viên năm 2 — web app",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
