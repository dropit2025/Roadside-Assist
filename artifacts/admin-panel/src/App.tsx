import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { restoreSession, AdminUser } from "@/lib/auth";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Providers from "@/pages/Providers";
import Missions from "@/pages/Missions";
import Payments from "@/pages/Payments";
import Documents from "@/pages/Documents";
import UsersPage from "@/pages/Users";
import Refunds from "@/pages/Refunds";
import Layout from "@/components/Layout";
import { ThemeProvider } from "@/lib/theme";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

function Spinner() {
  return (
    <div className="min-h-screen bg-[#08080C] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function ProtectedLayout({ user, onLogout }: { user: AdminUser; onLogout: () => void }) {
  return (
    <Layout user={user} onLogout={onLogout}>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/users" component={UsersPage} />
        <Route path="/providers" component={Providers} />
        <Route path="/missions" component={Missions} />
        <Route path="/payments" component={Payments} />
        <Route path="/refunds" component={Refunds} />
        <Route path="/documents" component={Documents} />
        <Route>
          <div className="p-8 text-gray-400 text-sm">Page introuvable</div>
        </Route>
      </Switch>
    </Layout>
  );
}

function AppRoutes() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [, navigate] = useLocation();

  useEffect(() => {
    restoreSession().then((u) => {
      setUser(u);
      setChecking(false);
    });
  }, []);

  const handleLogin = (u: AdminUser) => { setUser(u); navigate("/"); };
  const handleLogout = () => { setUser(null); navigate("/login"); };

  if (checking) return <Spinner />;

  return (
    <Switch>
      <Route path="/login">
        {user ? <ProtectedLayout user={user} onLogout={handleLogout} /> : <Login onLogin={handleLogin} />}
      </Route>
      <Route>
        {user ? <ProtectedLayout user={user} onLogout={handleLogout} /> : <Login onLogin={handleLogin} />}
      </Route>
    </Switch>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppRoutes />
        </WouterRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
