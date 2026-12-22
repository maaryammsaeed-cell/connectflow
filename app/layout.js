import "./globals.css";

export const metadata = {
  title: "ConnectFlow — WhatsApp CRM for Small Businesses",
  description:
   "Manage your WhatsApp customers, leads, and follow-ups from one dashboard."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}