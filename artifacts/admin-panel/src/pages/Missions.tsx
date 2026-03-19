import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { useState } from "react";
import { List, MapPin, Clock, User, Truck, X, XCircle, Filter, ChevronDown, ChevronUp, Euro } from "lucide-react";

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
  towing: "Remorquage", flat_tire: "Crevaison", battery: "Batterie",
  fuel: "Panne sèche", lockout: "Ouverture", accident: "Accident", other: "Autre",
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function formatEur(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n || 0);
}

const ACTIVE_STATUSES = ["awaiting_provider_acceptance", "accepted", "en_route", "on_site", "in_progress"];

export default function Missions() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("active");
  const [cancelModal, setCancelModal] = useState<{ id: string } | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: missions, isLoading } = useQuery({
    queryKey: ["adminMissions"],
    queryFn: () => api.missions(),
    refetchInterval: 15_000,
  });

  const cancelMut = useMutation({
    mutationFn: ({ id, reason }: any) => api.cancelMission(id, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminMissions"] }); setCancelModal(null); setCancelReason(""); },
  });

  const filtered = (missions || []).filter((m: any) => {
    if (filter === "active") return ACTIVE_STATUSES.includes(m.status);
    if (filter === "completed") return m.status === "completed";
    if (filter === "cancelled") return m.status === "cancelled";
    return true;
  });

  const counts = {
    active: (missions || []).filter((m: any) => ACTIVE_STATUSES.includes(m.status)).length,
    completed: (missions || []).filter((m: any) => m.status === "completed").length,
    cancelled: (missions || []).filter((m: any) => m.status === "cancelled").length,
    all: (missions || []).length,
  };

  const surface = isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200 shadow-sm";
  const surface2 = isDark ? "bg-[#08080C] border-[#1a1a28]" : "bg-gray-50 border-gray-200";
  const text = isDark ? "text-white" : "text-gray-900";
  const muted = isDark ? "text-[#8A8A9E]" : "text-gray-500";
  const inputCls = `w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all ${isDark ? "bg-[#08080C] border-[#1a1a28] text-white placeholder-[#3a3a50] focus:border-[#FF6B35]/50" : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-[#FF6B35]/50"}`;

  const FILTERS = [
    { key: "active", label: `Actives`, count: counts.active },
    { key: "completed", label: `Terminées`, count: counts.completed },
    { key: "cancelled", label: `Annulées`, count: counts.cancelled },
    { key: "all", label: `Toutes`, count: counts.all },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-xl font-black mb-1 ${text}`}>Missions</h2>
          <p className={`text-sm ${muted}`}>Suivi temps réel · annulation admin · détail complet</p>
        </div>
        {counts.active > 0 && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FF6B35] bg-[#FF6B35]/10 border border-[#FF6B35]/20 px-3 py-1.5 rounded-full">
            <div className="w-1.5 h-1.5 bg-[#FF6B35] rounded-full animate-pulse" />
            {counts.active} active{counts.active > 1 ? "s" : ""}
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        {FILTERS.map(({ key, label, count }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
              filter === key ? "bg-[#FF6B35]/12 text-[#FF6B35] border-[#FF6B35]/25"
              : isDark ? "text-[#8A8A9E] border-[#1a1a28] hover:text-white" : "text-gray-500 border-gray-200 hover:text-gray-900"
            }`}
          >
            <Filter size={11} />
            {label}
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${filter === key ? "bg-[#FF6B35]/20 text-[#FF6B35]" : isDark ? "bg-white/5 text-[#8A8A9E]" : "bg-gray-100 text-gray-500"}`}>
              {count}
            </span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !filtered.length ? (
        <div className={`rounded-2xl p-12 text-center border ${surface}`}>
          <List size={32} className={`mx-auto mb-3 opacity-40 ${muted}`} />
          <div className={`text-sm ${muted}`}>Aucune mission dans cette catégorie</div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((m: any) => {
            const st = STATUS_MAP[m.status] || { label: m.status, color: "#8A8A9E", bg: "rgba(138,138,158,0.1)" };
            const isExp = expandedId === m.id;
            const canCancel = ACTIVE_STATUSES.includes(m.status);
            return (
              <div key={m.id} className={`rounded-2xl border overflow-hidden ${surface}`}>
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5" style={{ backgroundColor: st.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <span className={`text-xs font-mono ${muted}`}>{m.id.slice(0, 10)}…</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ color: st.color, backgroundColor: st.bg }}>{st.label}</span>
                        {m.paymentStatus === "paid" && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-green-400 bg-green-500/10">Payé</span>
                        )}
                        {m.request?.breakdownType === "accident" && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-red-400 bg-red-500/10">Accident</span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                        <span className={`flex items-center gap-1.5 text-xs ${muted}`}>
                          <MapPin size={11} className="flex-shrink-0" />
                          <span className="truncate">{BREAKDOWN_LABELS[m.request?.breakdownType] || "Dépannage"} — {m.request?.address?.slice(0, 35) || "—"}</span>
                        </span>
                        <span className={`flex items-center gap-1.5 text-xs ${muted}`}>
                          <User size={11} className="flex-shrink-0" />
                          {m.client?.fullName || "Client inconnu"} {m.client?.email ? `(${m.client.email})` : ""}
                        </span>
                        <span className={`flex items-center gap-1.5 text-xs ${muted}`}>
                          <Truck size={11} className="flex-shrink-0" />
                          {m.provider?.companyName || m.provider?.fullName || "Sans prestataire"}
                        </span>
                        <span className={`flex items-center gap-1.5 text-xs ${muted}`}>
                          <Clock size={11} className="flex-shrink-0" />
                          {formatDate(m.createdAt)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <div className="text-right mr-2">
                        <div className={`text-sm font-black ${text}`}>{formatEur(m.priceTTC || 0)}</div>
                        {m.cancelFee > 0 && <div className="text-[10px] text-red-400">+{formatEur(m.cancelFee)} annulation</div>}
                      </div>
                      {canCancel && (
                        <button
                          onClick={() => setCancelModal({ id: m.id })}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-red-500/8 border border-red-500/15 text-red-400 hover:bg-red-500/15 transition-all"
                          title="Annuler cette mission"
                        >
                          <XCircle size={12} /> Annuler
                        </button>
                      )}
                      <button
                        onClick={() => setExpandedId(isExp ? null : m.id)}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`}
                      >
                        {isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>
                  </div>
                </div>

                {isExp && (
                  <div className={`border-t px-4 pb-4 pt-3 ${isDark ? "border-[#1a1a28]" : "border-gray-100"}`}>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { label: "Prix HT", value: formatEur(m.priceHT || 0) },
                        { label: "Prix TTC", value: formatEur(m.priceTTC || 0) },
                        { label: "Frais annulation", value: formatEur(m.cancelFee || 0), color: m.cancelFee ? "#EF4444" : undefined },
                        { label: "Paiement", value: m.paymentStatus || "—" },
                      ].map(({ label, value, color }) => (
                        <div key={label} className={`p-3 rounded-xl border text-xs ${surface2}`}>
                          <div className={muted}>{label}</div>
                          <div className={`font-bold mt-0.5 ${text}`} style={color ? { color } : undefined}>{value}</div>
                        </div>
                      ))}
                    </div>
                    {m.request?.description && (
                      <div className={`mt-3 p-3 rounded-xl border text-xs ${surface2}`}>
                        <div className={`${muted} mb-1`}>Description client</div>
                        <div className={text}>{m.request.description}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {cancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setCancelModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <XCircle size={18} className="text-red-400" />
              </div>
              <div>
                <h3 className={`text-base font-bold ${text}`}>Annuler la mission</h3>
                <p className={`text-xs ${muted}`}>Cette action notifiera client et prestataire</p>
              </div>
            </div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Motif d'annulation</label>
            <textarea
              value={cancelReason}
              onChange={e => setCancelReason(e.target.value)}
              placeholder="Raison de l'annulation administrative..."
              rows={3}
              className={`${inputCls} !h-auto resize-none`}
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setCancelModal(null)} className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button
                onClick={() => cancelMut.mutate({ id: cancelModal.id, reason: cancelReason })}
                disabled={!cancelReason.trim() || cancelMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-red-500/15 border border-red-500/25 text-red-400 hover:bg-red-500/20 disabled:opacity-40 transition-all"
              >
                {cancelMut.isPending ? "…" : "Confirmer l'annulation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
