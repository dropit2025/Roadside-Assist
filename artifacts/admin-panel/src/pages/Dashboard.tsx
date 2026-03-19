import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import {
  Users, Truck, CheckCircle, AlertTriangle, Euro, TrendingUp,
  Activity, Clock, ArrowUpRight, ArrowDownRight, XCircle, Zap, ChevronRight
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";

function formatEur(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n || 0);
}

const STATUS_LABELS: Record<string, string> = {
  awaiting_provider_acceptance: "Recherche",
  accepted: "Assigné",
  en_route: "En route",
  on_site: "Sur place",
  in_progress: "En cours",
  completed: "Terminé",
  cancelled: "Annulé",
};

const STATUS_COLORS: Record<string, string> = {
  awaiting_provider_acceptance: "#F59E0B",
  accepted: "#4A9EFF",
  en_route: "#4A9EFF",
  on_site: "#FF6B35",
  in_progress: "#FF6B35",
  completed: "#22C55E",
  cancelled: "#EF4444",
};

const BREAKDOWN_LABELS: Record<string, string> = {
  towing: "Remorquage", flat_tire: "Crevaison", battery: "Batterie",
  fuel: "Panne sèche", lockout: "Ouverture", accident: "Accident", other: "Autre",
};
const BREAKDOWN_COLORS = ["#FF6B35", "#4A9EFF", "#22C55E", "#F59E0B", "#A78BFA", "#EF4444", "#8A8A9E"];

function StatCard({ icon: Icon, label, value, sub, color = "#FF6B35", trend, trendUp, onClick }: any) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={`rounded-2xl p-5 border text-left w-full transition-all ${onClick ? "cursor-pointer hover:scale-[1.02] hover:shadow-lg active:scale-[0.99]" : ""} ${isDark ? "bg-[#0F0F1A] border-[#1a1a28] hover:border-[#2a2a3a]" : "bg-white border-gray-200 shadow-sm hover:border-gray-300 hover:shadow-md"}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}18`, border: `1px solid ${color}30` }}>
          <Icon size={18} style={{ color }} />
        </div>
        <div className="flex items-center gap-2">
          {trend !== undefined && (
            <div className={`flex items-center gap-1 text-xs font-semibold ${trendUp ? "text-green-400" : "text-red-400"}`}>
              {trendUp ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              {trend}%
            </div>
          )}
          {onClick && <ChevronRight size={14} className={isDark ? "text-[#3a3a50]" : "text-gray-300"} />}
        </div>
      </div>
      <div className={`text-2xl font-black mb-0.5 ${isDark ? "text-white" : "text-gray-900"}`}>{value}</div>
      <div className={`text-sm ${isDark ? "text-[#8A8A9E]" : "text-gray-500"}`}>{label}</div>
      {sub && <div className="text-xs text-[#FF6B35] mt-1 font-medium">{sub}</div>}
    </Tag>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return (
    <div className={`rounded-2xl p-5 border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200 shadow-sm"} ${className}`}>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [, navigate] = useLocation();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["adminStats"],
    queryFn: api.stats,
    refetchInterval: 30_000,
  });

  const { data: missions } = useQuery({
    queryKey: ["adminMissions"],
    queryFn: () => api.missions(),
    refetchInterval: 15_000,
  });

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const s = stats || {};
  const activeMissions = (missions || []).filter((m: any) =>
    ["awaiting_provider_acceptance", "accepted", "en_route", "on_site", "in_progress"].includes(m.status)
  );

  const missionChartData = (s.missionsPerDay || []).map((d: any) => ({
    date: new Date(d.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
    missions: d.count,
  }));

  const breakdownData = Object.entries(s.breakdownStats || {}).map(([key, val]: any) => ({
    name: BREAKDOWN_LABELS[key] || key,
    value: val,
  }));

  const textColor = isDark ? "#8A8A9E" : "#6B7280";
  const gridColor = isDark ? "#1a1a28" : "#E5E7EB";
  const tooltipBg = isDark ? "#0F0F1A" : "#ffffff";
  const tooltipBorder = isDark ? "#1a1a28" : "#e5e7eb";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-xl font-black mb-1 ${isDark ? "text-white" : "text-gray-900"}`}>Tableau de bord</h2>
          <p className={`text-sm ${isDark ? "text-[#8A8A9E]" : "text-gray-500"}`}>Vue d'ensemble de la plateforme TOW&GO</p>
        </div>
        <div className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border ${isDark ? "border-green-500/20 bg-green-500/8 text-green-400" : "border-green-200 bg-green-50 text-green-600"}`}>
          <Zap size={11} />
          Live · actualisation auto
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Euro} label="Revenu total" value={formatEur(s.totalRevenue)} sub={`${formatEur(s.revenueThisMonth)} ce mois`} color="#FF6B35"
          trend={s.revenueGrowth ? Math.abs(s.revenueGrowth) : undefined} trendUp={Number(s.revenueGrowth) >= 0}
          onClick={() => navigate("/payments")} />
        <StatCard icon={Users} label="Utilisateurs" value={s.totalUsers || 0} sub={`${s.clientCount || 0} clients`} color="#4A9EFF"
          onClick={() => navigate("/users")} />
        <StatCard icon={Truck} label="Prestataires" value={s.totalProviders || 0} sub={s.pendingProviders ? `${s.pendingProviders} en attente` : `${s.approvedProviders || 0} approuvés`} color="#A78BFA"
          onClick={() => navigate("/providers")} />
        <StatCard icon={CheckCircle} label="Missions" value={s.totalMissions || 0} sub={`${s.completedMissions || 0} terminées · ${s.completionRate || 0}% taux`} color="#22C55E"
          onClick={() => navigate("/missions")} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className={`flex items-center gap-2 mb-4`}>
            <TrendingUp size={15} className="text-[#FF6B35]" />
            <span className={`text-sm font-semibold ${isDark ? "text-white" : "text-gray-900"}`}>Missions — 30 derniers jours</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={missionChartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF6B35" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#FF6B35" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="date" tick={{ fill: textColor, fontSize: 11 }} tickLine={false} axisLine={false} interval={6} />
              <YAxis tick={{ fill: textColor, fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 12, color: isDark ? "#fff" : "#111" }}
                labelStyle={{ color: textColor, fontSize: 11 }}
              />
              <Area type="monotone" dataKey="missions" stroke="#FF6B35" strokeWidth={2} fill="url(#grad)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <div className={`flex items-center gap-2 mb-4`}>
            <Activity size={15} className="text-[#4A9EFF]" />
            <span className={`text-sm font-semibold ${isDark ? "text-white" : "text-gray-900"}`}>Types de panne</span>
          </div>
          {breakdownData.length === 0 ? (
            <div className={`text-center py-8 text-sm ${isDark ? "text-[#8A8A9E]" : "text-gray-400"}`}>Aucune donnée</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={breakdownData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={2}>
                    {breakdownData.map((_, i) => (
                      <Cell key={i} fill={BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8, color: isDark ? "#fff" : "#111", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {breakdownData.slice(0, 4).map((d, i) => (
                  <div key={d.name} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length] }} />
                    <span className={`text-xs flex-1 ${isDark ? "text-[#8A8A9E]" : "text-gray-500"}`}>{d.name}</span>
                    <span className={`text-xs font-bold ${isDark ? "text-white" : "text-gray-900"}`}>{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Activity size={15} className="text-[#FF6B35]" />
            <span className={`text-sm font-semibold ${isDark ? "text-white" : "text-gray-900"}`}>Missions actives</span>
            <span className="ml-auto text-xs bg-[#FF6B35]/12 text-[#FF6B35] border border-[#FF6B35]/20 px-2 py-0.5 rounded-full">
              {activeMissions.length}
            </span>
            <button onClick={() => navigate("/missions")}
              className={`flex items-center gap-1 text-xs font-medium transition-all ml-1 ${isDark ? "text-[#8A8A9E] hover:text-white" : "text-gray-400 hover:text-gray-700"}`}>
              Voir tout <ChevronRight size={12} />
            </button>
          </div>
          {activeMissions.length === 0 ? (
            <div className={`text-center py-8 text-sm ${isDark ? "text-[#8A8A9E]" : "text-gray-400"}`}>
              <CheckCircle size={24} className="mx-auto mb-2 opacity-30" />
              Aucune mission active
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-auto scrollbar-thin">
              {activeMissions.map((m: any) => (
                <button
                  key={m.id}
                  onClick={() => navigate("/missions")}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all group ${
                    isDark
                      ? "bg-[#08080C] hover:bg-[#12121E] hover:border-[#FF6B35]/20 border border-transparent"
                      : "bg-gray-50 hover:bg-[#FF6B35]/5 border border-transparent hover:border-[#FF6B35]/15"
                  }`}>
                  <div className="w-2 h-2 rounded-full flex-shrink-0 animate-pulse" style={{ backgroundColor: STATUS_COLORS[m.status] || "#8A8A9E" }} />
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-medium truncate ${isDark ? "text-white" : "text-gray-900"}`}>
                      {BREAKDOWN_LABELS[m.request?.breakdownType] || "Dépannage"} — {m.request?.address?.slice(0, 28) || "…"}
                    </div>
                    <div className={`text-xs mt-0.5 ${isDark ? "text-[#8A8A9E]" : "text-gray-500"}`}>
                      {m.client?.fullName || "Client"} → {m.provider?.companyName || m.provider?.fullName || "Attribution…"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ color: STATUS_COLORS[m.status], backgroundColor: `${STATUS_COLORS[m.status]}15` }}>
                      {STATUS_LABELS[m.status]}
                    </span>
                    <ChevronRight size={12} className={`opacity-0 group-hover:opacity-100 transition-opacity ${isDark ? "text-[#FF6B35]" : "text-[#FF6B35]"}`} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={15} className="text-amber-400" />
            <span className={`text-sm font-semibold ${isDark ? "text-white" : "text-gray-900"}`}>Alertes & KPIs</span>
          </div>
          <div className="space-y-3">
            {(s.pendingProviders || 0) > 0 && (
              <div className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? "bg-amber-500/6 border-amber-500/15" : "bg-amber-50 border-amber-200"}`}>
                <Clock size={14} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <div>
                  <div className={`text-xs font-semibold ${isDark ? "text-amber-300" : "text-amber-700"}`}>
                    {s.pendingProviders} prestataire{s.pendingProviders > 1 ? "s" : ""} en attente de validation
                  </div>
                  <div className={`text-xs mt-0.5 ${isDark ? "text-[#8A8A9E]" : "text-gray-500"}`}>Vérifiez leurs documents</div>
                </div>
              </div>
            )}
            {(s.failedPayments || 0) > 0 && (
              <div className={`flex items-start gap-3 p-3 rounded-xl border ${isDark ? "bg-red-500/6 border-red-500/15" : "bg-red-50 border-red-200"}`}>
                <XCircle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
                <div>
                  <div className={`text-xs font-semibold ${isDark ? "text-red-300" : "text-red-700"}`}>
                    {s.failedPayments} paiement{s.failedPayments > 1 ? "s" : ""} échoué{s.failedPayments > 1 ? "s" : ""}
                  </div>
                  <div className={`text-xs mt-0.5 ${isDark ? "text-[#8A8A9E]" : "text-gray-500"}`}>Consultez la page Paiements</div>
                </div>
              </div>
            )}
            <div className={`grid grid-cols-2 gap-3`}>
              {[
                { label: "Taux complétion", value: `${s.completionRate || 0}%`, color: "#22C55E" },
                { label: "Revenu moyen", value: s.completedMissions ? formatEur(s.totalRevenue / s.completedMissions) : "–", color: "#FF6B35" },
                { label: "Missions annulées", value: s.cancelledMissions || 0, color: "#EF4444" },
                { label: "Demandes actives", value: s.activeRequests || 0, color: "#4A9EFF" },
              ].map(({ label, value, color }) => (
                <div key={label} className={`p-3 rounded-xl border ${isDark ? "bg-[#08080C] border-[#1a1a28]" : "bg-gray-50 border-gray-200"}`}>
                  <div className="text-lg font-black" style={{ color }}>{value}</div>
                  <div className={`text-xs mt-0.5 ${isDark ? "text-[#8A8A9E]" : "text-gray-500"}`}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
