import AnnouncementBar from "@/components/public/AnnouncementBar";
import Navbar from "@/components/public/Navbar";
import Footer from "@/components/public/Footer";
import CartDrawer from "@/components/public/CartDrawer";
import { getNavCategories } from "@/lib/catalog";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const categories = await getNavCategories();
  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-5 focus:py-3"
      >
        Saltar al contenido
      </a>
      <AnnouncementBar />
      <Navbar categories={categories} />
      <CartDrawer />
      <main id="contenido" className="min-h-[70vh]">{children}</main>
      <Footer categories={categories} />
    </>
  );
}
