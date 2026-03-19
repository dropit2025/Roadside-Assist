import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { FileText, Eye, Clock, CheckCircle, AlertTriangle, Download } from "lucide-react";

const DOC_LABELS: Record<string, string> = {
  kbis: "Extrait Kbis", insurance: "Attestation d'assurance", id_card: "Carte nationale d'identité",
  driver_license: "Permis de conduire", vehicle_registration: "Carte grise", professional_card: "Carte professionnelle",
};

const DOC_ICONS: Record<string, string> = {
  kbis: "🏢", insurance: "🛡️", id_card: "🪪", driver_license: "🚗", vehicle_registration: "📄", professional_card: "⭐",
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

export default function Documents() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const { data: docs, isLoading } = useQuery({
    queryKey: ["adminDocuments"],
    queryFn: api.documents,
    refetchInterval: 60_000,
  });

  const surface = isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200 shadow-sm";
  const surface2 = isDark ? "bg-[#08080C] border-[#1a1a28]" : "bg-gray-50 border-gray-200";
  const text = isDark ? "text-white" : "text-gray-900";
  const muted = isDark ? "text-[#8A8A9E]" : "text-gray-500";

  const grouped = (docs || []).reduce((acc: Record<string, any[]>, doc: any) => {
    const key = doc.providerName || "Inconnu";
    if (!acc[key]) acc[key] = [];
    acc[key].push(doc);
    return acc;
  }, {});

  const totalDocs = docs?.length || 0;
  const withUrl = docs?.filter((d: any) => d.fileUrl).length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className={`text-xl font-black mb-1 ${text}`}>Documents</h2>
        <p className={`text-sm ${muted}`}>Pièces justificatives uploadées par les prestataires</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { icon: FileText, label: "Total documents", value: totalDocs, color: "#4A9EFF" },
          { icon: CheckCircle, label: "Avec fichier", value: withUrl, color: "#22C55E" },
          { icon: AlertTriangle, label: "Sans fichier", value: totalDocs - withUrl, color: "#F59E0B" },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className={`rounded-2xl p-4 border ${surface}`}>
            <div className="flex items-center gap-2 mb-2">
              <Icon size={14} style={{ color }} />
              <span className={`text-xs ${muted}`}>{label}</span>
            </div>
            <div className={`text-2xl font-black ${text}`}>{value}</div>
          </div>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !docs?.length ? (
        <div className={`rounded-2xl p-12 text-center border ${surface}`}>
          <FileText size={32} className={`mx-auto mb-3 opacity-40 ${muted}`} />
          <div className={`text-sm ${muted}`}>Aucun document uploadé</div>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([providerName, providerDocs]) => (
            <div key={providerName} className={`rounded-2xl border overflow-hidden ${surface}`}>
              <div className={`px-5 py-3 border-b ${isDark ? "border-[#1a1a28] bg-[#08080C]/50" : "border-gray-100 bg-gray-50/80"}`}>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#FF6B35]/15 border border-[#FF6B35]/20 flex items-center justify-center">
                    <FileText size={13} className="text-[#FF6B35]" />
                  </div>
                  <span className={`text-sm font-bold ${text}`}>{providerName}</span>
                  <span className={`ml-auto text-xs px-2 py-0.5 rounded-full ${isDark ? "bg-white/5 text-[#8A8A9E]" : "bg-gray-100 text-gray-500"}`}>
                    {(providerDocs as any[]).length} doc{(providerDocs as any[]).length > 1 ? "s" : ""}
                  </span>
                </div>
              </div>
              <div className={`divide-y ${isDark ? "divide-[#1a1a28]" : "divide-gray-100"}`}>
                {(providerDocs as any[]).map((doc: any) => (
                  <div key={doc.id} className="px-5 py-3 flex items-center gap-4">
                    <span className="text-xl flex-shrink-0">{DOC_ICONS[doc.type] || "📄"}</span>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-medium ${text}`}>{DOC_LABELS[doc.type] || doc.type}</div>
                      <div className={`text-xs ${muted} flex items-center gap-1 mt-0.5`}>
                        <Clock size={10} />
                        Uploadé le {formatDate(doc.uploadedAt || doc.createdAt)}
                      </div>
                    </div>
                    {doc.fileUrl ? (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#4A9EFF]/10 border border-[#4A9EFF]/20 text-[#4A9EFF] hover:bg-[#4A9EFF]/15 transition-all"
                      >
                        <Eye size={12} /> Voir
                      </a>
                    ) : (
                      <span className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-400"}`}>
                        <AlertTriangle size={12} /> Pas de fichier
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
