import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { useState } from "react";
import {
  Check, X, Filter, Truck, ChevronDown, ChevronUp, Star, FileText,
  Phone, MapPin, Shield, AlertTriangle, Eye, Ban, Bell, Euro,
  TrendingUp, CheckCircle, Clock, Mail, Radius, Layers
} from "lucide-react";

const STATUS_STYLE: Record<string, { text: string; bg: string; border: string; bar: string }> = {
  pending:  { text: "#F59E0B", bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.2)",  bar: "#F59E0B" },
  approved: { text: "#22C55E", bg: "rgba(34,197,94,0.08)",  border: "rgba(34,197,94,0.2)",   bar: "#22C55E" },
  rejected: { text: "#EF4444", bg: "rgba(239,68,68,0.08)",  border: "rgba(239,68,68,0.2)",   bar: "#EF4444" },
};
const STATUS_LABELS: Record<string, string> = {
  pending: "En attente", approved: "Approuvé", rejected: "Rejeté / Suspendu",
};
const DOC_LABELS: Record<string, string> = {
  kbis: "Kbis", insurance: "Assurance", id_card: "CNI",
  driver_license: "Permis", vehicle_registration: "Carte grise", professional_card: "Carte pro",
};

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
    mutationFn: ({ id, reason, type }: any) =>
      type === "suspend" ? api.suspendProvider(id, reason) : api.rejectProvider(id, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminProviders"] }); setRejectModal(null); setRejectReason(""); },
  });

  const notifyMut = useMutation({
    mutationFn: ({ id }: any) => api.notifyUser(id, notifyTitle, notifyBody),
    onSuccess: () => { setNotifyModal(null); setNotifyTitle(""); setNotifyBody(""); },
  });

  const surface  = isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200 shadow-sm";
  const surface2 = isDark ? "bg-[#08080C] border-[#1a1a28]" : "bg-gray-50 border-gray-100";
  const text  = isDark ? "text-white"    : "text-gray-900";
  const muted = isDark ? "text-[#8A8A9E]" : "text-gray-500";
  const inputCls = `w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all ${isDark ? "bg-[#08080C] border-[#1a1a28] text-white placeholder-[#3a3a50] focus:border-[#FF6B35]/50" : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-[#FF6B35]/50"}`;

  const pendingCount = (providers || []).filter((p: any) => p.status === "pending").length;
  const FILTERS = [
    { key: "all",      label: "Tous" },
    { key: "pending",  label: "En attente" },
    { key: "approved", label: "Approuvés" },
    { key: "rejected", label: "Rejetés" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className={`text-xl font-black mb-1 ${text}`}>Prestataires</h2>
          <p className={`text-sm ${muted}`}>Validation des dossiers, documents, suivi des dépanneurs</p>
        </div>
        {pendingCount > 0 && (
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 bg-amber-400/10 border border-amber-400/20 px-3 py-1.5 rounded-full flex-shrink-0">
            <Clock size={11} />
            {pendingCount} dossier{pendingCount > 1 ? "s" : ""} en attente
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap">
        {FILTERS.map(({ key, label }) => {
          const cnt = key === "all" ? (providers || []).length : (providers || []).filter((p: any) => p.status === key).length;
          return (
            <button key={key} onClick={() => setFilter(key)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
                filter === key
                  ? "bg-[#FF6B35]/12 text-[#FF6B35] border-[#FF6B35]/25"
                  : isDark ? "text-[#8A8A9E] border-[#1a1a28] hover:text-white" : "text-gray-500 border-gray-200 hover:text-gray-900"
              }`}>
              <Filter size={11} />
              {label}
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                filter === key ? "bg-[#FF6B35]/20 text-[#FF6B35]"
                : key === "pending" && cnt > 0 ? "bg-amber-400 text-black"
                : isDark ? "bg-white/5 text-[#8A8A9E]" : "bg-gray-100 text-gray-500"
              }`}>{cnt}</span>
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !(providers || []).length ? (
        <div className={`rounded-2xl p-12 text-center border ${surface}`}>
          <Truck size={32} className={`mx-auto mb-3 opacity-40 ${muted}`} />
          <div className={`text-sm ${muted}`}>Aucun prestataire dans cette catégorie</div>
        </div>
      ) : (
        <div className="space-y-3">
          {(providers || []).map((p: any) => {
            const sc  = STATUS_STYLE[p.status] || STATUS_STYLE.pending;
            const isExp = expandedId === p.id;
            const missions   = p.missionCount || p.totalAccepted || 0;
            const completed  = p.completedMissions || 0;
            const earnings   = p.totalEarnings || 0;
            const docCount   = p.documents?.length || 0;
            const completionRate = missions > 0 ? Math.round((completed / missions) * 100) : 0;

            return (
              <div key={p.id} className={`rounded-2xl border overflow-hidden transition-all ${surface}`}>
                {/* Status bar top */}
                <div className="h-0.5 w-full" style={{ backgroundColor: sc.bar, opacity: 0.6 }} />

                <div className="p-5">
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${sc.text}12`, border: `1.5px solid ${sc.text}25` }}>
                        <Truck size={22} style={{ color: sc.text }} />
                      </div>
                      {p.averageRating && (
                        <div className="absolute -bottom-1 -right-1 flex items-center gap-0.5 bg-amber-400 text-black text-[9px] font-black px-1 py-0.5 rounded-full">
                          <Star size={7} fill="currentColor" />{Number(p.averageRating).toFixed(1)}
                        </div>
                      )}
                    </div>

                    {/* Main info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span className={`text-base font-bold ${text}`}>{p.companyName || p.fullName || "Sans nom"}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ color: sc.text, backgroundColor: sc.bg, border: `1px solid ${sc.border}` }}>
                          {STATUS_LABELS[p.status] || p.status}
                        </span>
                        {docCount > 0 && (
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${isDark ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" : "bg-blue-50 text-blue-600 border border-blue-200"}`}>
                            <FileText size={9} />{docCount} doc{docCount > 1 ? "s" : ""}
                          </span>
                        )}
                        {p.isBlocked && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 bg-red-500/10 text-red-400 border border-red-500/20">
                            <Ban size={9} /> Bloqué
                          </span>
                        )}
                      </div>

                      <div className={`flex flex-wrap items-center gap-3 text-xs ${muted} mb-2.5`}>
                        {(p.user?.phone || p.phone) && (
                          <span className="flex items-center gap-1"><Phone size={10} />{p.user?.phone || p.phone}</span>
                        )}
                        {p.user?.email && (
                          <span className="flex items-center gap-1 truncate max-w-[180px]"><Mail size={10} />{p.user.email}</span>
                        )}
                        {p.serviceRadius && (
                          <span className="flex items-center gap-1"><Radius size={10} />{p.serviceRadius} km</span>
                        )}
                        {p.address && (
                          <span className="flex items-center gap-1 truncate max-w-[160px]"><MapPin size={10} />{p.address}</span>
                        )}
                      </div>

                      {/* KPI row */}
                      <div className={`flex items-center gap-1 flex-wrap`}>
                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border ${isDark ? "bg-white/3 border-[#1a1a28]" : "bg-gray-50 border-gray-100"}`}>
                          <Layers size={10} className={muted} />
                          <span className={muted}>Missions</span>
                          <span className={`font-bold ${text}`}>{missions}</span>
                        </div>
                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border ${isDark ? "bg-white/3 border-[#1a1a28]" : "bg-gray-50 border-gray-100"}`}>
                          <CheckCircle size={10} className="text-green-400" />
                          <span className={muted}>Terminées</span>
                          <span className="font-bold text-green-400">{completed}</span>
                          {missions > 0 && <span className={`text-[10px] ${muted}`}>({completionRate}%)</span>}
                        </div>
                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border ${isDark ? "bg-white/3 border-[#1a1a28]" : "bg-gray-50 border-gray-100"}`}>
                          <Euro size={10} className="text-[#FF6B35]" />
                          <span className={muted}>Gains</span>
                          <span className="font-bold text-[#FF6B35]">{formatEur(earnings)}</span>
                        </div>
                        {p.createdAt && (
                          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border ${isDark ? "bg-white/3 border-[#1a1a28]" : "bg-gray-50 border-gray-100"}`}>
                            <Clock size={10} className={muted} />
                            <span className={muted}>Inscrit</span>
                            <span className={`font-medium ${text}`}>{formatDate(p.createdAt)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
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
                      {p.status === "rejected" && (
                        <button onClick={() => approveMut.mutate(p.id)} disabled={approveMut.isPending}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/18 transition-all disabled:opacity-50">
                          <Check size={12} /> Réactiver
                        </button>
                      )}
                      {p.user?.id && (
                        <button onClick={() => setNotifyModal(p)} title="Notifier le prestataire"
                          className={`w-8 h-8 flex items-center justify-center rounded-xl transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white border border-[#1a1a28]" : "bg-gray-100 hover:bg-gray-200 text-gray-500 border border-gray-200"}`}>
                          <Bell size={13} />
                        </button>
                      )}
                      <button onClick={() => setExpandedId(isExp ? null : p.id)}
                        className={`w-8 h-8 flex items-center justify-center rounded-xl transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white border border-[#1a1a28]" : "bg-gray-100 hover:bg-gray-200 text-gray-500 border border-gray-200"}`}>
                        {isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>
                  </div>
                </div>

                {isExp && (
                  <div className={`border-t px-5 pb-5 pt-4 space-y-4 ${isDark ? "border-[#1a1a28]" : "border-gray-100"}`}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Informations */}
                      <div>
                        <div className={`text-[10px] font-bold uppercase tracking-widest mb-2 ${muted}`}>Informations</div>
                        <div className={`rounded-xl border overflow-hidden ${surface2}`}>
                          {[
                            { label: "Email", val: p.user?.email || "—" },
                            { label: "Rayon d'intervention", val: p.serviceRadius ? `${p.serviceRadius} km` : "—" },
                            { label: "Inscrit le", val: p.createdAt ? formatDate(p.createdAt) : "—" },
                            { label: "Services proposés", val: p.services?.join(", ") || "—" },
                            { label: "Adresse", val: p.address || "À compléter" },
                          ].map(({ label, val }, i, arr) => (
                            <div key={label} className={`flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs ${i < arr.length - 1 ? isDark ? "border-b border-[#1a1a28]" : "border-b border-gray-100" : ""}`}>
                              <span className={muted}>{label}</span>
                              <span className={`font-medium ${text} text-right max-w-[55%] break-words`}>{val}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Documents */}
                      <div>
                        <div className={`text-[10px] font-bold uppercase tracking-widest mb-2 ${muted}`}>
                          Documents ({docCount})
                        </div>
                        {docCount === 0 ? (
                          <div className={`rounded-xl border p-4 text-center text-xs ${surface2} ${muted}`}>
                            Aucun document soumis
                          </div>
                        ) : (
                          <div className={`rounded-xl border overflow-hidden ${surface2}`}>
                            {(p.documents || []).map((doc: any, i: number, arr: any[]) => (
                              <div key={doc.id} className={`flex items-center gap-3 px-3.5 py-2.5 text-xs ${i < arr.length - 1 ? isDark ? "border-b border-[#1a1a28]" : "border-b border-gray-100" : ""}`}>
                                <FileText size={13} className="text-[#4A9EFF] flex-shrink-0" />
                                <span className={`flex-1 font-medium ${text}`}>{DOC_LABELS[doc.type] || doc.type}</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded ${doc.status === "approved" ? "text-green-400 bg-green-500/10" : doc.status === "rejected" ? "text-red-400 bg-red-500/10" : isDark ? "text-[#8A8A9E] bg-white/5" : "text-gray-500 bg-gray-100"}`}>
                                  {doc.status === "approved" ? "Validé" : doc.status === "rejected" ? "Refusé" : "En attente"}
                                </span>
                                {doc.fileUrl ? (
                                  <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-[#4A9EFF] hover:text-[#4A9EFF]/80 font-semibold transition-colors">
                                    <Eye size={11} /> Voir
                                  </a>
                                ) : (
                                  <span className={`${muted} text-[10px]`}>Pas de fichier</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Quick stats */}
                        <div className="grid grid-cols-3 gap-2 mt-2">
                          {[
                            { label: "Note", val: p.averageRating ? `${Number(p.averageRating).toFixed(1)} / 5` : "—", color: "#F59E0B" },
                            { label: "Avis", val: p.ratingCount || 0, color: "#4A9EFF" },
                            { label: "Taux", val: missions ? `${completionRate}%` : "—", color: "#22C55E" },
                          ].map(({ label, val, color }) => (
                            <div key={label} className={`p-2.5 rounded-xl border text-center ${surface2}`}>
                              <div className="text-sm font-black" style={{ color }}>{val}</div>
                              <div className={`text-[10px] mt-0.5 ${muted}`}>{label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Recent missions */}
                    {p.recentMissions?.length > 0 && (
                      <div>
                        <div className={`text-[10px] font-bold uppercase tracking-widest mb-2 ${muted}`}>Missions récentes</div>
                        <div className={`rounded-xl border overflow-hidden ${surface2}`}>
                          {p.recentMissions.slice(0, 5).map((m: any, i: number, arr: any[]) => (
                            <div key={m.id} className={`flex items-center gap-3 px-3.5 py-2.5 text-xs ${i < arr.length - 1 ? isDark ? "border-b border-[#1a1a28]" : "border-b border-gray-100" : ""}`}>
                              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: m.status === "completed" ? "#22C55E" : m.status === "cancelled" ? "#EF4444" : "#F59E0B" }} />
                              <span className={`${muted} font-mono`}>{m.id?.slice(0, 8)}…</span>
                              <span className={`flex-1 ${text} font-medium`}>{formatEur(m.priceTTC)}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${m.status === "completed" ? "text-green-400 bg-green-500/10" : m.status === "cancelled" ? "text-red-400 bg-red-500/10" : "text-amber-400 bg-amber-500/10"}`}>
                                {m.status === "completed" ? "Terminée" : m.status === "cancelled" ? "Annulée" : "En cours"}
                              </span>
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

      {/* Reject/Suspend modal */}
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
              placeholder="Documents manquants, comportement signalé..." rows={3}
              className={`${inputCls} !h-auto resize-none`} />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setRejectModal(null)}
                className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>
                Annuler
              </button>
              <button
                onClick={() => rejectMut.mutate({ id: rejectModal.id, reason: rejectReason, type: rejectModal.type })}
                disabled={!rejectReason.trim() || rejectMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-red-500/15 border border-red-500/25 text-red-400 hover:bg-red-500/20 disabled:opacity-40 transition-all">
                {rejectMut.isPending ? "…" : rejectModal.type === "suspend" ? "Suspendre" : "Confirmer le rejet"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notify modal */}
      {notifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setNotifyModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#4A9EFF]/10 border border-[#4A9EFF]/20 flex items-center justify-center">
                <Bell size={18} className="text-[#4A9EFF]" />
              </div>
              <div>
                <h3 className={`text-base font-bold ${text}`}>Notifier le prestataire</h3>
                <p className={`text-xs ${muted}`}>{notifyModal.companyName}</p>
              </div>
            </div>
            <div className="space-y-3">
              <input value={notifyTitle} onChange={e => setNotifyTitle(e.target.value)}
                placeholder="Titre de la notification" className={inputCls} />
              <textarea value={notifyBody} onChange={e => setNotifyBody(e.target.value)}
                placeholder="Message…" rows={3} className={`${inputCls} !h-auto resize-none`} />
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setNotifyModal(null)}
                className={`flex-1 h-10 rounded-xl text-sm border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>
                Annuler
              </button>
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
