import { useState } from "react";
import { Link } from "react-router";
import { Menu, X, UserRound } from "lucide-react";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  const accountPath =
    role === "Admin"
      ? "/admin/profile"
      : role === "Artisan"
        ? "/artisan/profile"
        : "/customer/profile";

  const closeMenu = () => setIsOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">

        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-[#0966C1]">
          صنايعي
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-8 md:flex">
          <Link to="/">الرئيسية</Link>
          <Link to="/services">الخدمات</Link>
          <Link to="/how-it-works">كيف يعمل</Link>
          <Link to="/switch">انضم كفني</Link>
        </nav>

        {/* Desktop Buttons */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/request-technician"
            className="rounded-xl bg-[#0966C1] px-5 py-3 font-bold text-white"
          >
            اطلب فني
          </Link>

          {token ? (
            <Link
              to={accountPath}
              className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 font-bold text-[#0966C1]"
            >
              <UserRound size={20} />
              الصفحة الشخصية
            </Link>
          ) : (
            <>
              <Link to="/login">تسجيل الدخول</Link>

              <Link
                to="/switch"
                className="rounded-xl border border-[#0966C1] px-4 py-3 font-bold text-[#0966C1]"
              >
                إنشاء حساب
              </Link>
            </>
          )}
        </div>

        {/* Mobile Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden"
        >
          {isOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="flex flex-col gap-4 border-t p-5 md:hidden">
          <Link to="/" onClick={closeMenu}>الرئيسية</Link>
          <Link to="/services" onClick={closeMenu}>الخدمات</Link>
          <Link to="/how-it-works" onClick={closeMenu}>كيف يعمل</Link>
          <Link to="/switch" onClick={closeMenu}>انضم كفني</Link>

          <Link
            to="/request-technician"
            onClick={closeMenu}
            className="rounded-xl bg-[#0966C1] p-3 text-center font-bold text-white"
          >
            اطلب فني
          </Link>

          {token ? (
            <Link
              to={accountPath}
              onClick={closeMenu}
              className="flex items-center gap-2"
            >
              <UserRound size={20} />
              الصفحة الشخصية
            </Link>
          ) : (
            <>
              <Link to="/login" onClick={closeMenu}>
                تسجيل الدخول
              </Link>

              <Link to="/switch" onClick={closeMenu}>
                إنشاء حساب
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}