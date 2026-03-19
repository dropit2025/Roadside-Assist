import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Users, Truck, CheckCircle, AlertTriangle, Euro, TrendingUp, Activity, Clock } from "lucide-react";

function StatCard({
  icon: Icon, label, value, sub, color = "#FF6B35",
}: {
  icon: any; label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-5">
      <div className="flex items-start justify-between mb-4">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: `${color}15`, border: `1px solid ${color}25` }}
        >
          <Icon size={18} style={{ color }} />
        </div>
      </div>
      <div className="text-2xl font-black text-white mb-1">{value}</div>
      <div className="text-sm text-[#8A8A9E]">{label}</div>
      {sub && <div className="text-xs text-[#FF6B35] mt-1 font-medium">{sub}</div>}
    </div>
  );
}

function formatEur(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n || 0);
}

export default function Dashboard() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["adminStats"],
    queryFn: api.stats,
    refetchInterval: 60_000,
  });

  const { data: missions } = useQuery({
    queryKey: ["adminMissions"],
    queryFn: api.missions,
    refetchInterval: 30_000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/8 border border-red-500/20 rounded-2xl p-6 text-red-400 text-sm">
        Erreur de chargement des statistiques. Vérifiez votre connexion.
      </div>
    );
  }

  const s = stats || {};
  const activeMissions = missions?.filter((m: any) =>
    ["awaiting_provider_acceptance", "accepted", "en_route", "on_site", "in_progress"].includes(m.status)
  ) || [];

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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Tableau de bord</h2>
        <p className="text-sm text-[#8A8A9E]">Vue d'ensemble de la plateforme TOW&GO</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Euro} label="Revenu total" value={formatEur(s.totalRevenue)} sub={`${formatEur(s.revenueThisMonth)} ce mois`} color="#FF6B35" />
        <StatCard icon={Users} label="Utilisateurs" value={s.totalUsers || 0} color="#4A9EFF" />
        <StatCard icon={Truck} label="Prestataires" value={s.totalProviders || 0} sub={s.pendingProviders ? `${s.pendingProviders} en attente` : undefined} color="#A78BFA" />
        <StatCard icon={CheckCircle} label="Missions" value={s.totalMissions || 0} sub={`${s.completedMissions || 0} terminées`} color="#22C55E" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Missions actives */}
        <div className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={16} className="text-[#FF6B35]" />
            <h3 className="text-sm font-semibold text-white">Missions actives</h3>
            <span className="ml-auto text-xs bg-[#FF6B35]/12 text-[#FF6B35] border border-[#FF6B35]/20 px-2 py-0.5 rounded-full">
              {activeMissions.length}
            </span>
          </div>
          {activeMissions.length === 0 ? (
            <div className="text-center py-8 text-[#8A8A9E] text-sm">Aucune mission active</div>
          ) : (
            <div className="space-y-3 max-h-72 overflow-auto scrollbar-thin">
              {activeMissions.map((m: any) => (
                <div key={m.id} className="flex items-center gap-3 p-3 bg-[#08080C] rounded-xl">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: STATUS_COLORS[m.status] || "#8A8A9E" }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-white truncate">
                      {m.request?.breakdownType || "Dépannage"} — {m.request?.address?.slice(0, 30) || "…"}
                    </div>
                    <div className="text-xs text-[#8A8A9E]">
                      {m.provider?.companyName || "Sans prestataire"}
                    </div>
                  </div>
                  <span
                    className="text-[10px] font-medium px-2 py-0.5 rounded-full flex-shrink-0"
                    style={{
                      color: STATUS_COLORS[m.status],
                      backgroundColor: `${STATUS_COLORS[m.status]}15`,
                    }}
                  >
                    {STATUS_LABELS[m.status]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alertes */}
        <div className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={16} className="text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Alertes</h3>
          </div>
          <div className="space-y-3">
            {(s.pendingProviders || 0) > 0 && (
              <div className="flex items-start gap-3 p-3 bg-amber-500/6 border border-amber-500/15 rounded-xl">
                <Clock size={15} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-amber-300">
                    {s.pendingProviders} prestataire{s.pendingProviders > 1 ? "s" : ""} en attente de validation
                  </div>
                  <div className="text-xs text-[#8A8A9E] mt-0.5">
                    Vérifiez leurs documents dans l'onglet Prestataires
                  </div>
                </div>
              </div>
            )}
            {(s.activeRequests || 0) > 0 && (
              <div className="flex items-start gap-3 p-3 bg-blue-500/6 border border-blue-500/15 rounded-xl">
                <TrendingUp size={15} className="text-blue-400 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-blue-300">
                    {s.activeRequests} demande{s.activeRequests > 1 ? "s" : ""} en cours de dispatch
                  </div>
                  <div className="text-xs text-[#8A8A9E] mt-0.5">Le système recherche des prestataires disponibles</div>
                </div>
              </div>
            )}
            {(s.pendingProviders || 0) === 0 && (s.activeRequests || 0) === 0 && (
              <div className="text-center py-8 text-[#8A8A9E] text-sm">
                <CheckCircle size={24} className="text-green-500/50 mx-auto mb-2" />
                Aucune alerte active
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-4 col-span-2 lg:col-span-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-[#1a1a28]">
            {[
              { label: "Taux de complétion", value: s.totalMissions ? `${Math.round((s.completedMissions / s.totalMissions) * 100)}%` : "–" },
              { label: "Revenu moyen/mission", value: s.completedMissions ? formatEur(s.totalRevenue / s.completedMissions) : "–" },
              { label: "Demandes actives", value: s.activeRequests || 0 },
              { label: "Prestataires actifs", value: s.totalProviders || 0 },
            ].map(({ label, value }) => (
              <div key={label} className="px-6 py-3 first:pl-0 last:pr-0 text-center">
                <div className="text-xl font-black text-white">{value}</div>
                <div className="text-xs text-[#8A8A9E] mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
