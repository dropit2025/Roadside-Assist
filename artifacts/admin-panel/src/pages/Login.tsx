import { useState } from "react";
import { Shield, Eye, EyeOff } from "lucide-react";
import { login, AdminUser } from "@/lib/auth";

export default function Login({ onLogin }: { onLogin: (user: AdminUser) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setError("Veuillez remplir tous les champs"); return; }
    setLoading(true);
    setError("");
    try {
      const user = await login(email, password);
      onLogin(user);
    } catch (err: any) {
      setError(err.message || "Identifiants incorrects");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08080C] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FF6B35]/12 border border-[#FF6B35]/25 mb-5">
            <Shield size={28} className="text-[#FF6B35]" />
          </div>
          <div className="text-3xl font-black text-white tracking-tight">
            TOW<span className="text-[#FF6B35]">&</span>GO
          </div>
          <div className="text-xs text-[#8A8A9E] tracking-widest mt-1 uppercase">Espace Super Admin</div>
        </div>

        <div className="bg-[#0F0F1A] border border-[#1a1a28] rounded-2xl p-7">
          <h2 className="text-lg font-bold text-white mb-1">Connexion administrateur</h2>
          <p className="text-sm text-[#8A8A9E] mb-6">Accès réservé aux super admins</p>

          {error && (
            <div className="bg-red-500/8 border border-red-500/20 rounded-xl px-4 py-3 mb-5 text-sm text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#8A8A9E] uppercase tracking-wider mb-2">
                Adresse email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tow@go.fr"
                className="w-full h-12 bg-[#08080C] border border-[#1f1f30] rounded-xl px-4 text-sm text-white placeholder-[#3a3a50] focus:outline-none focus:border-[#FF6B35]/50 transition-colors"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8A8A9E] uppercase tracking-wider mb-2">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 bg-[#08080C] border border-[#1f1f30] rounded-xl px-4 pr-12 text-sm text-white placeholder-[#3a3a50] focus:outline-none focus:border-[#FF6B35]/50 transition-colors"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8A8A9E] hover:text-white transition-colors"
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 mt-2 rounded-xl font-bold text-sm bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  Connexion…
                </span>
              ) : "Se connecter"}
            </button>
          </form>
        </div>

        <p className="text-center text-[10px] text-[#4a4a5e] mt-6">
          Accès sécurisé · TOW&amp;GO © 2025
        </p>
      </div>
    </div>
  );
}
