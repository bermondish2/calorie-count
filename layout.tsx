export const metadata = {
  title: "Calorie Counter",
  description: "Mark 1 — OCR + Meal Estimator",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
