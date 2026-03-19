import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { useState } from "react";
import {
  RefreshCw, CheckCircle, XCircle, Euro, AlertTriangle,
  Filter, ChevronDown, ChevronUp, MessageSquare, Clock,
  User, Truck, Percent, Info, Ban, ShieldCheck, FileWarning
} from "lucide-react";

const PAYMENT_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  unpaid:     { label: "Non payé",     color: "#8A8A9E", bg: "rgba(138,138,158,0.1)"  },
  processing: { label: "En traitement",color: "#4A9EFF", bg: "rgba(74,158,255,0.1)"  },
  paid:       { label: "Payé",         color: "#22C55E", bg: "rgba(34,197,94,0.1)"   },
  failed:     { label: "Annulé",       color: "#EF4444", bg: "rgba(239,68,68,0.1)"   },
  refunded:   { label: "Remboursé",    color: "#A78BFA", bg: "rgba(167,139,250,0.1)" },
};

const DISPUTE_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  open:         { label: "Ouvert",       color: "#F59E0B", bg: "rgba(245,158,11,0.1)"  },
  under_review: { label: "En examen",   color: "#4A9EFF", bg: "rgba(74,158,255,0.1)"  },
  resolved:     { label: "Résolu",      color: "#22C55E", bg: "rgba(34,197,94,0.1)"   },
  rejected:     { label: "Rejeté",      color: "#EF4444", bg: "rgba(239,68,68,0.1)"   },
};

const DISPUTE_TYPES: Record<string, string> = {
  quality_issue: "Qualité du service",
  pricing_issue: "Problème de tarification",
  damage:        "Dommages",
  no_show:       "Prestataire absent",
  other:         "Autre",
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function formatEur(n: number | null) {
  if (n == null) return "—";
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n);
}

export default function Refunds() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const qc = useQueryClient();
  const [tab, setTab] = useState<"payments" | "disputes">("payments");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [refundModal, setRefundModal]   = useState<any | null>(null);
  const [cancelModal, setCancelModal]   = useState<any | null>(null);
  const [approveModal, setApproveModal] = useState<any | null>(null);
  const [disputeModal, setDisputeModal] = useState<any | null>(null);

  const [refundPercent, setRefundPercent] = useState<number>(100);
  const [refundReason, setRefundReason]   = useState("");
  const [cancelReason, setCancelReason]   = useState("");
  const [approveNote, setApproveNote]     = useState("");
  const [disputeStatus, setDisputeStatus] = useState("");
  const [disputeNote, setDisputeNote]     = useState("");

  const { data: payments, isLoading: paymentsLoading } = useQuery({
    queryKey: ["adminRefunds"],
    queryFn: () => api.refunds(),
    refetchInterval: 30_000,
  });

  const { data: disputes, isLoading: disputesLoading } = useQuery({
    queryKey: ["adminDisputes"],
    queryFn: () => api.disputes(),
    refetchInterval: 30_000,
  });

  const refundMut = useMutation({
    mutationFn: ({ id, percent, reason }: any) => api.refundPayment(id, percent, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminRefunds"] }); setRefundModal(null); setRefundPercent(100); setRefundReason(""); },
  });
  const cancelMut = useMutation({
    mutationFn: ({ id, reason }: any) => api.cancelPayment(id, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminRefunds"] }); setCancelModal(null); setCancelReason(""); },
  });
  const approveMut = useMutation({
    mutationFn: ({ id, note }: any) => api.approvePayment(id, note),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminRefunds"] }); setApproveModal(null); setApproveNote(""); },
  });
  const disputeMut = useMutation({
    mutationFn: ({ id, status, adminNote }: any) => api.updateDispute(id, status, adminNote),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminDisputes"] }); setDisputeModal(null); setDisputeStatus(""); setDisputeNote(""); },
  });

  const filteredPayments = (payments || []).filter((p: any) => paymentFilter === "all" || p.status === paymentFilter);

  const surface  = isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200 shadow-sm";
  const surface2 = isDark ? "bg-[#08080C] border-[#1a1a28]" : "bg-gray-50 border-gray-100";
  const text  = isDark ? "text-white"    : "text-gray-900";
  const muted = isDark ? "text-[#8A8A9E]" : "text-gray-500";
  const inputCls = `w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all ${isDark ? "bg-[#08080C] border-[#1a1a28] text-white placeholder-[#3a3a50] focus:border-[#FF6B35]/50" : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-[#FF6B35]/50"}`;

  const paymentStatusCounts = {
    all:        (payments || []).length,
    unpaid:     (payments || []).filter((p: any) => p.status === "unpaid").length,
    processing: (payments || []).filter((p: any) => p.status === "processing").length,
    paid:       (payments || []).filter((p: any) => p.status === "paid").length,
    failed:     (payments || []).filter((p: any) => p.status === "failed").length,
    refunded:   (payments || []).filter((p: any) => p.status === "refunded").length,
  };

  const openDisputes = (disputes || []).filter((d: any) => d.status === "open").length;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className={`text-xl font-black mb-1 ${text}`}>Remboursements</h2>
          <p className={`text-sm ${muted}`}>Validation des paiements, remboursements partiels ou totaux, gestion des litiges</p>
        </div>
        {openDisputes > 0 && (
          <div className="flex items-center gap-2 text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-full flex-shrink-0">
            <FileWarning size={11} />
            {openDisputes} litige{openDisputes > 1 ? "s" : ""} ouvert{openDisputes > 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Tab selector */}
      <div className={`flex gap-1 p-1 rounded-2xl border w-fit ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-gray-100 border-gray-200"}`}>
        {[
          { key: "payments", label: "Paiements", icon: Euro },
          { key: "disputes", label: `Litiges${openDisputes > 0 ? ` (${openDisputes})` : ""}`, icon: MessageSquare },
        ].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              tab === key
                ? "bg-[#FF6B35] text-white shadow-sm"
                : isDark ? "text-[#8A8A9E] hover:text-white" : "text-gray-500 hover:text-gray-900"
            }`}>
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* PAIEMENTS TAB */}
      {tab === "payments" && (
        <>
          {/* Filters */}
          <div className="flex gap-2 flex-wrap">
            {Object.entries({ all: "Tous", unpaid: "Non payés", processing: "En cours", paid: "Payés", failed: "Annulés", refunded: "Remboursés" }).map(([key, label]) => {
              const cnt = paymentStatusCounts[key as keyof typeof paymentStatusCounts];
              const st  = PAYMENT_STATUS[key] || { color: "#8A8A9E", bg: "rgba(138,138,158,0.1)" };
              return (
                <button key={key} onClick={() => setPaymentFilter(key)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
                    paymentFilter === key
                      ? "bg-[#FF6B35]/12 text-[#FF6B35] border-[#FF6B35]/25"
                      : isDark ? "text-[#8A8A9E] border-[#1a1a28] hover:text-white" : "text-gray-500 border-gray-200 hover:text-gray-900"
                  }`}>
                  <Filter size={11} />
                  {label}
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${paymentFilter === key ? "bg-[#FF6B35]/20 text-[#FF6B35]" : isDark ? "bg-white/5 text-[#8A8A9E]" : "bg-gray-100 text-gray-500"}`}>{cnt}</span>
                </button>
              );
            })}
          </div>

          {paymentsLoading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !filteredPayments.length ? (
            <div className={`rounded-2xl p-12 text-center border ${surface}`}>
              <Euro size={32} className={`mx-auto mb-3 opacity-40 ${muted}`} />
              <div className={`text-sm ${muted}`}>Aucun paiement dans cette catégorie</div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredPayments.map((p: any) => {
                const st   = PAYMENT_STATUS[p.status] || PAYMENT_STATUS.unpaid;
                const isExp = expandedId === p.id;
                const canRefund  = p.status === "paid";
                const canApprove = ["unpaid", "processing"].includes(p.status);
                const canCancel  = ["unpaid", "processing", "paid"].includes(p.status);
                return (
                  <div key={p.id} className={`rounded-2xl border overflow-hidden ${surface}`}>
                    <div className="h-0.5" style={{ backgroundColor: st.color, opacity: 0.5 }} />
                    <div className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5" style={{ backgroundColor: st.color }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1.5">
                            <span className={`text-xs font-mono ${muted}`}>{p.id.slice(0, 10)}…</span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ color: st.color, backgroundColor: st.bg }}>{st.label}</span>
                            {p.dispute && (
                              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${isDark ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" : "bg-amber-50 text-amber-600 border border-amber-200"}`}>
                                ⚠ Litige {DISPUTE_STATUS[p.dispute.status]?.label || p.dispute.status}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                            <span className={`flex items-center gap-1.5 text-xs ${muted}`}><User size={10} className="flex-shrink-0" />{p.clientName || "Client inconnu"} {p.clientEmail ? `(${p.clientEmail})` : ""}</span>
                            <span className={`flex items-center gap-1.5 text-xs ${muted}`}><Truck size={10} className="flex-shrink-0" />{p.providerName || "Prestataire inconnu"}</span>
                            <span className={`flex items-center gap-1.5 text-xs ${muted}`}><Clock size={10} className="flex-shrink-0" />{formatDate(p.createdAt)}</span>
                            {p.refundedAmount && (
                              <span className="flex items-center gap-1.5 text-xs text-purple-400"><Percent size={10} />{p.refundPercent}% remboursé — {formatEur(p.refundedAmount)}</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap justify-end">
                          <div className="text-right mr-1">
                            <div className={`text-sm font-black ${text}`}>{formatEur(p.amount)}</div>
                            {p.refundedAmount && <div className="text-[10px] text-purple-400">-{formatEur(p.refundedAmount)}</div>}
                          </div>

                          {canApprove && (
                            <button onClick={() => { setApproveModal(p); setApproveNote(""); }}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/15 transition-all">
                              <CheckCircle size={11} /> Approuver
                            </button>
                          )}

                          {canRefund && (
                            <button onClick={() => { setRefundModal(p); setRefundPercent(100); setRefundReason(""); }}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:bg-purple-500/15 transition-all">
                              <RefreshCw size={11} /> Rembourser
                            </button>
                          )}

                          {canCancel && (
                            <button onClick={() => { setCancelModal(p); setCancelReason(""); }}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-red-500/8 border border-red-500/15 text-red-400 hover:bg-red-500/15 transition-all">
                              <Ban size={11} /> Annuler
                            </button>
                          )}

                          <button onClick={() => setExpandedId(isExp ? null : p.id)}
                            className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`}>
                            {isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExp && (
                      <div className={`border-t px-4 pb-4 pt-3 space-y-3 ${isDark ? "border-[#1a1a28]" : "border-gray-100"}`}>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {[
                            { label: "Montant", value: formatEur(p.amount) },
                            { label: "Remboursé", value: p.refundedAmount ? `${formatEur(p.refundedAmount)} (${p.refundPercent}%)` : "—", color: p.refundedAmount ? "#A78BFA" : undefined },
                            { label: "Mission", value: p.missionStatus || "—" },
                            { label: "Stripe", value: p.stripePaymentIntentId?.slice(0, 14) || "—" },
                          ].map(({ label, value, color }) => (
                            <div key={label} className={`p-3 rounded-xl border text-xs ${surface2}`}>
                              <div className={muted}>{label}</div>
                              <div className={`font-bold mt-0.5 ${text}`} style={color ? { color } : undefined}>{value}</div>
                            </div>
                          ))}
                        </div>

                        {p.adminNote && (
                          <div className={`p-3 rounded-xl border text-xs ${isDark ? "bg-blue-500/5 border-blue-500/15 text-blue-300" : "bg-blue-50 border-blue-200 text-blue-700"}`}>
                            <Info size={11} className="inline mr-1" />
                            <span className="font-semibold">Note admin : </span>{p.adminNote}
                          </div>
                        )}

                        {p.dispute && (
                          <div className={`p-3 rounded-xl border text-xs space-y-1 ${isDark ? "bg-amber-500/5 border-amber-500/15" : "bg-amber-50 border-amber-200"}`}>
                            <div className={`font-semibold ${isDark ? "text-amber-300" : "text-amber-700"}`}>
                              ⚠ Litige : {DISPUTE_TYPES[p.dispute.type] || p.dispute.type}
                            </div>
                            <div className={muted}>{p.dispute.description}</div>
                            {p.dispute.adminNote && <div className={`font-medium ${isDark ? "text-white" : "text-gray-900"}`}>Note : {p.dispute.adminNote}</div>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* LITIGES TAB */}
      {tab === "disputes" && (
        <>
          {disputesLoading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !(disputes || []).length ? (
            <div className={`rounded-2xl p-12 text-center border ${surface}`}>
              <MessageSquare size={32} className={`mx-auto mb-3 opacity-40 ${muted}`} />
              <div className={`text-sm ${muted}`}>Aucun litige enregistré</div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {(disputes || []).map((d: any) => {
                const dst  = DISPUTE_STATUS[d.status] || DISPUTE_STATUS.open;
                const isExp = expandedId === `dispute-${d.id}`;
                return (
                  <div key={d.id} className={`rounded-2xl border overflow-hidden ${surface}`}>
                    <div className="h-0.5" style={{ backgroundColor: dst.color, opacity: 0.5 }} />
                    <div className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5" style={{ backgroundColor: dst.color }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1.5">
                            <span className={`text-xs font-mono ${muted}`}>{d.id.slice(0, 10)}…</span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ color: dst.color, backgroundColor: dst.bg }}>{dst.label}</span>
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${isDark ? "bg-white/5 text-[#8A8A9E]" : "bg-gray-100 text-gray-500"}`}>{DISPUTE_TYPES[d.type] || d.type}</span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                            <span className={`flex items-center gap-1.5 text-xs ${muted}`}><User size={10} />{d.clientName || "Client inconnu"}</span>
                            <span className={`flex items-center gap-1.5 text-xs ${muted}`}><Euro size={10} />{formatEur(d.paymentAmount)} — {d.paymentStatus || "—"}</span>
                            <span className={`flex items-center gap-1.5 text-xs ${muted}`}><Clock size={10} />{formatDate(d.createdAt)}</span>
                          </div>
                          <div className={`mt-1.5 text-xs ${muted} line-clamp-2`}>{d.description}</div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {["open", "under_review"].includes(d.status) && (
                            <button onClick={() => { setDisputeModal(d); setDisputeStatus(d.status); setDisputeNote(d.adminNote || ""); }}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-[#4A9EFF]/10 border border-[#4A9EFF]/20 text-[#4A9EFF] hover:bg-[#4A9EFF]/15 transition-all">
                              <ShieldCheck size={11} /> Traiter
                            </button>
                          )}
                          <button onClick={() => setExpandedId(isExp ? null : `dispute-${d.id}`)}
                            className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`}>
                            {isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExp && (
                      <div className={`border-t px-4 pb-4 pt-3 space-y-2 ${isDark ? "border-[#1a1a28]" : "border-gray-100"}`}>
                        <div className={`p-3 rounded-xl border text-xs ${surface2}`}>
                          <div className={`font-semibold ${text} mb-1`}>Description du client</div>
                          <div className={muted}>{d.description}</div>
                        </div>
                        {d.adminNote && (
                          <div className={`p-3 rounded-xl border text-xs ${isDark ? "bg-blue-500/5 border-blue-500/15 text-blue-300" : "bg-blue-50 border-blue-200 text-blue-700"}`}>
                            <Info size={11} className="inline mr-1" /><span className="font-semibold">Note admin : </span>{d.adminNote}
                          </div>
                        )}
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { label: "Paiement", value: formatEur(d.paymentAmount) },
                            { label: "Statut mission", value: d.missionStatus || "—" },
                            { label: "Paiement statut", value: d.paymentStatus || "—" },
                          ].map(({ label, value }) => (
                            <div key={label} className={`p-2.5 rounded-xl border text-xs ${surface2}`}>
                              <div className={muted}>{label}</div>
                              <div className={`font-bold mt-0.5 ${text}`}>{value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ── MODALS ── */}

      {/* Refund Modal */}
      {refundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setRefundModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                <RefreshCw size={18} className="text-purple-400" />
              </div>
              <div>
                <h3 className={`text-base font-bold ${text}`}>Remboursement</h3>
                <p className={`text-xs ${muted}`}>Montant payé : {formatEur(refundModal.amount)}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${muted}`}>
                  Pourcentage à rembourser — <span className="text-purple-400 font-black">{refundPercent}%</span>
                  {" "}({formatEur(Math.round(refundModal.amount * (refundPercent / 100) * 100) / 100)})
                </label>
                <input type="range" min={1} max={100} step={5} value={refundPercent} onChange={e => setRefundPercent(Number(e.target.value))}
                  className="w-full accent-purple-400" />
                <div className="flex justify-between mt-1">
                  {[25, 50, 75, 100].map(v => (
                    <button key={v} onClick={() => setRefundPercent(v)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg transition-all ${refundPercent === v ? "bg-purple-500/20 text-purple-400" : isDark ? "text-[#8A8A9E] hover:text-white" : "text-gray-400 hover:text-gray-700"}`}>
                      {v}%
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Motif du remboursement</label>
                <textarea value={refundReason} onChange={e => setRefundReason(e.target.value)}
                  placeholder="Raison du remboursement (litige résolu, geste commercial, erreur de tarif…)"
                  rows={3} className={`${inputCls} !h-auto resize-none`} />
              </div>
            </div>

            <div className={`mt-3 p-3 rounded-xl border text-xs ${isDark ? "bg-amber-500/5 border-amber-500/15 text-amber-300" : "bg-amber-50 border-amber-200 text-amber-700"}`}>
              <AlertTriangle size={11} className="inline mr-1" />
              Le client recevra une notification de remboursement.
              {refundPercent >= 100 && " Le paiement sera marqué comme remboursé intégralement."}
            </div>

            <div className="flex gap-3 mt-4">
              <button onClick={() => setRefundModal(null)} className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button
                onClick={() => refundMut.mutate({ id: refundModal.id, percent: refundPercent, reason: refundReason })}
                disabled={refundMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-purple-500/15 border border-purple-500/25 text-purple-400 hover:bg-purple-500/20 disabled:opacity-50 transition-all">
                {refundMut.isPending ? "…" : `Rembourser ${refundPercent}%`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approve Modal */}
      {approveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setApproveModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">
                <CheckCircle size={18} className="text-green-400" />
              </div>
              <div>
                <h3 className={`text-base font-bold ${text}`}>Approuver le paiement</h3>
                <p className={`text-xs ${muted}`}>{formatEur(approveModal.amount)} — {approveModal.clientName}</p>
              </div>
            </div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Note interne (optionnel)</label>
            <input value={approveNote} onChange={e => setApproveNote(e.target.value)} placeholder="Validation manuelle, paiement hors-ligne…" className={inputCls} />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setApproveModal(null)} className={`flex-1 h-10 rounded-xl text-sm border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button onClick={() => approveMut.mutate({ id: approveModal.id, note: approveNote })}
                disabled={approveMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-green-500/15 border border-green-500/25 text-green-400 hover:bg-green-500/20 disabled:opacity-50 transition-all">
                {approveMut.isPending ? "…" : "Confirmer le paiement"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setCancelModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <XCircle size={18} className="text-red-400" />
              </div>
              <div>
                <h3 className={`text-base font-bold ${text}`}>Annuler le paiement</h3>
                <p className={`text-xs ${muted}`}>{formatEur(cancelModal.amount)} — suspicion de fraude ou erreur</p>
              </div>
            </div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Motif d'annulation *</label>
            <textarea value={cancelReason} onChange={e => setCancelReason(e.target.value)}
              placeholder="Suspicion de fraude, erreur de montant, doublon…" rows={3}
              className={`${inputCls} !h-auto resize-none`} />
            <div className={`mt-3 p-3 rounded-xl border text-xs ${isDark ? "bg-red-500/5 border-red-500/15 text-red-300" : "bg-red-50 border-red-200 text-red-700"}`}>
              <AlertTriangle size={11} className="inline mr-1" />
              Le client sera notifié. Cette action est irréversible.
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setCancelModal(null)} className={`flex-1 h-10 rounded-xl text-sm border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button onClick={() => cancelMut.mutate({ id: cancelModal.id, reason: cancelReason })}
                disabled={!cancelReason.trim() || cancelMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-red-500/15 border border-red-500/25 text-red-400 hover:bg-red-500/20 disabled:opacity-40 transition-all">
                {cancelMut.isPending ? "…" : "Confirmer l'annulation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {disputeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDisputeModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#4A9EFF]/10 border border-[#4A9EFF]/20 flex items-center justify-center">
                <ShieldCheck size={18} className="text-[#4A9EFF]" />
              </div>
              <div>
                <h3 className={`text-base font-bold ${text}`}>Traiter le litige</h3>
                <p className={`text-xs ${muted}`}>{disputeModal.clientName} — {DISPUTE_TYPES[disputeModal.type] || disputeModal.type}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Nouveau statut</label>
                <select value={disputeStatus} onChange={e => setDisputeStatus(e.target.value)} className={`${inputCls} cursor-pointer`}>
                  <option value="open">Ouvert</option>
                  <option value="under_review">En examen</option>
                  <option value="resolved">Résolu (en faveur du client)</option>
                  <option value="rejected">Rejeté</option>
                </select>
              </div>
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Note / décision</label>
                <textarea value={disputeNote} onChange={e => setDisputeNote(e.target.value)}
                  placeholder="Décision de l'administration, explication pour le client…"
                  rows={3} className={`${inputCls} !h-auto resize-none`} />
              </div>
            </div>

            {disputeStatus === "resolved" && (
              <div className={`mt-3 p-3 rounded-xl border text-xs ${isDark ? "bg-green-500/5 border-green-500/15 text-green-300" : "bg-green-50 border-green-200 text-green-700"}`}>
                <CheckCircle size={11} className="inline mr-1" />
                Si ce litige entraîne un remboursement, allez dans l'onglet Paiements et remboursez le montant correspondant.
              </div>
            )}

            <div className="flex gap-3 mt-4">
              <button onClick={() => setDisputeModal(null)} className={`flex-1 h-10 rounded-xl text-sm border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button onClick={() => disputeMut.mutate({ id: disputeModal.id, status: disputeStatus, adminNote: disputeNote })}
                disabled={disputeMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-[#4A9EFF]/15 border border-[#4A9EFF]/25 text-[#4A9EFF] hover:bg-[#4A9EFF]/20 disabled:opacity-50 transition-all">
                {disputeMut.isPending ? "…" : "Enregistrer la décision"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
