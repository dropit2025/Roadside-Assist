import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { useState } from "react";
import {
  Users, Search, Filter, User, Truck, Shield, Mail, Phone,
  Edit2, Bell, ChevronDown, ChevronUp, CheckCircle, XCircle,
  Calendar, Activity, X
} from "lucide-react";

const ROLE_LABELS: Record<string, string> = { client: "Client", provider: "Prestataire", admin: "Admin" };
const ROLE_COLORS: Record<string, string> = { client: "#4A9EFF", provider: "#FF6B35", admin: "#A78BFA" };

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
  const [notifyTitle, setNotifyTitle] = useState("");
  const [notifyBody, setNotifyBody] = useState("");
  const [editData, setEditData] = useState<any>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ["adminUsers", roleFilter, search],
    queryFn: () => api.users({ role: roleFilter || undefined, search: search || undefined }),
    refetchInterval: 60_000,
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: any) => api.updateUser(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["adminUsers"] }); setEditModal(null); },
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className={`text-xl font-black mb-1 ${text}`}>Utilisateurs</h2>
        <p className={`text-sm ${muted}`}>Gestion de tous les comptes — clients, prestataires, admins</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${muted}`} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email..."
            className={`pl-9 ${inputCls}`}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {["", "client", "provider", "admin"].map(r => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                roleFilter === r
                  ? "bg-[#FF6B35]/12 text-[#FF6B35] border-[#FF6B35]/25"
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
      ) : !users?.length ? (
        <div className={`rounded-2xl p-12 text-center border ${surface}`}>
          <Users size={32} className={`mx-auto mb-3 opacity-40 ${muted}`} />
          <div className={`text-sm ${muted}`}>Aucun utilisateur trouvé</div>
        </div>
      ) : (
        <div className={`rounded-2xl border overflow-hidden ${surface}`}>
          <div className={`hidden md:grid grid-cols-[1fr_130px_100px_120px_80px] gap-4 px-5 py-3 border-b text-[10px] uppercase tracking-wider ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-400"}`}>
            <div>Utilisateur</div>
            <div>Inscription</div>
            <div>Rôle</div>
            <div>Missions</div>
            <div>Actions</div>
          </div>
          <div className={`divide-y ${isDark ? "divide-[#1a1a28]" : "divide-gray-100"}`}>
            {users.map((u: any) => {
              const roleColor = ROLE_COLORS[u.role] || "#8A8A9E";
              const isExp = expandedId === u.id;
              return (
                <div key={u.id}>
                  <div className={`px-5 py-4 flex flex-col md:grid md:grid-cols-[1fr_130px_100px_120px_80px] gap-3 md:gap-4 md:items-center hover:${isDark ? "bg-white/[0.01]" : "bg-gray-50/80"} transition-colors`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${roleColor}15`, border: `1px solid ${roleColor}30` }}>
                        <span className="text-xs font-bold" style={{ color: roleColor }}>{(u.fullName || u.email || "?").charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="min-w-0">
                        <div className={`text-sm font-semibold truncate ${text}`}>{u.fullName || "—"}</div>
                        <div className={`text-xs truncate flex items-center gap-1 ${muted}`}>
                          <Mail size={10} />{u.email}
                        </div>
                        {u.phone && <div className={`text-xs truncate flex items-center gap-1 ${muted}`}><Phone size={10} />{u.phone}</div>}
                      </div>
                    </div>
                    <div className={`text-xs ${muted} flex items-center gap-1`}>
                      <Calendar size={11} />
                      {formatDate(u.createdAt)}
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ color: roleColor, backgroundColor: `${roleColor}15` }}>
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </div>
                    <div className={`text-sm font-bold ${text}`}>
                      {u.missionCount || 0}
                      <span className={`text-xs font-normal ml-1 ${muted}`}>({u.completedMissions || 0} ✓)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => { setEditModal(u); setEditData({ fullName: u.fullName, phone: u.phone, role: u.role }); }}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`}
                        title="Modifier"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => setNotifyModal(u)}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`}
                        title="Notifier"
                      >
                        <Bell size={13} />
                      </button>
                      <button
                        onClick={() => setExpandedId(isExp ? null : u.id)}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${isDark ? "bg-white/5 hover:bg-white/10 text-[#8A8A9E] hover:text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-500"}`}
                      >
                        {isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>
                  </div>

                  {isExp && (
                    <div className={`px-5 pb-4 border-t ${isDark ? "border-[#1a1a28]" : "border-gray-100"}`}>
                      <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 mt-4`}>
                        {[
                          { label: "Missions totales", value: u.missionCount || 0 },
                          { label: "Missions terminées", value: u.completedMissions || 0 },
                          { label: "Rôle", value: ROLE_LABELS[u.role] || u.role },
                          { label: "ID", value: u.id.slice(0, 12) + "…" },
                        ].map(({ label, value }) => (
                          <div key={label} className={`p-3 rounded-xl border ${surface2}`}>
                            <div className={`text-xs ${muted} mb-1`}>{label}</div>
                            <div className={`text-sm font-bold ${text}`}>{value}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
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
                  <input
                    value={editData[key] || ""}
                    onChange={e => setEditData((p: any) => ({ ...p, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className={inputCls}
                  />
                </div>
              ))}
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Rôle</label>
                <select
                  value={editData.role || ""}
                  onChange={e => setEditData((p: any) => ({ ...p, role: e.target.value }))}
                  className={`${inputCls} cursor-pointer`}
                >
                  <option value="client">Client</option>
                  <option value="provider">Prestataire</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setEditModal(null)} className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button
                onClick={() => updateMut.mutate({ id: editModal.id, data: editData })}
                disabled={updateMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-[#FF6B35] text-white hover:bg-[#FF6B35]/90 disabled:opacity-50 transition-all"
              >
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
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Titre</label>
                <input value={notifyTitle} onChange={e => setNotifyTitle(e.target.value)} placeholder="Message de l'administration" className={inputCls} />
              </div>
              <div>
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${muted}`}>Message</label>
                <textarea value={notifyBody} onChange={e => setNotifyBody(e.target.value)} placeholder="Contenu de la notification..." rows={3}
                  className={`${inputCls} !h-auto resize-none`} />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setNotifyModal(null)} className={`flex-1 h-10 rounded-xl text-sm font-medium border ${isDark ? "border-[#1a1a28] text-[#8A8A9E]" : "border-gray-200 text-gray-500"}`}>Annuler</button>
              <button
                onClick={() => notifyMut.mutate({ id: notifyModal.id })}
                disabled={!notifyTitle.trim() || !notifyBody.trim() || notifyMut.isPending}
                className="flex-1 h-10 rounded-xl text-sm font-semibold bg-[#4A9EFF] text-white hover:bg-[#4A9EFF]/90 disabled:opacity-50 transition-all"
              >
                {notifyMut.isPending ? "Envoi…" : "Envoyer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
