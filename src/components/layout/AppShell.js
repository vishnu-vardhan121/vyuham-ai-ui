import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export default function AppShell({ children, center = true }) {
  return (
    <div className="vy-page-shell flex min-h-full flex-col">
      <Navbar />
      <main
        className={
          center
            ? "vy-page-main"
            : "flex flex-1 flex-col"
        }
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}
