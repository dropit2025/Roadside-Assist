import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";
import { Check, X, Filter, Truck, Clock, CheckCircle, XCircle, ChevronDown } from "lucide-react";

type FilterStatus = "all" | "pending" | "approved" | "rejected";

const FILTER_LABELS: Record<FilterStatus, string> = {
  all: "Tous",
  pending: "En attente",
  approved: "Approuvés",
  rejected: "Rejetés",
};

const STATUS_COLORS: Record<string, { text: string; bg: string; border: string }> = {
  pending: { text: "#F59E0B", bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.2)" },
  approved: { text: "#22C55E", bg: "rgba(34,197,94,0.08)", border: "rgba(34,197,94,0.2)" },
  rejected: { text: "#EF4444", bg: "rgba(239,68,68,0.08)", border: "rgba(239,68,68,0.2)" },
};

const STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  approved: "Approuvé",
  rejected: "Rejeté",
};

export default function Providers() {
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [rejectModal, setRejectModal] = useState<{ id: string; name: string } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const qc = useQueryClient();

  const { data: providers, isLoading } = useQuery({
    queryKey: ["adminProviders", filter],
    queryFn: () => api.providers(filter === "all" ? undefined : filter),
  });

  const approveMut = useMutation({
    mutationFn: (id: string) => api.approveProvider(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["adminProviders"] }),
  });

  const rejectMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => api.rejectProvider(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["adminProviders"] });
      setRejectModal(null);
      setRejectReason("");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Prestataires</h2>
          <p className="text-sm text-[#8A8A9E]">Gestion et validation des prestataires</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {(["all", "pending", "approved", "rejected"] as FilterStatus[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
              filter === f
                ? "bg-[#FF6B35]/12 text-[#FF6B35] border border-[#FF6B35]/25"
                : "text-[#8A8A9E] border border-[#1a1a28] hover:text-white hover:border-[#2a2a3a]"
            }`}
          >
            <Filter size={11} />
            {FILTER_LABELS[f]}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !providers?.length ? (
        <div className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-12 text-center">
          <Truck size={32} className="text-[#8A8A9E] mx-auto mb-3 opacity-40" />
          <div className="text-[#8A8A9E] text-sm">Aucun prestataire dans cette catégorie</div>
        </div>
      ) : (
        <div className="grid gap-4">
          {providers.map((p: any) => {
            const colors = STATUS_COLORS[p.status] || STATUS_COLORS.pending;
            return (
              <div key={p.id} className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#FF6B35]/10 border border-[#FF6B35]/20 flex items-center justify-center flex-shrink-0">
                    <Truck size={20} className="text-[#FF6B35]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="text-sm font-semibold text-white">{p.companyName}</div>
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{ color: colors.text, backgroundColor: colors.bg, border: `1px solid ${colors.border}` }}
                      >
                        {STATUS_LABELS[p.status] || p.status}
                      </span>
                    </div>
                    <div className="text-xs text-[#8A8A9E] mt-1">{p.phone} · {p.address}</div>
                    <div className="flex gap-4 mt-2">
                      <div className="text-xs text-[#8A8A9E]">
                        <span className="text-white font-medium">{p.totalAccepted || 0}</span> missions
                      </div>
                      <div className="text-xs text-[#8A8A9E]">
                        Note: <span className="text-white font-medium">{p.averageRating ? `${Number(p.averageRating).toFixed(1)}/5` : "–"}</span>
                      </div>
                      <div className="text-xs text-[#8A8A9E]">
                        Taux: <span className="text-white font-medium">
                          {p.acceptanceRate ? `${(Number(p.acceptanceRate) * 100).toFixed(0)}%` : "–"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {p.status === "pending" && (
                    <div className="flex gap-2 flex-shrink-0">
                      <button
                        onClick={() => approveMut.mutate(p.id)}
                        disabled={approveMut.isPending}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/15 transition-all disabled:opacity-50"
                      >
                        <Check size={13} /> Approuver
                      </button>
                      <button
                        onClick={() => setRejectModal({ id: p.id, name: p.companyName })}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/15 transition-all"
                      >
                        <X size={13} /> Rejeter
                      </button>
                    </div>
                  )}
                  {p.status === "approved" && (
                    <CheckCircle size={18} className="text-green-500 flex-shrink-0 mt-1" />
                  )}
                  {p.status === "rejected" && (
                    <XCircle size={18} className="text-red-500 flex-shrink-0 mt-1" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setRejectModal(null)} />
          <div className="relative bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-6 w-full max-w-md">
            <h3 className="text-base font-bold text-white mb-1">Rejeter ce prestataire</h3>
            <p className="text-sm text-[#8A8A9E] mb-4">{rejectModal.name}</p>
            <label className="block text-xs font-semibold text-[#8A8A9E] uppercase tracking-wider mb-2">
              Motif de rejet
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Documents manquants, informations incorrectes..."
              rows={3}
              className="w-full bg-[#08080C] border border-[#1f1f30] rounded-xl p-3 text-sm text-white placeholder-[#3a3a50] focus:outline-none focus:border-[#FF6B35]/50 resize-none"
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setRejectModal(null)}
                className="flex-1 h-10 rounded-xl text-sm font-medium border border-[#1a1a28] text-[#8A8A9E] hover:text-white transition-all"
              >
                Annuler
              </button>
              <button
                onClick={() => rejectMut.mutate({ id: rejectModal.id, reason: rejectReason })}
                disabled={!rejectReason.trim() || rejectMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-medium bg-red-500/15 border border-red-500/25 text-red-400 hover:bg-red-500/20 transition-all disabled:opacity-40"
              >
                Confirmer le rejet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
