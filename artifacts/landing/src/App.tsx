import { useState, useEffect } from "react";

const STORE_LINKS = {
  appStore: "https://apps.apple.com",
  playStore: "https://play.google.com/store",
};

const FEATURES = [
  {
    icon: "⚡",
    title: "Dispatch ultra-rapide",
    desc: "Un dépanneur agréé dispatché en moins de 2 minutes. Géolocalisation temps réel de sa progression jusqu'à vous.",
  },
  {
    icon: "🛡️",
    title: "Prestataires certifiés",
    desc: "Chaque dépanneur est vérifié, noté et approuvé. Assurance professionnelle obligatoire.",
  },
  {
    icon: "💳",
    title: "Paiement sécurisé",
    desc: "Paiement intégré par carte ou via votre assurance. Transparence totale sur le tarif avant confirmation.",
  },
  {
    icon: "🛣️",
    title: "Autoroute & assurance",
    desc: "En cas de panne sur autoroute, nous trouvons un prestataire agréé autoroute et gérons le remboursement assurance.",
  },
  {
    icon: "⭐",
    title: "Système de notation",
    desc: "Notez votre prestataire après chaque mission. Vos retours améliorent la qualité du service pour tous.",
  },
  {
    icon: "📋",
    title: "Constat amiable digital",
    desc: "En cas d'accident, remplissez le constat directement dans l'app et partagez-le avec les autres parties.",
  },
];

const STEPS = [
  { num: "01", title: "Déclarez votre panne", desc: "Sélectionnez le type de problème, renseignez votre position (GPS ou adresse) et votre véhicule." },
  { num: "02", title: "Checklist de sécurité", desc: "Confirmez les mesures de sécurité : gilet, triangle, glissière. Votre sécurité avant tout." },
  { num: "03", title: "Dépanneur dispatché", desc: "Notre algorithme sélectionne le meilleur prestataire selon la distance, la note et les disponibilités." },
  { num: "04", title: "Suivi en temps réel", desc: "Suivez l'arrivée du dépanneur sur la carte. Paiement automatique à la fin de la mission." },
];

const BREAKDOWN_TYPES = [
  { icon: "🚗", label: "Remorquage" },
  { icon: "🔋", label: "Batterie" },
  { icon: "⛽", label: "Panne de carburant" },
  { icon: "🔒", label: "Clé perdue" },
  { icon: "🛞", label: "Pneu crevé" },
  { icon: "⚠️", label: "Accident" },
];

const TESTIMONIALS = [
  { name: "Marie L.", city: "Paris", stars: 5, text: "Dépanneur arrivé en 18 minutes sur l'A86. Service impeccable, prix transparent. J'ai eu le remboursement assurance sans démarches !" },
  { name: "Thomas B.", city: "Lyon", stars: 5, text: "Batterie à plat devant chez moi. En 2 clics j'avais quelqu'un en route. L'appli est vraiment intuitive." },
  { name: "Camille R.", city: "Bordeaux", stars: 5, text: "Pneu crevé sur l'A10. Le prestataire agréé autoroute était là en 25 min. La borne orange et l'app — parfait." },
];

function StarRating({ n }: { n: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={i < n ? "text-yellow-400" : "text-gray-600"}>★</span>
      ))}
    </div>
  );
}

function AppStoreButton({ store }: { store: "ios" | "android" }) {
  const isIos = store === "ios";
  return (
    <a
      href={isIos ? STORE_LINKS.appStore : STORE_LINKS.playStore}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 bg-white/10 hover:bg-white/15 border border-white/15 rounded-2xl px-5 py-3.5 transition-all group"
    >
      <span className="text-2xl">{isIos ? "🍎" : "🤖"}</span>
      <div className="text-left">
        <div className="text-white/60 text-[10px] font-medium uppercase tracking-wider">
          {isIos ? "Disponible sur" : "Disponible sur"}
        </div>
        <div className="text-white text-sm font-bold leading-tight">
          {isIos ? "App Store" : "Google Play"}
        </div>
      </div>
    </a>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#08080C] text-white overflow-x-hidden" style={{ fontFamily: "'Inter', -apple-system, sans-serif" }}>

      {/* ── NAV ── */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? "bg-[#08080C]/95 backdrop-blur-md border-b border-white/5" : ""}`}>
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FF6B35] to-[#FF3D00] flex items-center justify-center text-sm font-black">T</div>
            <span className="font-black text-lg tracking-tight">TOW<span className="text-[#FF6B35]">&</span>GO</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-white/60">
            <a href="#features" className="hover:text-white transition-colors">Fonctionnalités</a>
            <a href="#how" className="hover:text-white transition-colors">Comment ça marche</a>
            <a href="#testimonials" className="hover:text-white transition-colors">Avis</a>
            <a href="#providers" className="hover:text-white transition-colors">Devenir prestataire</a>
          </div>
          <a href="#download"
            className="hidden md:flex items-center gap-2 bg-[#FF6B35] hover:bg-[#FF5520] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all">
            📲 Télécharger
          </a>
          <button className="md:hidden text-white/60 hover:text-white" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
        {menuOpen && (
          <div className="md:hidden bg-[#0F0F1A] border-t border-white/5 px-6 py-4 space-y-3">
            {["Fonctionnalités", "Comment ça marche", "Avis", "Devenir prestataire"].map(l => (
              <a key={l} href="#" className="block text-sm text-white/60 hover:text-white py-2">{l}</a>
            ))}
            <a href="#download" className="block text-center bg-[#FF6B35] text-white text-sm font-semibold px-5 py-3 rounded-xl mt-2">
              📲 Télécharger gratuitement
            </a>
          </div>
        )}
      </nav>

      {/* ── HERO ── */}
      <section className="relative pt-32 pb-24 px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-[#FF6B35]/8 rounded-full blur-[120px]" />
          <div className="absolute top-40 right-10 w-[300px] h-[300px] bg-[#4A9EFF]/6 rounded-full blur-[80px]" />
        </div>

        <div className="max-w-4xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 bg-[#FF6B35]/10 border border-[#FF6B35]/20 text-[#FF6B35] text-xs font-semibold px-4 py-2 rounded-full mb-8">
            🚀 Assistance routière nouvelle génération
          </div>

          <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6 leading-[1.05]">
            En panne ?
            <br />
            <span className="bg-gradient-to-r from-[#FF6B35] to-[#FF8C00] bg-clip-text text-transparent">
              On arrive.
            </span>
          </h1>

          <p className="text-lg md:text-xl text-white/50 max-w-2xl mx-auto mb-10 leading-relaxed">
            TOW&GO met en relation les automobilistes en détresse avec des dépanneurs certifiés en moins de 2 minutes.
            Disponible 24h/24, 7j/7, partout en France.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
            <AppStoreButton store="ios" />
            <AppStoreButton store="android" />
          </div>

          {/* Stats bar */}
          <div className="flex flex-wrap justify-center gap-8 md:gap-16">
            {[
              { value: "< 2 min", label: "Temps de dispatch" },
              { value: "4.9 ★", label: "Note moyenne" },
              { value: "100%", label: "Prestataires vérifiés" },
              { value: "24/7", label: "Disponibilité" },
            ].map(({ value, label }) => (
              <div key={label} className="text-center">
                <div className="text-2xl md:text-3xl font-black text-white">{value}</div>
                <div className="text-xs text-white/40 mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PANNE TYPES ── */}
      <section className="py-12 px-6 border-y border-white/5 bg-[#0F0F1A]">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-xs text-white/30 uppercase tracking-widest mb-8 font-medium">Tous types de pannes pris en charge</p>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
            {BREAKDOWN_TYPES.map(({ icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white/3 border border-white/6 hover:bg-white/6 transition-all">
                <span className="text-3xl">{icon}</span>
                <span className="text-xs text-white/50 text-center leading-tight">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AUTOROUTE SPECIAL BLOCK ── */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="relative rounded-3xl overflow-hidden border border-[#FF8C00]/20 bg-gradient-to-br from-[#FF8C00]/8 via-[#0F0F1A] to-[#08080C] p-8 md:p-12">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF8C00]/10 rounded-full blur-[80px] pointer-events-none" />
            <div className="relative grid md:grid-cols-2 gap-10 items-center">
              <div>
                <div className="inline-flex items-center gap-2 bg-[#FF8C00]/15 border border-[#FF8C00]/25 text-[#FF8C00] text-xs font-bold px-3 py-1.5 rounded-full mb-6">
                  🛣️ AUTOROUTE
                </div>
                <h2 className="text-3xl md:text-4xl font-black mb-4 leading-tight">
                  En panne sur autoroute ?
                  <br />
                  <span className="text-[#FF8C00]">On gère tout.</span>
                </h2>
                <p className="text-white/50 mb-6 leading-relaxed">
                  Sur autoroute, les règles sont différentes. TOW&GO identifie votre position, 
                  dispatche un prestataire <strong className="text-white/70">agréé autoroute</strong> et coordinate 
                  la prise en charge avec votre assurance. <strong className="text-white/70">Vous ne payez rien via l'app.</strong>
                </p>
                <div className="space-y-3">
                  {[
                    { icon: "📞", text: "Borne d'appel orange tous les 2 km — accès direct depuis l'app" },
                    { icon: "🏆", text: "Prestataires agréés autoroute sélectionnés en priorité" },
                    { icon: "💼", text: "Remboursement coordonné avec votre assureur" },
                    { icon: "🗺️", text: "Indiquez votre PR (point de repère) pour une localisation précise" },
                  ].map(({ icon, text }) => (
                    <div key={text} className="flex items-start gap-3">
                      <span className="text-lg flex-shrink-0">{icon}</span>
                      <span className="text-sm text-white/60 leading-relaxed">{text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="hidden md:flex flex-col items-center justify-center gap-4">
                <div className="w-48 h-48 rounded-full bg-[#FF8C00]/10 border-2 border-[#FF8C00]/20 flex items-center justify-center">
                  <span className="text-8xl">🛣️</span>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-black text-[#FF8C00]">0 €</div>
                  <div className="text-xs text-white/40 mt-1">paiement via l'app</div>
                  <div className="text-xs text-white/30">pris en charge par votre assurance</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="py-20 px-6 bg-[#0F0F1A]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-[#FF6B35] text-xs font-bold uppercase tracking-widest mb-3">Comment ça marche</p>
            <h2 className="text-3xl md:text-5xl font-black">Dépanné en 4 étapes</h2>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {STEPS.map(({ num, title, desc }, i) => (
              <div key={num} className="relative">
                {i < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-white/10 to-transparent z-0" />
                )}
                <div className="bg-[#08080C] border border-white/8 rounded-2xl p-6 relative z-10 h-full">
                  <div className="text-[#FF6B35] text-3xl font-black mb-4">{num}</div>
                  <h3 className="text-base font-bold mb-2 leading-tight">{title}</h3>
                  <p className="text-sm text-white/40 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-[#4A9EFF] text-xs font-bold uppercase tracking-widest mb-3">Fonctionnalités</p>
            <h2 className="text-3xl md:text-5xl font-black">Tout ce dont vous avez besoin</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {FEATURES.map(({ icon, title, desc }) => (
              <div key={title} className="bg-[#0F0F1A] border border-white/6 rounded-2xl p-6 hover:border-white/12 transition-all group">
                <div className="text-4xl mb-4">{icon}</div>
                <h3 className="text-base font-bold mb-2">{title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── RATING HIGHLIGHT ── */}
      <section className="py-16 px-6 bg-[#0F0F1A] border-y border-white/5">
        <div className="max-w-4xl mx-auto text-center">
          <div className="text-5xl mb-4">⭐</div>
          <h2 className="text-2xl md:text-4xl font-black mb-4">Chaque mission est notée</h2>
          <p className="text-white/40 max-w-xl mx-auto mb-8 leading-relaxed">
            Après chaque intervention, évaluez votre dépanneur de 1 à 5 étoiles. 
            Ces notes alimentent notre algorithme de dispatch — les meilleurs prestataires 
            sont automatiquement prioritaires sur les prochaines demandes dans leur zone.
          </p>
          <div className="flex justify-center gap-2 text-3xl">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className={i < 4 ? "text-yellow-400" : "text-white/20"}>★</span>
            ))}
          </div>
          <p className="text-xs text-white/30 mt-2">Note moyenne actuelle des prestataires</p>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section id="testimonials" className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-[#22C55E] text-xs font-bold uppercase tracking-widest mb-3">Avis clients</p>
            <h2 className="text-3xl md:text-5xl font-black">Ils ont été dépannés</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {TESTIMONIALS.map(({ name, city, stars, text }) => (
              <div key={name} className="bg-[#0F0F1A] border border-white/6 rounded-2xl p-6">
                <StarRating n={stars} />
                <p className="text-sm text-white/60 leading-relaxed mt-4 mb-5">"{text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FF6B35] to-[#FF3D00] flex items-center justify-center text-xs font-black">
                    {name[0]}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{name}</div>
                    <div className="text-xs text-white/30">{city}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PROVIDERS CTA ── */}
      <section id="providers" className="py-20 px-6 bg-[#0F0F1A]">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-[#4A9EFF]/10 border border-[#4A9EFF]/20 text-[#4A9EFF] text-xs font-bold px-3 py-1.5 rounded-full mb-6">
                🔧 PRESTATAIRES
              </div>
              <h2 className="text-3xl md:text-4xl font-black mb-4 leading-tight">
                Vous êtes dépanneur ?
                <br />
                <span className="text-[#4A9EFF]">Rejoignez le réseau.</span>
              </h2>
              <p className="text-white/50 mb-6 leading-relaxed">
                Inscrivez-vous comme prestataire agréé TOW&GO. 
                Recevez des missions 24h/24 dans votre rayon d'action, 
                gérez vos disponibilités et développez votre chiffre d'affaires.
              </p>
              <div className="space-y-3 mb-8">
                {[
                  "Missions dispatching automatique dans votre zone",
                  "Paiement sécurisé et rapide après chaque intervention",
                  "Application dédiée prestataire",
                  "Visibilité croissante avec vos bonnes notes",
                ].map(item => (
                  <div key={item} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#4A9EFF]/15 border border-[#4A9EFF]/25 flex items-center justify-center flex-shrink-0">
                      <span className="text-[#4A9EFF] text-xs">✓</span>
                    </div>
                    <span className="text-sm text-white/60">{item}</span>
                  </div>
                ))}
              </div>
              <a href="https://play.google.com/store" target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#4A9EFF] hover:bg-[#3A8EEF] text-white text-sm font-semibold px-6 py-3 rounded-xl transition-all">
                🔧 Télécharger l'app prestataire
              </a>
            </div>
            <div className="hidden md:grid grid-cols-2 gap-4">
              {[
                { emoji: "🚚", title: "Remorquage", count: "Les + demandés" },
                { emoji: "🔋", title: "Batterie & électrique", count: "En forte hausse" },
                { emoji: "🛣️", title: "Agréé autoroute", count: "Niche premium" },
                { emoji: "⚙️", title: "Dépannage multi", count: "Polyvalent +" },
              ].map(({ emoji, title, count }) => (
                <div key={title} className="bg-[#08080C] border border-white/8 rounded-2xl p-5 text-center hover:border-[#4A9EFF]/20 transition-all">
                  <div className="text-3xl mb-2">{emoji}</div>
                  <div className="text-xs font-bold">{title}</div>
                  <div className="text-[10px] text-[#4A9EFF] mt-1">{count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── DOWNLOAD CTA ── */}
      <section id="download" className="py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-br from-[#FF6B35]/12 via-transparent to-[#4A9EFF]/8" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-[#FF6B35]/6 rounded-full blur-[100px]" />
        </div>
        <div className="max-w-3xl mx-auto text-center relative">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-[#FF6B35] to-[#FF3D00] flex items-center justify-center text-4xl shadow-2xl shadow-[#FF6B35]/30">
            🛞
          </div>
          <h2 className="text-4xl md:text-6xl font-black mb-4">
            Téléchargez
            <br />
            <span className="text-[#FF6B35]">gratuitement</span>
          </h2>
          <p className="text-white/40 mb-10 text-lg">
            Disponible sur iPhone et Android. Inscription gratuite, pas d'abonnement.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-10">
            <AppStoreButton store="ios" />
            <AppStoreButton store="android" />
          </div>
          <div className="flex items-center justify-center gap-6 text-xs text-white/25">
            <span>✓ Gratuit à télécharger</span>
            <span>✓ Sans abonnement</span>
            <span>✓ RGPD conforme</span>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="py-12 px-6 border-t border-white/5 bg-[#08080C]">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#FF6B35] to-[#FF3D00] flex items-center justify-center text-xs font-black">T</div>
              <span className="font-black tracking-tight">TOW<span className="text-[#FF6B35]">&</span>GO</span>
            </div>
            <div className="flex gap-6 text-sm text-white/30">
              <a href="#" className="hover:text-white/60 transition-colors">CGU</a>
              <a href="#" className="hover:text-white/60 transition-colors">Politique de confidentialité</a>
              <a href="#" className="hover:text-white/60 transition-colors">Contact</a>
              <a href="#" className="hover:text-white/60 transition-colors">Presse</a>
            </div>
          </div>
          <div className="text-center text-xs text-white/15 mt-8">
            © {new Date().getFullYear()} TOW&GO SAS. Tous droits réservés. — 24h/24 - 7j/7 — France métropolitaine
          </div>
        </div>
      </footer>
    </div>
  );
}
