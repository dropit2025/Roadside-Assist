import { useLocation } from "wouter";
import {
  BarChart2, Truck, List, CreditCard, LogOut, Shield, Menu, X,
  Users, Sun, Moon, FileText, Bell, ChevronRight, Home, ArrowLeft,
  RefreshCw
} from "lucide-react";
import { useState } from "react";
import { logout, AdminUser } from "@/lib/auth";
import { useTheme } from "@/lib/theme";

const NAV = [
  { path: "/", label: "Dashboard", icon: Home },
  { path: "/users", label: "Utilisateurs", icon: Users },
  { path: "/providers", label: "Prestataires", icon: Truck },
  { path: "/missions", label: "Missions", icon: List },
  { path: "/payments", label: "Paiements", icon: CreditCard },
  { path: "/refunds", label: "Remboursements", icon: RefreshCw },
  { path: "/documents", label: "Documents", icon: FileText },
];

export default function Layout({ children, user, onLogout }: { children: React.ReactNode; user: AdminUser; onLogout: () => void }) {
  const [location, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";

  const handleLogout = () => { logout(); onLogout(); };

  const isActive = (path: string) => {
    if (path === "/") return location === "/";
    return location.startsWith(path);
  };

  const activePage = NAV.find(n => isActive(n.path));
  const bg = isDark ? "bg-[#0A0A10]" : "bg-white";
  const border = isDark ? "border-[#1a1a28]" : "border-gray-200";
  const text = isDark ? "text-white" : "text-gray-900";
  const muted = isDark ? "text-[#8A8A9E]" : "text-gray-500";
  const mainBg = isDark ? "bg-[#08080C]" : "bg-gray-50";

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className={`flex items-center gap-3 px-5 py-5 border-b ${border}`}>
        <div className="w-9 h-9 rounded-xl bg-[#FF6B35]/15 border border-[#FF6B35]/30 flex items-center justify-center flex-shrink-0">
          <Shield size={18} className="text-[#FF6B35]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className={`text-sm font-black tracking-wider ${text}`}>TOW&amp;GO</div>
          <div className={`text-[10px] tracking-widest uppercase ${muted}`}>Super Admin</div>
        </div>
        <button
          onClick={toggle}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E]" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`}
          title={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
        >
          {isDark ? <Sun size={14} /> : <Moon size={14} />}
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin">
        {NAV.map(({ path, label, icon: Icon }) => (
          <button
            key={path}
            onClick={() => { navigate(path); setOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive(path)
                ? "bg-[#FF6B35]/12 text-[#FF6B35] border border-[#FF6B35]/20"
                : isDark
                  ? "text-[#8A8A9E] hover:text-white hover:bg-white/5"
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-100"
            }`}
          >
            <Icon size={16} />
            <span className="flex-1 text-left">{label}</span>
            {isActive(path) && <ChevronRight size={13} className="text-[#FF6B35]/60" />}
          </button>
        ))}
      </nav>

      <div className={`p-4 border-t ${border}`}>
        <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl mb-3 ${isDark ? "bg-[#0F0F1A]" : "bg-gray-100"}`}>
          <div className="w-8 h-8 rounded-lg bg-[#FF6B35]/15 border border-[#FF6B35]/20 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-[#FF6B35]">{user.fullName?.charAt(0)?.toUpperCase() || "A"}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className={`text-xs font-semibold truncate ${text}`}>{user.fullName}</div>
            <div className={`text-[10px] truncate ${muted}`}>{user.email}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-all ${muted} hover:text-red-400 hover:bg-red-500/8`}
        >
          <LogOut size={14} />
          Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen ${mainBg} flex`}>
      {open && <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}

      <aside className={`hidden lg:flex flex-col w-64 ${bg} border-r ${border} fixed left-0 top-0 bottom-0 z-20`}>
        <SidebarContent />
      </aside>

      <aside className={`fixed left-0 top-0 bottom-0 z-50 w-64 ${bg} border-r ${border} flex flex-col transition-transform duration-200 lg:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <SidebarContent />
      </aside>

      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <header className={`flex items-center gap-3 px-6 py-4 border-b ${border} ${isDark ? "bg-[#0A0A10]/90" : "bg-white/90"} backdrop-blur sticky top-0 z-30`}>
          <button
            className={`lg:hidden w-9 h-9 flex items-center justify-center rounded-xl transition-all ${isDark ? "bg-white/5 text-white" : "bg-gray-100 text-gray-700"}`}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>

          {location !== "/" && (
            <button
              onClick={() => window.history.back()}
              className={`flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl transition-all border ${isDark ? "bg-white/5 hover:bg-white/10 border-[#1a1a28] text-[#8A8A9E] hover:text-white" : "bg-white hover:bg-gray-50 border-gray-200 text-gray-500 hover:text-gray-900 shadow-sm"}`}
              title="Retour"
            >
              <ArrowLeft size={16} />
            </button>
          )}

          <div className="flex items-center gap-2 flex-1 min-w-0">
            {activePage && <activePage.icon size={16} className="text-[#FF6B35] flex-shrink-0" />}
            <h1 className={`text-sm font-semibold truncate ${text}`}>{activePage?.label || "Admin"}</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggle}
              className={`hidden sm:flex w-9 h-9 items-center justify-center rounded-xl transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E]" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <span className="text-[10px] font-medium text-[#FF6B35] bg-[#FF6B35]/10 border border-[#FF6B35]/20 px-2.5 py-1 rounded-full uppercase tracking-wider">
              Super Admin
            </span>
          </div>
        </header>

        <main className={`flex-1 p-6 overflow-auto scrollbar-thin`}>
          {children}
        </main>
      </div>
    </div>
  );
}
