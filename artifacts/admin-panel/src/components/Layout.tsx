import { useLocation } from "wouter";
import { BarChart2, Truck, List, CreditCard, LogOut, Shield, Menu, X } from "lucide-react";
import { useState } from "react";
import { logout, AdminUser } from "@/lib/auth";

const NAV = [
  { path: "/", label: "Dashboard", icon: BarChart2 },
  { path: "/providers", label: "Prestataires", icon: Truck },
  { path: "/missions", label: "Missions", icon: List },
  { path: "/payments", label: "Paiements", icon: CreditCard },
];

export default function Layout({
  children,
  user,
  onLogout,
}: {
  children: React.ReactNode;
  user: AdminUser;
  onLogout: () => void;
}) {
  const [location, navigate] = useLocation();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    onLogout();
  };

  const isActive = (path: string) => {
    if (path === "/") return location === "/";
    return location.startsWith(path);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-5 py-6 border-b border-[#1a1a28]">
        <div className="w-9 h-9 rounded-xl bg-[#FF6B35]/15 border border-[#FF6B35]/30 flex items-center justify-center">
          <Shield size={18} className="text-[#FF6B35]" />
        </div>
        <div>
          <div className="text-sm font-bold text-white tracking-wider">TOW&amp;GO</div>
          <div className="text-[10px] text-[#8A8A9E] tracking-widest uppercase">Super Admin</div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {NAV.map(({ path, label, icon: Icon }) => (
          <button
            key={path}
            onClick={() => { navigate(path); setOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
              isActive(path)
                ? "bg-[#FF6B35]/12 text-[#FF6B35] border border-[#FF6B35]/20"
                : "text-[#8A8A9E] hover:text-white hover:bg-white/5"
            }`}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-[#1a1a28]">
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#0F0F1A] mb-3">
          <div className="w-8 h-8 rounded-lg bg-[#FF6B35]/10 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-[#FF6B35]">
              {user.fullName?.charAt(0)?.toUpperCase() || "A"}
            </span>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">{user.fullName}</div>
            <div className="text-[10px] text-[#8A8A9E] truncate">{user.email}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#8A8A9E] hover:text-red-400 hover:bg-red-500/8 transition-all"
        >
          <LogOut size={15} />
          Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#08080C] flex">
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar desktop */}
      <aside className="hidden lg:flex flex-col w-60 bg-[#0A0A10] border-r border-[#1a1a28] fixed left-0 top-0 bottom-0">
        <SidebarContent />
      </aside>

      {/* Sidebar mobile */}
      <aside
        className={`fixed left-0 top-0 bottom-0 z-50 w-60 bg-[#0A0A10] border-r border-[#1a1a28] flex flex-col transition-transform duration-200 lg:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Main */}
      <div className="flex-1 lg:ml-60 flex flex-col min-h-screen">
        <header className="flex items-center gap-4 px-6 py-4 border-b border-[#1a1a28] bg-[#0A0A10]/80 backdrop-blur sticky top-0 z-30">
          <button
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-xl bg-white/5 text-white"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="flex-1">
            <h1 className="text-sm font-semibold text-white">
              {NAV.find((n) => isActive(n.path))?.label || "Admin"}
            </h1>
          </div>
          <span className="text-[10px] font-medium text-[#FF6B35] bg-[#FF6B35]/10 border border-[#FF6B35]/20 px-2.5 py-1 rounded-full uppercase tracking-wider">
            Super Admin
          </span>
        </header>

        <main className="flex-1 p-6 overflow-auto scrollbar-thin">
          {children}
        </main>
      </div>
    </div>
  );
}
