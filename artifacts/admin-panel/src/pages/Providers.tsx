import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { useState } from "react";
import {
  Check, X, Filter, Truck, CheckCircle, XCircle, Clock,
  ChevronDown, ChevronUp, Star, FileText, Phone, MapPin,
  Shield, AlertTriangle, Eye, Ban, Bell
} from "lucide-react";

const STATUS_COLORS: Record<string, { text: string; bg: string; border: string }> = {
  pending: { text: "#F59E0B", bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.2)" },
  approved: { text: "#22C55E", bg: "rgba(34,197,94,0.08)", border: "rgba(34,197,94,0.2)" },
  rejected: { text: "#EF4444", bg: "rgba(239,68,68,0.08)", border: "rgba(239,68,68,0.2)" },
};
const STATUS_LABELS: Record<string, string> = { pending: "En attente", approved: "Approuvé", rejected: "Rejeté / Suspendu" };
const DOC_LABELS: Record<string, string> = { kbis: "Kbis", insurance: "Assurance", id_card: "CNI", driver_license: "Permis", vehicle_registration: "Carte grise", professional_card: "Carte pro" };

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}
function formatEur(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n || 0);
}

export default function Providers() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("all");
  const [rejectModal, setRejectModal] = useState<{ id: string; name: string; type: "reject" | "suspend" } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notifyModal, setNotifyModal] = useState<any | null>(null);
  const [notifyTitle, setNotifyTitle] = useState("");
  const [notifyBody, setNotifyBody] = useState("");

  const { data: providers, isLoading } = useQuery({
    queryKey: ["adminProviders", filter],
    queryFn: () => api.providers(filter === "all" ? undefined : filter),
  });

  const approveMut = useMutation({
    mutationFn: (id: string) => api.approveProvider(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["adminProviders"] }),
  });

  const rejectMut = useMutation({
    mutationFn: ({ id, reason, type }: any) => type === "suspend" ? api.suspendProvider(id, reason) : api.rejectProvider(id, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminProviders"] }); setRejectModal(null); setRejectReason(""); },
  });

  const notifyMut = useMutation({
    mutationFn: ({ id }: any) => api.notifyUser(id, notifyTitle, notifyBody),
    onSuccess: () => { setNotifyModal(null); setNotifyTitle(""); setNotifyBody(""); },
  });

  const surface = isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200 shadow-sm";
  const surface2 = isDark ? "bg-[#08080C] border-[#1a1a28]" : "bg-gray-50 border-gray-200";
  const text = isDark ? "text-white" : "text-gray-900";
  const muted = isDark ? "text-[#8A8A9E]" : "text-gray-500";
  const inputCls = `w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all ${isDark ? "bg-[#08080C] border-[#1a1a28] text-white placeholder-[#3a3a50] focus:border-[#FF6B35]/50" : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-[#FF6B35]/50"}`;

  const filters = ["all", "pending", "approved", "rejected"];
  const filterLabels: Record<string, string> = { all: "Tous", pending: "En attente", approved: "Approuvés", rejected: "Rejetés" };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className={`text-xl font-black mb-1 ${text}`}>Prestataires</h2>
          <p className={`text-sm ${muted}`}>Validation, documents, suspension et suivi des dépanneurs</p>
        </div>
        {providers && (
          <div className={`text-sm font-bold px-3 py-1.5 rounded-xl border ${surface2}`}>
            <span className={text}>{providers.length}</span>
            <span className={`ml-1 ${muted}`}>prestataires</span>
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        {filters.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
              filter === f ? "bg-[#FF6B35]/12 text-[#FF6B35] border-[#FF6B35]/25"
              : isDark ? "text-[#8A8A9E] border-[#1a1a28] hover:text-white" : "text-gray-500 border-gray-200 hover:text-gray-900"
            }`}
          >
            <Filter size={11} />
            {filterLabels[f]}
            {f === "pending" && providers?.filter((p: any) => p.status === "pending").length
              ? <span className="bg-amber-400 text-black text-[9px] font-bold px-1.5 py-0.5 rounded-full ml-1">
                  {providers.filter((p: any) => p.status === "pending").length}
                </span>
              : null}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !providers?.length ? (
        <div className={`rounded-2xl p-12 text-center border ${surface}`}>
          <Truck size={32} className={`mx-auto mb-3 opacity-40 ${muted}`} />
          <div className={`text-sm ${muted}`}>Aucun prestataire dans cette catégorie</div>
        </div>
      ) : (
        <div className="space-y-3">
          {providers.map((p: any) => {
            const sc = STATUS_COLORS[p.status] || STATUS_COLORS.pending;
            const isExp = expandedId === p.id;
            return (
              <div key={p.id} className={`rounded-2xl border overflow-hidden ${surface}`}>
                <div className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#FF6B35]/10 border border-[#FF6B35]/20 flex items-center justify-center flex-shrink-0">
                      <Truck size={20} className="text-[#FF6B35]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-sm font-bold ${text}`}>{p.companyName}</span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ color: sc.text, backgroundColor: sc.bg, border: `1px solid ${sc.border}` }}>
                          {STATUS_LABELS[p.status] || p.status}
                        </span>
                        {p.documents?.length > 0 && (
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${isDark ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" : "bg-blue-50 text-blue-600 border border-blue-200"}`}>
                            {p.documents.length} doc{p.documents.length > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      <div className={`flex flex-wrap gap-3 mt-1.5 text-xs ${muted}`}>
                        <span className="flex items-center gap-1"><Phone size={10} />{p.user?.phone || p.phone || "—"}</span>
                        {p.address && <span className="flex items-center gap-1"><MapPin size={10} />{p.address}</span>}
                      </div>
                      <div className="flex gap-4 mt-2">
                        <span className={`text-xs ${muted}`}>Missions: <span className={`font-bold ${text}`}>{p.missionCount || p.totalAccepted || 0}</span></span>
                        <span className={`text-xs ${muted}`}>✓ {p.completedMissions || 0}</span>
                        {p.averageRating && (
                          <span className="text-xs flex items-center gap-0.5 text-amber-400">
                            <Star size={10} fill="currentColor" /> {p.averageRating} ({p.ratingCount})
                          </span>
                        )}
                        <span className={`text-xs ${muted}`}>Gains: <span className={`font-bold ${text}`}>{formatEur(p.totalEarnings || 0)}</span></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap justify-end">
                      {p.status === "pending" && (
                        <>
                          <button onClick={() => approveMut.mutate(p.id)} disabled={approveMut.isPending}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/18 transition-all disabled:opacity-50">
                            <Check size={12} /> Approuver
                          </button>
                          <button onClick={() => setRejectModal({ id: p.id, name: p.companyName, type: "reject" })}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/15 transition-all">
                            <X size={12} /> Rejeter
                          </button>
                        </>
                      )}
                      {p.status === "approved" && (
                        <button onClick={() => setRejectModal({ id: p.id, name: p.companyName, type: "suspend" })}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${isDark ? "bg-white/5 border border-[#2a2a3a] text-[#8A8A9E] hover:text-red-400 hover:bg-red-500/8 hover:border-red-500/20" : "bg-gray-100 border border-gray-200 text-gray-500 hover:text-red-500 hover:bg-red-50"}`}>
                          <Ban size={12} /> Suspendre
                        </button>
                      )}
                      {p.user?.id && (
                        <button onClick={() => { setNotifyModal(p); }}
                          className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`} title="Notifier">
                          <Bell size={13} />
                        </button>
                      )}
                      <button onClick={() => setExpandedId(isExp ? null : p.id)}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`}>
                        {isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>
                  </div>
                </div>

                {isExp && (
                  <div className={`border-t px-5 pb-5 pt-4 ${isDark ? "border-[#1a1a28]" : "border-gray-100"}`}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className={`text-xs font-semibold uppercase tracking-wider mb-2 ${muted}`}>Informations</div>
                        <div className={`space-y-2 p-3 rounded-xl border text-xs ${surface2}`}>
                          <div className="flex justify-between"><span className={muted}>Email</span><span className={`font-medium ${text}`}>{p.user?.email || "—"}</span></div>
                          <div className="flex justify-between"><span className={muted}>Rayon</span><span className={`font-medium ${text}`}>{p.serviceRadius ? `${p.serviceRadius} km` : "—"}</span></div>
                          <div className="flex justify-between"><span className={muted}>Inscrit</span><span className={`font-medium ${text}`}>{p.createdAt ? formatDate(p.createdAt) : "—"}</span></div>
                          <div className="flex justify-between"><span className={muted}>Services</span><span className={`font-medium ${text} text-right max-w-[60%]`}>{p.services?.join(", ") || "—"}</span></div>
                        </div>
                      </div>
                      <div>
                        <div className={`text-xs font-semibold uppercase tracking-wider mb-2 ${muted}`}>Documents ({p.documents?.length || 0})</div>
                        {p.documents?.length === 0 ? (
                          <div className={`p-3 rounded-xl border text-xs text-center ${surface2} ${muted}`}>Aucun document uploadé</div>
                        ) : (
                          <div className="space-y-2">
                            {(p.documents || []).map((doc: any) => (
                              <div key={doc.id} className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs ${surface2}`}>
                                <FileText size={12} className="text-[#4A9EFF] flex-shrink-0" />
                                <span className={`flex-1 ${text}`}>{DOC_LABELS[doc.type] || doc.type}</span>
                                {doc.fileUrl ? (
                                  <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-[#4A9EFF] hover:underline font-medium">
                                    <Eye size={11} /> Voir
                                  </a>
                                ) : <span className={muted}>Pas de fichier</span>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {p.recentMissions?.length > 0 && (
                      <div className="mt-4">
                        <div className={`text-xs font-semibold uppercase tracking-wider mb-2 ${muted}`}>Missions récentes</div>
                        <div className="space-y-1.5">
                          {p.recentMissions.slice(0, 5).map((m: any) => (
                            <div key={m.id} className={`flex items-center gap-3 p-2.5 rounded-xl border text-xs ${surface2}`}>
                              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: m.status === "completed" ? "#22C55E" : m.status === "cancelled" ? "#EF4444" : "#F59E0B" }} />
                              <span className={`flex-1 ${muted}`}>{m.id.slice(0, 8)}…</span>
                              <span className={text}>{formatEur(m.priceTTC)}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${m.status === "completed" ? "text-green-400 bg-green-500/10" : m.status === "cancelled" ? "text-red-400 bg-red-500/10" : "text-amber-400 bg-amber-500/10"}`}>{m.status}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setRejectModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                {rejectModal.type === "suspend" ? <Ban size={18} className="text-red-400" /> : <AlertTriangle size={18} className="text-red-400" />}
              </div>
              <div>
                <h3 className={`text-base font-bold ${text}`}>{rejectModal.type === "suspend" ? "Suspendre" : "Rejeter"} ce prestataire</h3>
                <p className={`text-xs ${muted}`}>{rejectModal.name}</p>
              </div>
            </div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Motif</label>
            <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)}
              placeholder="Documents manquants, comportement signalé..."
              rows={3} className={`${inputCls} !h-auto resize-none`} />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setRejectModal(null)} className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button
                onClick={() => rejectMut.mutate({ id: rejectModal.id, reason: rejectReason, type: rejectModal.type })}
                disabled={!rejectReason.trim() || rejectMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-red-500/15 border border-red-500/25 text-red-400 hover:bg-red-500/20 disabled:opacity-40 transition-all"
              >
                {rejectMut.isPending ? "…" : rejectModal.type === "suspend" ? "Suspendre" : "Confirmer le rejet"}
              </button>
            </div>
          </div>
        </div>
      )}

      {notifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setNotifyModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <h3 className={`text-base font-bold mb-1 ${text}`}>Notifier le prestataire</h3>
            <p className={`text-xs mb-4 ${muted}`}>{notifyModal.companyName}</p>
            <div className="space-y-3">
              <input value={notifyTitle} onChange={e => setNotifyTitle(e.target.value)} placeholder="Titre de la notification" className={inputCls} />
              <textarea value={notifyBody} onChange={e => setNotifyBody(e.target.value)} placeholder="Message..." rows={3} className={`${inputCls} !h-auto resize-none`} />
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setNotifyModal(null)} className={`flex-1 h-10 rounded-xl text-sm border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button onClick={() => notifyMut.mutate({ id: notifyModal.user?.id || notifyModal.userId })}
                disabled={!notifyTitle || !notifyBody || notifyMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-[#4A9EFF] text-white disabled:opacity-50 transition-all">
                {notifyMut.isPending ? "…" : "Envoyer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
