import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { useState } from "react";
import {
  Users, Search, Filter, Mail, Phone, Edit2, Bell, ChevronDown, ChevronUp,
  Calendar, X, Ban, Check, KeyRound, AlertTriangle, CheckCircle,
  ShieldAlert, List, Euro, User
} from "lucide-react";

const ROLE_LABELS: Record<string, string> = { client: "Client", provider: "Prestataire", admin: "Admin" };
const ROLE_COLORS: Record<string, string> = { client: "#4A9EFF", provider: "#FF6B35", admin: "#A78BFA" };
const STATUS_MAP = [
  { key: "completed", label: "Terminée", color: "#22C55E" },
  { key: "cancelled", label: "Annulée", color: "#EF4444" },
  { key: "accepted", label: "Assignée", color: "#4A9EFF" },
  { key: "awaiting_provider_acceptance", label: "Recherche", color: "#F59E0B" },
];

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}
function formatEur(n: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n || 0);
}

export default function UsersPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const qc = useQueryClient();
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [editModal, setEditModal] = useState<any | null>(null);
  const [notifyModal, setNotifyModal] = useState<any | null>(null);
  const [blockModal, setBlockModal] = useState<{ user: any; action: "block" | "unblock" } | null>(null);
  const [resetModal, setResetModal] = useState<any | null>(null);
  const [resetResult, setResetResult] = useState<string | null>(null);
  const [notifyTitle, setNotifyTitle] = useState("");
  const [notifyBody, setNotifyBody] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [editData, setEditData] = useState<any>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ["adminUsers", roleFilter, search],
    queryFn: () => api.users({ role: roleFilter || undefined, search: search || undefined }),
    refetchInterval: 60_000,
  });

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["adminUser", profileId],
    queryFn: () => api.user(profileId!),
    enabled: !!profileId,
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: any) => api.updateUser(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminUsers"] }); setEditModal(null); },
  });

  const notifyMut = useMutation({
    mutationFn: ({ id }: any) => api.notifyUser(id, notifyTitle, notifyBody),
    onSuccess: () => { setNotifyModal(null); setNotifyTitle(""); setNotifyBody(""); },
  });

  const blockMut = useMutation({
    mutationFn: ({ id, blocked }: any) => api.blockUser(id, blocked, blockReason),
    onSuccess: () => { setBlockModal(null); setBlockReason(""); qc.invalidateQueries({ queryKey: ["adminUsers"] }); },
  });

  const resetMut = useMutation({
    mutationFn: ({ id }: any) => api.resetPassword(id),
    onSuccess: (data) => { setResetResult(data.tmpPassword); },
  });

  const surface = isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200 shadow-sm";
  const surface2 = isDark ? "bg-[#08080C] border-[#1a1a28]" : "bg-gray-50 border-gray-200";
  const text = isDark ? "text-white" : "text-gray-900";
  const muted = isDark ? "text-[#8A8A9E]" : "text-gray-500";
  const inputCls = `w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all ${isDark ? "bg-[#08080C] border-[#1a1a28] text-white placeholder-[#3a3a50] focus:border-[#FF6B35]/50" : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-[#FF6B35]/50"}`;

  if (profileId && profile) {
    const roleColor = ROLE_COLORS[profile.role] || "#8A8A9E";
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setProfileId(null)}
            className={`flex items-center gap-2 text-sm font-medium ${muted} hover:text-[#FF6B35] transition-colors`}
          >
            ← Retour aux utilisateurs
          </button>
        </div>

        <div className={`rounded-2xl border p-6 ${surface}`}>
          <div className="flex items-start gap-4 flex-wrap">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-black flex-shrink-0" style={{ backgroundColor: `${roleColor}15`, border: `1px solid ${roleColor}30`, color: roleColor }}>
              {(profile.fullName || profile.email || "?").charAt(0).toUpperCase()}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className={`text-xl font-black ${text}`}>{profile.fullName || "—"}</h2>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color: roleColor, backgroundColor: `${roleColor}15` }}>
                  {ROLE_LABELS[profile.role] || profile.role}
                </span>
              </div>
              <div className={`flex flex-wrap gap-4 mt-2 text-sm ${muted}`}>
                <span className="flex items-center gap-1.5"><Mail size={13} />{profile.email}</span>
                {profile.phone && <span className="flex items-center gap-1.5"><Phone size={13} />{profile.phone}</span>}
                <span className="flex items-center gap-1.5"><Calendar size={13} />Inscrit le {formatDate(profile.createdAt)}</span>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => { setEditModal(profile); setEditData({ fullName: profile.fullName, phone: profile.phone, role: profile.role }); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#4A9EFF]/10 border border-[#4A9EFF]/20 text-[#4A9EFF] hover:bg-[#4A9EFF]/15 transition-all">
                <Edit2 size={12} /> Modifier
              </button>
              <button onClick={() => setNotifyModal(profile)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${isDark ? "bg-white/5 border border-[#1a1a28] text-[#8A8A9E] hover:text-white" : "bg-gray-100 border border-gray-200 text-gray-500 hover:text-gray-900"}`}>
                <Bell size={12} /> Notifier
              </button>
              <button onClick={() => setResetModal(profile)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-500/15 transition-all">
                <KeyRound size={12} /> Réinitialiser MDP
              </button>
              <button onClick={() => setBlockModal({ user: profile, action: "block" })}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/15 transition-all">
                <Ban size={12} /> Bloquer
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Missions totales", value: profile.recentMissions?.length || 0, icon: List, color: "#4A9EFF" },
            { label: "Terminées", value: profile.recentMissions?.filter((m: any) => m.status === "completed").length || 0, icon: CheckCircle, color: "#22C55E" },
            { label: "Annulées", value: profile.recentMissions?.filter((m: any) => m.status === "cancelled").length || 0, icon: X, color: "#EF4444" },
            { label: "Dépenses totales", value: formatEur(profile.recentMissions?.filter((m: any) => m.status === "completed").reduce((s: number, m: any) => s + m.priceTTC, 0) || 0), icon: Euro, color: "#FF6B35" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className={`rounded-2xl p-4 border ${surface}`}>
              <div className="flex items-center gap-2 mb-2">
                <Icon size={13} style={{ color }} />
                <span className={`text-xs ${muted}`}>{label}</span>
              </div>
              <div className={`text-xl font-black ${text}`}>{value}</div>
            </div>
          ))}
        </div>

        {profile.recentMissions?.length > 0 && (
          <div className={`rounded-2xl border overflow-hidden ${surface}`}>
            <div className={`px-5 py-3 border-b ${isDark ? "border-[#1a1a28]" : "border-gray-100"}`}>
              <span className={`text-sm font-bold ${text}`}>Historique des missions</span>
            </div>
            <div className={`divide-y ${isDark ? "divide-[#1a1a28]" : "divide-gray-100"}`}>
              {profile.recentMissions.map((m: any) => {
                const stColor = m.status === "completed" ? "#22C55E" : m.status === "cancelled" ? "#EF4444" : "#F59E0B";
                return (
                  <div key={m.id} className="px-5 py-3 flex items-center gap-4">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: stColor }} />
                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-mono ${muted}`}>{m.id.slice(0, 12)}…</div>
                    </div>
                    <div className={`text-sm font-bold ${text}`}>{formatEur(m.priceTTC || 0)}</div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ color: stColor, backgroundColor: `${stColor}15` }}>
                      {m.status}
                    </span>
                    <div className={`text-xs ${muted}`}>{formatDate(m.createdAt)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className={`text-xl font-black mb-1 ${text}`}>Utilisateurs</h2>
        <p className={`text-sm ${muted}`}>Gestion des clients et prestataires de la plateforme</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email, téléphone..."
            className={`pl-9 ${inputCls}`}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {["", "client", "provider"].map(r => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                roleFilter === r ? "bg-[#FF6B35]/12 text-[#FF6B35] border-[#FF6B35]/25"
                : isDark ? "text-[#8A8A9E] border-[#1a1a28] hover:text-white hover:border-[#2a2a3a]" : "text-gray-500 border-gray-200 hover:text-gray-900"
              }`}
            >
              <Filter size={11} />
              {r ? ROLE_LABELS[r] : "Tous"}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-[#FF6B35] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !(users || []).filter((u: any) => u.role !== "admin").length ? (
        <div className={`rounded-2xl p-12 text-center border ${surface}`}>
          <Users size={32} className={`mx-auto mb-3 opacity-40 ${muted}`} />
          <div className={`text-sm ${muted}`}>Aucun utilisateur trouvé</div>
        </div>
      ) : (
        <div className={`rounded-2xl border overflow-hidden ${surface}`}>
          <div className={`hidden md:grid grid-cols-[1fr_120px_100px_110px_120px] gap-4 px-5 py-3 border-b text-[10px] uppercase tracking-wider ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-400"}`}>
            <div>Utilisateur</div>
            <div>Inscription</div>
            <div>Rôle</div>
            <div>Missions</div>
            <div>Actions</div>
          </div>
          <div className={`divide-y ${isDark ? "divide-[#1a1a28]" : "divide-gray-100"}`}>
            {(users || []).filter((u: any) => u.role !== "admin").map((u: any) => {
              const roleColor = ROLE_COLORS[u.role] || "#8A8A9E";
              const isExp = expandedId === u.id;
              return (
                <div key={u.id}>
                  <div className={`px-5 py-4 flex flex-col md:grid md:grid-cols-[1fr_120px_100px_110px_120px] gap-3 md:gap-4 md:items-center transition-colors ${isDark ? "hover:bg-white/[0.012]" : "hover:bg-gray-50/60"}`}>
                    <button onClick={() => setProfileId(u.id)} className="flex items-center gap-3 min-w-0 text-left group">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform" style={{ backgroundColor: `${roleColor}15`, border: `1px solid ${roleColor}30` }}>
                        <span className="text-xs font-bold" style={{ color: roleColor }}>{(u.fullName || u.email || "?").charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="min-w-0">
                        <div className={`text-sm font-semibold truncate group-hover:text-[#FF6B35] transition-colors ${text}`}>{u.fullName || "—"}</div>
                        <div className={`text-xs truncate flex items-center gap-1 ${muted}`}><Mail size={10} />{u.email}</div>
                        {u.phone && <div className={`text-xs truncate flex items-center gap-1 ${muted}`}><Phone size={10} />{u.phone}</div>}
                      </div>
                    </button>
                    <div className={`text-xs ${muted} flex items-center gap-1`}><Calendar size={11} />{formatDate(u.createdAt)}</div>
                    <div>
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ color: roleColor, backgroundColor: `${roleColor}15` }}>
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </div>
                    <div className={`text-sm font-bold ${text}`}>
                      {u.missionCount || 0}
                      <span className={`text-xs font-normal ml-1 ${muted}`}>({u.completedMissions || 0} ✓)</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setProfileId(u.id)} className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`} title="Profil">
                        <User size={12} />
                      </button>
                      <button onClick={() => { setEditModal(u); setEditData({ fullName: u.fullName, phone: u.phone, role: u.role }); }} className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`} title="Modifier">
                        <Edit2 size={12} />
                      </button>
                      <button onClick={() => setNotifyModal(u)} className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`} title="Notifier">
                        <Bell size={12} />
                      </button>
                      <button onClick={() => setBlockModal({ user: u, action: "block" })} className="w-7 h-7 flex items-center justify-center rounded-lg text-red-400/50 hover:text-red-400 hover:bg-red-500/8 transition-all" title="Bloquer">
                        <Ban size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setEditModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-base font-bold ${text}`}>Modifier l'utilisateur</h3>
              <button onClick={() => setEditModal(null)} className={`${muted} hover:text-red-400`}><X size={16} /></button>
            </div>
            <div className="space-y-3">
              {[
                { key: "fullName", label: "Nom complet", placeholder: "Prénom Nom" },
                { key: "phone", label: "Téléphone", placeholder: "+33 6 00 00 00 00" },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>{label}</label>
                  <input value={editData[key] || ""} onChange={e => setEditData((p: any) => ({ ...p, [key]: e.target.value }))} placeholder={placeholder} className={inputCls} />
                </div>
              ))}
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Rôle</label>
                <select value={editData.role || ""} onChange={e => setEditData((p: any) => ({ ...p, role: e.target.value }))} className={`${inputCls} cursor-pointer`}>
                  <option value="client">Client</option>
                  <option value="provider">Prestataire</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setEditModal(null)} className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button onClick={() => updateMut.mutate({ id: editModal.id, data: editData })} disabled={updateMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-[#FF6B35] text-white hover:bg-[#FF6B35]/90 disabled:opacity-50 transition-all">
                {updateMut.isPending ? "…" : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {notifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setNotifyModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className={`text-base font-bold ${text}`}>Envoyer une notification</h3>
                <p className={`text-xs mt-0.5 ${muted}`}>{notifyModal.fullName} — {notifyModal.email}</p>
              </div>
              <button onClick={() => setNotifyModal(null)} className={`${muted} hover:text-red-400`}><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <input value={notifyTitle} onChange={e => setNotifyTitle(e.target.value)} placeholder="Titre de la notification" className={inputCls} />
              <textarea value={notifyBody} onChange={e => setNotifyBody(e.target.value)} placeholder="Message..." rows={3} className={`${inputCls} !h-auto resize-none`} />
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setNotifyModal(null)} className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button onClick={() => notifyMut.mutate({ id: notifyModal.id })} disabled={!notifyTitle.trim() || !notifyBody.trim() || notifyMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-[#4A9EFF] text-white hover:bg-[#4A9EFF]/90 disabled:opacity-50 transition-all">
                {notifyMut.isPending ? "Envoi…" : "Envoyer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {blockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setBlockModal(null)} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <ShieldAlert size={18} className="text-red-400" />
              </div>
              <div>
                <h3 className={`text-base font-bold ${text}`}>Bloquer cet utilisateur</h3>
                <p className={`text-xs ${muted}`}>{blockModal.user.fullName} — {blockModal.user.email}</p>
              </div>
            </div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Motif (optionnel)</label>
            <textarea value={blockReason} onChange={e => setBlockReason(e.target.value)} placeholder="Comportement signalé, fraude..." rows={2} className={`${inputCls} !h-auto resize-none`} />
            <div className={`mt-3 p-3 rounded-xl border text-xs ${isDark ? "bg-amber-500/5 border-amber-500/15 text-amber-300" : "bg-amber-50 border-amber-200 text-amber-700"}`}>
              <AlertTriangle size={11} className="inline mr-1" />
              L'utilisateur sera notifié et ne pourra plus se connecter.
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setBlockModal(null)} className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button onClick={() => blockMut.mutate({ id: blockModal.user.id, blocked: true })} disabled={blockMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-red-500/15 border border-red-500/25 text-red-400 hover:bg-red-500/20 disabled:opacity-40 transition-all">
                {blockMut.isPending ? "…" : "Bloquer l'accès"}
              </button>
            </div>
          </div>
        </div>
      )}

      {resetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => { setResetModal(null); setResetResult(null); }} />
          <div className={`relative rounded-2xl p-6 w-full max-w-md border ${isDark ? "bg-[#0F0F1A] border-[#1a1a28]" : "bg-white border-gray-200"}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                <KeyRound size={18} className="text-amber-400" />
              </div>
              <div>
                <h3 className={`text-base font-bold ${text}`}>Réinitialiser le mot de passe</h3>
                <p className={`text-xs ${muted}`}>{resetModal.fullName}</p>
              </div>
            </div>
            {resetResult ? (
              <div className={`p-4 rounded-xl border text-center ${isDark ? "bg-green-500/8 border-green-500/20" : "bg-green-50 border-green-200"}`}>
                <CheckCircle size={24} className="text-green-400 mx-auto mb-2" />
                <div className={`text-xs font-semibold mb-1 ${isDark ? "text-green-300" : "text-green-700"}`}>Mot de passe temporaire :</div>
                <div className="text-2xl font-black text-green-400 tracking-widest">{resetResult}</div>
                <div className={`text-xs mt-2 ${muted}`}>Communiqué à l'utilisateur par notification in-app</div>
              </div>
            ) : (
              <div className={`p-3 rounded-xl border text-xs ${isDark ? "bg-amber-500/5 border-amber-500/15 text-amber-300" : "bg-amber-50 border-amber-200 text-amber-700"}`}>
                <AlertTriangle size={11} className="inline mr-1" />
                Un mot de passe aléatoire sera généré et envoyé à l'utilisateur via notification.
              </div>
            )}
            <div className="flex gap-3 mt-4">
              <button onClick={() => { setResetModal(null); setResetResult(null); }} className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>
                {resetResult ? "Fermer" : "Annuler"}
              </button>
              {!resetResult && (
                <button onClick={() => resetMut.mutate({ id: resetModal.id })} disabled={resetMut.isPending}
                  className="flex-1 h-10 rounded-xl text-sm font-semibold bg-amber-500/15 border border-amber-500/25 text-amber-400 hover:bg-amber-500/20 disabled:opacity-40 transition-all">
                  {resetMut.isPending ? "Génération…" : "Générer le MDP"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
