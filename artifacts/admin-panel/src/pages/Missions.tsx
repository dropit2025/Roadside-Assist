import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";
import { List, MapPin, Clock, User, Truck } from "lucide-react";

const STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  awaiting_provider_acceptance: { label: "Recherche", color: "#F59E0B", bg: "rgba(245,158,11,0.1)" },
  accepted: { label: "Assigné", color: "#4A9EFF", bg: "rgba(74,158,255,0.1)" },
  en_route: { label: "En route", color: "#4A9EFF", bg: "rgba(74,158,255,0.1)" },
  on_site: { label: "Sur place", color: "#FF6B35", bg: "rgba(255,107,53,0.1)" },
  in_progress: { label: "En cours", color: "#FF6B35", bg: "rgba(255,107,53,0.1)" },
  completed: { label: "Terminée", color: "#22C55E", bg: "rgba(34,197,94,0.1)" },
  cancelled: { label: "Annulée", color: "#EF4444", bg: "rgba(239,68,68,0.1)" },
};

const BREAKDOWN_LABELS: Record<string, string> = {
  battery: "Batterie",
  tire: "Pneu crevé",
  fuel: "Panne carburant",
  tow: "Remorquage",
  accident: "Accident",
  other: "Autre",
};

type FilterStatus = "active" | "completed" | "cancelled" | "all";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function formatEur(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n || 0);
}

export default function Missions() {
  const [filter, setFilter] = useState<FilterStatus>("active");

  const { data: missions, isLoading } = useQuery({
    queryKey: ["adminMissions"],
    queryFn: api.missions,
    refetchInterval: 30_000,
  });

  const filtered = (missions || []).filter((m: any) => {
    if (filter === "active") return ["awaiting_provider_acceptance", "accepted", "en_route", "on_site", "in_progress"].includes(m.status);
    if (filter === "completed") return m.status === "completed";
    if (filter === "cancelled") return m.status === "cancelled";
    return true;
  });

  const counts = {
    active: (missions || []).filter((m: any) => ["awaiting_provider_acceptance", "accepted", "en_route", "on_site", "in_progress"].includes(m.status)).length,
    completed: (missions || []).filter((m: any) => m.status === "completed").length,
    cancelled: (missions || []).filter((m: any) => m.status === "cancelled").length,
    all: (missions || []).length,
  };

  const FILTERS: { key: FilterStatus; label: string }[] = [
    { key: "active", label: `Actives (${counts.active})` },
    { key: "completed", label: `Terminées (${counts.completed})` },
    { key: "cancelled", label: `Annulées (${counts.cancelled})` },
    { key: "all", label: `Toutes (${counts.all})` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Missions</h2>
        <p className="text-sm text-[#8A8A9E]">Suivi en temps réel de toutes les missions</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              filter === key
                ? "bg-[#FF6B35]/12 text-[#FF6B35] border border-[#FF6B35]/25"
                : "text-[#8A8A9E] border border-[#1a1a28] hover:text-white hover:border-[#2a2a3a]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !filtered.length ? (
        <div className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-12 text-center">
          <List size={32} className="text-[#8A8A9E] mx-auto mb-3 opacity-40" />
          <div className="text-[#8A8A9E] text-sm">Aucune mission dans cette catégorie</div>
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((m: any) => {
            const st = STATUS_MAP[m.status] || { label: m.status, color: "#8A8A9E", bg: "rgba(138,138,158,0.1)" };
            return (
              <div key={m.id} className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                    style={{ backgroundColor: st.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span className="text-xs font-mono text-[#8A8A9E]">
                        {m.id.slice(0, 8)}
                      </span>
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{ color: st.color, backgroundColor: st.bg }}
                      >
                        {st.label}
                      </span>
                      {m.paymentStatus === "paid" && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full text-green-400 bg-green-500/10">
                          Payé
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-y-1.5 gap-x-6">
                      <div className="flex items-center gap-2 text-xs text-[#8A8A9E]">
                        <MapPin size={12} className="flex-shrink-0" />
                        <span className="truncate">
                          {BREAKDOWN_LABELS[m.request?.breakdownType] || "Dépannage"} — {m.request?.address?.slice(0, 35) || "Adresse inconnue"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#8A8A9E]">
                        <User size={12} />
                        <span>{m.client?.fullName || "Client inconnu"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#8A8A9E]">
                        <Truck size={12} />
                        <span>{m.provider?.companyName || m.provider?.fullName || "Sans prestataire"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#8A8A9E]">
                        <Clock size={12} />
                        <span>{formatDate(m.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <div className="text-sm font-bold text-white">{formatEur(m.priceTTC || 0)}</div>
                    <div className="text-xs text-[#8A8A9E]">TTC</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
