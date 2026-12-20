import Navbar from "./Navbar";
import Footer from "./Footer";

// Page frame for logged-in pages: navbar, centered content, footer.
export default function AppShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        {children}
      </main>

      <Footer />
    </div>
  );
}
