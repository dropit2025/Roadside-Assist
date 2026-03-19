import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { useState } from "react";
import { CreditCard, CheckCircle, XCircle, Clock, Euro, Filter, TrendingUp, Download } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const STATUS_MAP: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  pending: { label: "En attente", color: "#F59E0B", bg: "rgba(245,158,11,0.1)", icon: Clock },
  authorized: { label: "Autorisé", color: "#4A9EFF", bg: "rgba(74,158,255,0.1)", icon: CheckCircle },
  paid: { label: "Encaissé", color: "#22C55E", bg: "rgba(34,197,94,0.1)", icon: CheckCircle },
  succeeded: { label: "Réussi", color: "#22C55E", bg: "rgba(34,197,94,0.1)", icon: CheckCircle },
  failed: { label: "Échoué", color: "#EF4444", bg: "rgba(239,68,68,0.1)", icon: XCircle },
  refunded: { label: "Remboursé", color: "#4A9EFF", bg: "rgba(74,158,255,0.1)", icon: CheckCircle },
};

function formatEur(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n || 0);
}
function formatDate(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function Payments() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: payments, isLoading } = useQuery({
    queryKey: ["adminPayments"],
    queryFn: api.payments,
    refetchInterval: 60_000,
  });

  const filtered = (payments || []).filter((p: any) => statusFilter === "all" || p.status === statusFilter);

  const totalSuccess = (payments || []).filter((p: any) => ["paid", "succeeded"].includes(p.status)).reduce((s: number, p: any) => s + p.amount, 0);
  const totalPending = (payments || []).filter((p: any) => p.status === "pending").reduce((s: number, p: any) => s + p.amount, 0);
  const countFailed = (payments || []).filter((p: any) => p.status === "failed").length;
  const countAuthorized = (payments || []).filter((p: any) => p.status === "authorized").length;

  const last7days: Record<string, number> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7days[d.toISOString().slice(0, 10)] = 0;
  }
  (payments || []).filter((p: any) => ["paid", "succeeded"].includes(p.status)).forEach((p: any) => {
    const day = new Date(p.createdAt).toISOString().slice(0, 10);
    if (day in last7days) last7days[day] += p.amount;
  });
  const revenueChartData = Object.entries(last7days).map(([date, amount]) => ({
    date: new Date(date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
    amount: Math.round(amount * 100) / 100,
  }));

  const surface = isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200 shadow-sm";
  const text = isDark ? "text-white" : "text-gray-900";
  const muted = isDark ? "text-[#8A8A9E]" : "text-gray-500";
  const textColor = isDark ? "#8A8A9E" : "#6B7280";
  const gridColor = isDark ? "#1a1a28" : "#E5E7EB";
  const tooltipBg = isDark ? "#0F0F1A" : "#ffffff";
  const tooltipBorder = isDark ? "#1a1a28" : "#e5e7eb";

  const filterButtons = ["all", "pending", "authorized", "paid", "succeeded", "failed", "refunded"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-xl font-black mb-1 ${text}`}>Paiements</h2>
          <p className={`text-sm ${muted}`}>Transactions Stripe — historique complet</p>
        </div>
        <button
          onClick={() => {
            const csv = ["ID,Date,Client,Montant,Statut", ...(payments || []).map((p: any) => `${p.id},${formatDate(p.createdAt)},${p.clientName || ""},${p.amount},${p.status}`)].join("\n");
            const blob = new Blob([csv], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a"); a.href = url; a.download = "paiements.csv"; a.click();
          }}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${isDark ? "bg-white/5 border-[#1a1a28] text-[#8A8A9E] hover:text-white" : "bg-white border-gray-200 text-gray-600 hover:text-gray-900 shadow-sm"}`}
        >
          <Download size={13} /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Euro, label: "Total encaissé", value: formatEur(totalSuccess), color: "#22C55E" },
          { icon: Clock, label: "En attente", value: formatEur(totalPending), color: "#F59E0B" },
          { icon: CheckCircle, label: "Pré-autorisés", value: countAuthorized, color: "#4A9EFF" },
          { icon: XCircle, label: "Échecs", value: countFailed, color: "#EF4444" },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className={`rounded-2xl p-4 border ${surface}`}>
            <div className="flex items-center gap-2 mb-2">
              <Icon size={14} style={{ color }} />
              <span className={`text-xs ${muted}`}>{label}</span>
            </div>
            <div className={`text-xl font-black ${text}`}>{value}</div>
          </div>
        ))}
      </div>

      <div className={`rounded-2xl p-5 border ${surface}`}>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp size={15} className="text-[#22C55E]" />
          <span className={`text-sm font-semibold ${text}`}>Revenus — 7 derniers jours</span>
        </div>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={revenueChartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis dataKey="date" tick={{ fill: textColor, fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: textColor, fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip
              formatter={(v: any) => [formatEur(v), "Revenus"]}
              contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 10, color: isDark ? "#fff" : "#111" }}
              labelStyle={{ color: textColor, fontSize: 11 }}
            />
            <Bar dataKey="amount" fill="#22C55E" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex gap-2 flex-wrap">
        {filterButtons.map(f => {
          const count = f === "all" ? (payments || []).length : (payments || []).filter((p: any) => p.status === f).length;
          return (
            <button key={f} onClick={() => setStatusFilter(f)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
                statusFilter === f ? "bg-[#FF6B35]/12 text-[#FF6B35] border-[#FF6B35]/25"
                : isDark ? "text-[#8A8A9E] border-[#1a1a28] hover:text-white" : "text-gray-500 border-gray-200 hover:text-gray-900"
              }`}>
              <Filter size={11} />
              {f === "all" ? "Tous" : STATUS_MAP[f]?.label || f}
              <span className="text-[10px] opacity-60">({count})</span>
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !filtered?.length ? (
        <div className={`rounded-2xl p-12 text-center border ${surface}`}>
          <CreditCard size={32} className={`mx-auto mb-3 opacity-40 ${muted}`} />
          <div className={`text-sm ${muted}`}>Aucune transaction trouvée</div>
        </div>
      ) : (
        <div className={`rounded-2xl border overflow-hidden ${surface}`}>
          <div className={`hidden md:grid grid-cols-[1fr_160px_120px_120px_140px] gap-4 px-5 py-3 border-b text-[10px] uppercase tracking-wider ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-400"}`}>
            <div>Référence / Client</div>
            <div>Date</div>
            <div>Montant</div>
            <div>Statut</div>
            <div>Stripe ID</div>
          </div>
          <div className={`divide-y ${isDark ? "divide-[#1a1a28]" : "divide-gray-100"}`}>
            {filtered.map((p: any) => {
              const st = STATUS_MAP[p.status] || { label: p.status, color: "#8A8A9E", bg: "rgba(138,138,158,0.1)", icon: Clock };
              const StatusIcon = st.icon;
              return (
                <div key={p.id} className={`px-5 py-4 flex flex-col md:grid md:grid-cols-[1fr_160px_120px_120px_140px] gap-3 md:gap-4 md:items-center hover:${isDark ? "bg-white/[0.01]" : "bg-gray-50/80"} transition-colors`}>
                  <div>
                    <div className={`text-sm font-medium font-mono ${text}`}>{p.missionId?.slice(0, 14)}…</div>
                    {p.clientName && <div className={`text-xs mt-0.5 ${muted}`}>{p.clientName}</div>}
                    {p.clientEmail && <div className={`text-xs ${muted}`}>{p.clientEmail}</div>}
                  </div>
                  <div className={`text-xs ${muted}`}>{formatDate(p.createdAt)}</div>
                  <div className={`text-sm font-black ${text}`}>{formatEur(p.amount || 0)}</div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ color: st.color, backgroundColor: st.bg }}>
                      <StatusIcon size={10} />
                      {st.label}
                    </span>
                  </div>
                  <div className={`text-[10px] font-mono truncate ${muted}`}>
                    {p.stripePaymentIntentId ? p.stripePaymentIntentId.slice(0, 22) + "…" : "Mode mock"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
