import "./globals.css";

export const metadata = {
  title: "ConnectFlow — WhatsApp CRM for Small Businesses",
  description:
    "Apne WhatsApp customers, leads aur follow-ups ek hi dashboard se manage karein.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}