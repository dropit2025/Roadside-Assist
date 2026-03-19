import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CreditCard, CheckCircle, XCircle, Clock, Euro } from "lucide-react";

const STATUS_MAP: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  pending: { label: "En attente", color: "#F59E0B", bg: "rgba(245,158,11,0.1)", icon: Clock },
  succeeded: { label: "Réussi", color: "#22C55E", bg: "rgba(34,197,94,0.1)", icon: CheckCircle },
  failed: { label: "Échoué", color: "#EF4444", bg: "rgba(239,68,68,0.1)", icon: XCircle },
  refunded: { label: "Remboursé", color: "#4A9EFF", bg: "rgba(74,158,255,0.1)", icon: CheckCircle },
};

function formatEur(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n || 0);
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function Payments() {
  const { data: payments, isLoading } = useQuery({
    queryKey: ["adminPayments"],
    queryFn: api.payments,
    refetchInterval: 60_000,
  });

  const total = payments?.reduce((sum: number, p: any) => p.status === "succeeded" ? sum + (p.amount || 0) : sum, 0) || 0;
  const failed = payments?.filter((p: any) => p.status === "failed").length || 0;
  const pending = payments?.filter((p: any) => p.status === "pending").length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Paiements</h2>
        <p className="text-sm text-[#8A8A9E]">Historique des transactions Stripe</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: Euro, label: "Total encaissé", value: formatEur(total), color: "#22C55E" },
          { icon: Clock, label: "En attente", value: pending, color: "#F59E0B" },
          { icon: XCircle, label: "Échecs", value: failed, color: "#EF4444" },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Icon size={15} style={{ color }} />
              <span className="text-xs text-[#8A8A9E]">{label}</span>
            </div>
            <div className="text-xl font-black text-white">{value}</div>
          </div>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !payments?.length ? (
        <div className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-12 text-center">
          <CreditCard size={32} className="text-[#8A8A9E] mx-auto mb-3 opacity-40" />
          <div className="text-[#8A8A9E] text-sm">Aucune transaction enregistrée</div>
        </div>
      ) : (
        <div className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl overflow-hidden">
          <div className="hidden md:grid grid-cols-[1fr_140px_100px_120px] gap-4 px-5 py-3 border-b border-[#1a1a28] text-[10px] text-[#8A8A9E] uppercase tracking-wider">
            <div>Mission / Référence</div>
            <div>Date</div>
            <div>Montant</div>
            <div>Statut</div>
          </div>

          <div className="divide-y divide-[#1a1a28]">
            {payments.map((p: any) => {
              const st = STATUS_MAP[p.status] || { label: p.status, color: "#8A8A9E", bg: "rgba(138,138,158,0.1)", icon: Clock };
              const StatusIcon = st.icon;
              return (
                <div key={p.id} className="px-5 py-4 flex flex-col md:grid md:grid-cols-[1fr_140px_100px_120px] gap-3 md:gap-4 md:items-center hover:bg-white/[0.01] transition-colors">
                  <div>
                    <div className="text-sm font-medium text-white font-mono">
                      {p.missionId?.slice(0, 12)}…
                    </div>
                    <div className="text-xs text-[#8A8A9E] mt-0.5">
                      {p.stripePaymentIntentId?.slice(0, 20) || "Mode mock"}…
                    </div>
                  </div>
                  <div className="text-xs text-[#8A8A9E]">{formatDate(p.createdAt)}</div>
                  <div className="text-sm font-bold text-white">{formatEur(p.amount || 0)}</div>
                  <div>
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full"
                      style={{ color: st.color, backgroundColor: st.bg }}
                    >
                      <StatusIcon size={11} />
                      {st.label}
                    </span>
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
