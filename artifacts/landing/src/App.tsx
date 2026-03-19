import { useState, useEffect } from "react";

const FEATURES = [
  {
    icon: "⚡",
    title: "Dispatch en moins de 2 min",
    desc: "Notre algorithme sélectionne le meilleur prestataire selon la distance, la note et les disponibilités. Instantanément.",
  },
  {
    icon: "🛡️",
    title: "Prestataires 100% certifiés",
    desc: "Chaque professionnel est vérifié, assuré et noté. Zéro prestataire non qualifié sur la plateforme.",
  },
  {
    icon: "💳",
    title: "Tarif transparent, zéro surprise",
    desc: "Vous voyez le prix avant de confirmer. Paiement sécurisé intégré, ou prise en charge directe par votre assurance.",
  },
  {
    icon: "🛣️",
    title: "Panne autoroute gérée",
    desc: "Prestataire agréé autoroute dispatché en priorité. Coordination assurance incluse. Vous ne payez rien via l'app.",
  },
  {
    icon: "⭐",
    title: "Notation après chaque mission",
    desc: "Évaluez votre dépanneur. Vos notes alimentent notre algorithme pour toujours vous envoyer les meilleurs.",
  },
  {
    icon: "📋",
    title: "Constat amiable digital",
    desc: "En cas d'accident, remplissez et partagez le constat directement depuis l'app. Sans papier.",
  },
];

const STEPS = [
  { num: "01", title: "Déclarez votre panne", desc: "Choisissez le type de panne, entrez votre position (GPS ou adresse) et votre véhicule en 30 secondes." },
  { num: "02", title: "Checklist de sécurité", desc: "Confirmez vos mesures de sécurité (gilet, triangle, glissière). Votre sécurité est la priorité." },
  { num: "03", title: "Un pro dispatché", desc: "Notre algorithme sélectionne le meilleur prestataire certifié proche de vous. Il est prévenu en temps réel." },
  { num: "04", title: "Suivi & paiement", desc: "Suivez l'arrivée sur la carte. Le paiement est automatisé. Notez votre prestataire." },
];

const BREAKDOWN_TYPES = [
  { icon: "🚗", label: "Remorquage" },
  { icon: "🔋", label: "Batterie" },
  { icon: "⛽", label: "Carburant" },
  { icon: "🔒", label: "Clé perdue" },
  { icon: "🛞", label: "Pneu crevé" },
  { icon: "⚠️", label: "Accident" },
];

const TESTIMONIALS = [
  { name: "Marie L.", city: "Paris", stars: 5, text: "Dépanneur arrivé en 18 min sur l'A86. Remboursement assurance géré directement via l'app. Aucune démarche de ma part." },
  { name: "Thomas B.", city: "Lyon", stars: 5, text: "Batterie à plat le matin devant chez moi. En 2 clics j'avais un pro en route. L'app est vraiment simple." },
  { name: "Camille R.", city: "Bordeaux", stars: 5, text: "Pneu crevé sur l'A10. Le prestataire agréé autoroute était là en 25 min. Zéro stress, zéro paiement." },
];

function Stars({ n }: { n: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} style={{ color: i < n ? "#FACC15" : "#374151", fontSize: 14 }}>★</span>
      ))}
    </div>
  );
}

function BadgeButton({ store }: { store: "ios" | "android" }) {
  const isIos = store === "ios";
  const href = isIos ? "https://apps.apple.com" : "https://play.google.com/store";
  const badgeSrc = isIos ? "/landing/badge-appstore.svg" : "/landing/badge-playstore.svg";
  const alt = isIos ? "Télécharger sur l'App Store" : "Disponible sur Google Play";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "inline-block",
        height: 52,
        transition: "opacity .15s, transform .15s",
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = "0.85"; (e.currentTarget as HTMLElement).style.transform = "scale(1.03)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = "1"; (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}
    >
      <img src={badgeSrc} alt={alt} style={{ height: 52, width: "auto", display: "block" }} />
    </a>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const bg        = "#08080C";
  const surface   = "#0F0F1A";
  const border    = "rgba(255,255,255,0.07)";
  const primary   = "#FF6B35";
  const secondary = "#4A9EFF";
  const muted     = "rgba(255,255,255,0.40)";
  const mutedDim  = "rgba(255,255,255,0.20)";

  return (
    <div style={{ minHeight: "100vh", backgroundColor: bg, color: "#fff", fontFamily: "'Inter',-apple-system,BlinkMacSystemFont,sans-serif", overflowX: "hidden" }}>

      {/* ── NAV ── */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 50,
        transition: "background .3s, border-color .3s",
        backgroundColor: scrolled ? "rgba(8,8,12,0.92)" : "transparent",
        backdropFilter: scrolled ? "blur(12px)" : "none",
        borderBottom: scrolled ? `1px solid ${border}` : "1px solid transparent",
      }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 24px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: `linear-gradient(135deg, ${primary}, #FF3D00)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 14, color: "#fff" }}>T</div>
            <span style={{ fontWeight: 900, fontSize: 18, letterSpacing: "-0.5px" }}>TOW<span style={{ color: primary }}>&</span>GO</span>
          </div>

          {/* Desktop links */}
          <div style={{ display: "flex", gap: 32, fontSize: 14 }} className="hide-mobile">
            {[["#features", "Fonctionnalités"], ["#how", "Comment ça marche"], ["#testimonials", "Avis"], ["#providers", "Prestataires"]].map(([href, label]) => (
              <a key={href} href={href} style={{ color: muted, textDecoration: "none", transition: "color .15s" }}
                onMouseEnter={e => (e.currentTarget.style.color = "#fff")}
                onMouseLeave={e => (e.currentTarget.style.color = muted)}>
                {label}
              </a>
            ))}
          </div>

          <a href="#download"
            style={{ background: primary, color: "#fff", padding: "10px 20px", borderRadius: 12, fontSize: 14, fontWeight: 600, textDecoration: "none", transition: "background .15s" }}
            className="hide-mobile"
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = "#FF5520")}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = primary)}>
            📲 Télécharger
          </a>

          {/* Mobile burger */}
          <button onClick={() => setMenuOpen(!menuOpen)} style={{ background: "none", border: "none", color: muted, fontSize: 22, cursor: "pointer" }} className="show-mobile">
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div style={{ backgroundColor: surface, borderTop: `1px solid ${border}`, padding: "16px 24px" }}>
            {[["#features", "Fonctionnalités"], ["#how", "Comment ça marche"], ["#testimonials", "Avis"], ["#providers", "Prestataires"]].map(([href, label]) => (
              <a key={href} href={href} style={{ display: "block", color: muted, textDecoration: "none", padding: "10px 0", fontSize: 15, borderBottom: `1px solid ${border}` }} onClick={() => setMenuOpen(false)}>{label}</a>
            ))}
            <a href="#download" style={{ display: "block", textAlign: "center", backgroundColor: primary, color: "#fff", borderRadius: 12, padding: "12px 0", marginTop: 12, fontWeight: 600, textDecoration: "none" }} onClick={() => setMenuOpen(false)}>📲 Télécharger</a>
          </div>
        )}
      </nav>

      {/* ── HERO ── */}
      <section style={{ position: "relative", paddingTop: 120, paddingBottom: 80, paddingLeft: 24, paddingRight: 24, overflow: "hidden" }}>
        {/* Glows */}
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <div style={{ position: "absolute", top: 60, left: "50%", transform: "translateX(-60%)", width: 700, height: 600, borderRadius: "50%", background: `${primary}0D`, filter: "blur(120px)" }} />
          <div style={{ position: "absolute", top: 200, right: 40, width: 350, height: 350, borderRadius: "50%", background: `${secondary}0A`, filter: "blur(80px)" }} />
        </div>

        <div style={{ maxWidth: 1000, margin: "0 auto", textAlign: "center", position: "relative" }}>
          {/* Pill badge */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: `${primary}18`, border: `1px solid ${primary}33`, color: primary, fontSize: 12, fontWeight: 700, padding: "6px 16px", borderRadius: 999, marginBottom: 28, letterSpacing: "0.02em" }}>
            🚀 Assistance routière nouvelle génération
          </div>

          {/* Headline — Uber-style large + impactful */}
          <h1 style={{ fontSize: "clamp(40px, 7vw, 80px)", fontWeight: 900, lineHeight: 1.05, letterSpacing: "-2px", marginBottom: 20 }}>
            Le dépanneur
            <br />
            <span style={{ background: `linear-gradient(90deg, ${primary}, #FF8C00)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              qu'il vous faut,
            </span>
            <br />
            en 2 minutes.
          </h1>

          {/* Sub — chiffres + preuves */}
          <p style={{ fontSize: 18, color: muted, maxWidth: 520, margin: "0 auto 12px", lineHeight: 1.6 }}>
            +5 000 dépanneurs certifiés. 24h/24. Partout en France.
          </p>
          <p style={{ fontSize: 15, color: mutedDim, maxWidth: 440, margin: "0 auto 36px", lineHeight: 1.6 }}>
            Signalez votre panne. Un professionnel vérifié est dispatché. Vous êtes remis en route.
          </p>

          {/* 50/50 CTA hero */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 660, margin: "0 auto 28px" }} className="hero-cta-grid">
            {/* Client CTA */}
            <a href="#download" style={{
              background: primary, color: "#fff", borderRadius: 16, padding: "18px 20px", textDecoration: "none",
              fontWeight: 700, fontSize: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
              transition: "background .15s, transform .15s", boxShadow: `0 0 30px ${primary}35`
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "#FF5520"; (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = primary; (e.currentTarget as HTMLElement).style.transform = "translateY(0)"; }}>
              <span style={{ fontSize: 28 }}>🚗</span>
              <span>Je suis en panne</span>
              <span style={{ fontSize: 12, fontWeight: 400, color: "rgba(255,255,255,0.7)" }}>Télécharger l'app client</span>
            </a>

            {/* Provider CTA */}
            <a href="#providers" style={{
              background: `${secondary}18`, color: "#fff", borderRadius: 16, padding: "18px 20px", textDecoration: "none",
              fontWeight: 700, fontSize: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
              border: `1px solid ${secondary}30`, transition: "background .15s, transform .15s"
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = `${secondary}25`; (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = `${secondary}18`; (e.currentTarget as HTMLElement).style.transform = "translateY(0)"; }}>
              <span style={{ fontSize: 28 }}>🔧</span>
              <span>Je suis dépanneur</span>
              <span style={{ fontSize: 12, fontWeight: 400, color: "rgba(255,255,255,0.5)" }}>Rejoindre le réseau</span>
            </a>
          </div>

          {/* Store badges */}
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 44 }}>
            <BadgeButton store="ios" />
            <BadgeButton store="android" />
          </div>

          {/* Stats row */}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "16px 48px" }}>
            {[
              { value: "< 2 min", label: "Dispatch moyen" },
              { value: "5 000+", label: "Dépanneurs certifiés" },
              { value: "4.9 ★", label: "Note moyenne" },
              { value: "24/7", label: "Disponibilité" },
            ].map(({ value, label }) => (
              <div key={label} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 26, fontWeight: 900 }}>{value}</div>
                <div style={{ fontSize: 12, color: mutedDim, marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PANNE TYPES ── */}
      <section style={{ padding: "24px", borderTop: `1px solid ${border}`, borderBottom: `1px solid ${border}`, backgroundColor: surface }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <p style={{ textAlign: "center", fontSize: 11, color: mutedDim, textTransform: "uppercase", letterSpacing: "0.15em", fontWeight: 600, marginBottom: 20 }}>
            Tous types de pannes pris en charge
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12 }} className="breakdown-grid">
            {BREAKDOWN_TYPES.map(({ icon, label }) => (
              <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "14px 8px", borderRadius: 16, background: "rgba(255,255,255,0.03)", border: `1px solid ${border}` }}>
                <span style={{ fontSize: 28 }}>{icon}</span>
                <span style={{ fontSize: 11, color: muted, textAlign: "center", lineHeight: 1.3 }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AUTOROUTE BLOCK ── */}
      <section style={{ padding: "64px 24px" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{
            borderRadius: 28, border: "1px solid rgba(255,140,0,0.2)",
            background: "linear-gradient(135deg, rgba(255,140,0,0.08) 0%, rgba(15,15,26,0.95) 60%, rgba(8,8,12,0.98) 100%)",
            padding: "48px 40px", position: "relative", overflow: "hidden"
          }}>
            <div style={{ position: "absolute", top: -40, right: -40, width: 300, height: 300, background: "rgba(255,140,0,0.08)", borderRadius: "50%", filter: "blur(80px)", pointerEvents: "none" }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 40, alignItems: "center" }} className="autoroute-grid">
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(255,140,0,0.15)", border: "1px solid rgba(255,140,0,0.25)", color: "#FF8C00", fontSize: 11, fontWeight: 700, padding: "5px 12px", borderRadius: 999, marginBottom: 20, letterSpacing: "0.08em" }}>
                  🛣️ CAS AUTOROUTE
                </div>
                <h2 style={{ fontSize: "clamp(28px, 4vw, 42px)", fontWeight: 900, lineHeight: 1.1, letterSpacing: "-1px", marginBottom: 16 }}>
                  En panne sur autoroute ?
                  <br />
                  <span style={{ color: "#FF8C00" }}>On gère. Vous ne payez rien.</span>
                </h2>
                <p style={{ color: muted, lineHeight: 1.7, marginBottom: 24, fontSize: 15 }}>
                  Sur autoroute, nous identifions votre position, sélectionnons un prestataire
                  <strong style={{ color: "rgba(255,255,255,0.7)" }}> agréé autoroute </strong>
                  et coordonnons la prise en charge avec votre assureur.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {[
                    { icon: "📞", text: "Borne d'appel orange intégrée — tous les 2 km, localisation automatique" },
                    { icon: "🏆", text: "Prestataires agréés autoroute sélectionnés en priorité absolue" },
                    { icon: "💼", text: "Remboursement 100% coordonné avec votre assureur — 0 € à payer" },
                    { icon: "🗺️", text: "Indiquez votre PR (point de repère) pour une intervention ultra-précise" },
                  ].map(({ icon, text }) => (
                    <div key={text} style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                      <span style={{ fontSize: 18, flexShrink: 0, marginTop: 1 }}>{icon}</span>
                      <span style={{ fontSize: 14, color: muted, lineHeight: 1.6 }}>{text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, flexShrink: 0 }} className="autoroute-badge-col">
                <div style={{ width: 140, height: 140, borderRadius: "50%", background: "rgba(255,140,0,0.1)", border: "2px solid rgba(255,140,0,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64 }}>
                  🛣️
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 42, fontWeight: 900, color: "#FF8C00" }}>0 €</div>
                  <div style={{ fontSize: 11, color: mutedDim }}>via l'app</div>
                  <div style={{ fontSize: 11, color: "rgba(255,140,0,0.6)", marginTop: 2 }}>pris en charge assurance</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" style={{ padding: "64px 24px", backgroundColor: surface, borderTop: `1px solid ${border}` }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 52 }}>
            <p style={{ color: primary, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 10 }}>Comment ça marche</p>
            <h2 style={{ fontSize: "clamp(28px, 5vw, 48px)", fontWeight: 900, letterSpacing: "-1px" }}>Dépanné en 4 étapes</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20 }} className="steps-grid">
            {STEPS.map(({ num, title, desc }) => (
              <div key={num} style={{ background: bg, border: `1px solid ${border}`, borderRadius: 20, padding: 24 }}>
                <div style={{ fontSize: 32, fontWeight: 900, color: primary, marginBottom: 14 }}>{num}</div>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8, lineHeight: 1.3 }}>{title}</h3>
                <p style={{ fontSize: 13, color: muted, lineHeight: 1.7 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" style={{ padding: "64px 24px" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 52 }}>
            <p style={{ color: secondary, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 10 }}>Fonctionnalités</p>
            <h2 style={{ fontSize: "clamp(28px, 5vw, 48px)", fontWeight: 900, letterSpacing: "-1px" }}>Tout ce dont vous avez besoin</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }} className="features-grid">
            {FEATURES.map(({ icon, title, desc }) => (
              <div key={title} style={{ background: surface, border: `1px solid ${border}`, borderRadius: 20, padding: 24, transition: "border-color .2s" }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.14)")}
                onMouseLeave={e => (e.currentTarget.style.borderColor = border)}>
                <div style={{ fontSize: 36, marginBottom: 14 }}>{icon}</div>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>{title}</h3>
                <p style={{ fontSize: 13, color: muted, lineHeight: 1.7 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── RATING HIGHLIGHT ── */}
      <section style={{ padding: "48px 24px", backgroundColor: surface, borderTop: `1px solid ${border}`, borderBottom: `1px solid ${border}` }}>
        <div style={{ maxWidth: 700, margin: "0 auto", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>⭐</div>
          <h2 style={{ fontSize: "clamp(22px, 4vw, 36px)", fontWeight: 900, marginBottom: 12, letterSpacing: "-0.5px" }}>
            Chaque mission est notée — les meilleurs prestataires avancent
          </h2>
          <p style={{ color: muted, maxWidth: 500, margin: "0 auto 20px", lineHeight: 1.7, fontSize: 14 }}>
            Après chaque intervention, évaluez votre dépanneur de 1 à 5 étoiles. 
            Notre algorithme de dispatch favorise automatiquement les mieux notés dans leur zone. 
            Vos retours améliorent concrètement la qualité pour tous.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: 6, fontSize: 28 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} style={{ color: i < 4 ? "#FACC15" : "rgba(255,255,255,0.15)" }}>★</span>
            ))}
          </div>
          <p style={{ fontSize: 12, color: mutedDim, marginTop: 6 }}>4.9 / 5 — note moyenne de nos prestataires</p>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section id="testimonials" style={{ padding: "64px 24px" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 52 }}>
            <p style={{ color: "#22C55E", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 10 }}>Avis clients</p>
            <h2 style={{ fontSize: "clamp(28px, 5vw, 48px)", fontWeight: 900, letterSpacing: "-1px" }}>Ils ont été dépannés</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }} className="testimonials-grid">
            {TESTIMONIALS.map(({ name, city, stars, text }) => (
              <div key={name} style={{ background: surface, border: `1px solid ${border}`, borderRadius: 20, padding: 24 }}>
                <Stars n={stars} />
                <p style={{ fontSize: 14, color: muted, lineHeight: 1.7, margin: "16px 0 20px", fontStyle: "italic" }}>"{text}"</p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: `linear-gradient(135deg, ${primary}, #FF3D00)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 14, flexShrink: 0 }}>{name[0]}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{name}</div>
                    <div style={{ fontSize: 12, color: mutedDim }}>{city}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PROVIDERS CTA ── */}
      <section id="providers" style={{ padding: "64px 24px", backgroundColor: surface, borderTop: `1px solid ${border}` }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, alignItems: "center" }} className="providers-grid">
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: `${secondary}15`, border: `1px solid ${secondary}25`, color: secondary, fontSize: 11, fontWeight: 700, padding: "5px 12px", borderRadius: 999, marginBottom: 20, letterSpacing: "0.08em" }}>
                🔧 PRESTATAIRES
              </div>
              <h2 style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 900, lineHeight: 1.1, letterSpacing: "-1px", marginBottom: 16 }}>
                Vous êtes dépanneur ?
                <br />
                <span style={{ color: secondary }}>Rejoignez les 5 000.</span>
              </h2>
              <p style={{ color: muted, lineHeight: 1.7, marginBottom: 24, fontSize: 15 }}>
                Inscrivez-vous, faites vérifier vos documents et commencez à recevoir des missions dans votre zone. 
                Disponibilités entièrement gérées depuis l'app.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 28 }}>
                {[
                  "Missions dispatching automatique 24h/24 dans votre rayon",
                  "Paiement rapide et sécurisé après chaque intervention",
                  "Application dédiée prestataire — simple et efficace",
                  "Visibilité croissante grâce à vos notes client",
                ].map(item => (
                  <div key={item} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ width: 18, height: 18, borderRadius: "50%", background: `${secondary}18`, border: `1px solid ${secondary}28`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                      <span style={{ color: secondary, fontSize: 9, fontWeight: 900 }}>✓</span>
                    </div>
                    <span style={{ fontSize: 14, color: muted, lineHeight: 1.6 }}>{item}</span>
                  </div>
                ))}
              </div>
              <a href="https://play.google.com/store" target="_blank" rel="noopener noreferrer"
                style={{ display: "inline-flex", alignItems: "center", gap: 8, background: `${secondary}18`, border: `1px solid ${secondary}28`, color: secondary, borderRadius: 14, padding: "12px 22px", fontWeight: 600, textDecoration: "none", fontSize: 15, transition: "background .15s" }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = `${secondary}28`)}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = `${secondary}18`)}>
                🔧 Télécharger l'app prestataire
              </a>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }} className="providers-card-grid">
              {[
                { emoji: "🚚", title: "Remorquage", tag: "Les + demandés" },
                { emoji: "🔋", title: "Batterie & électrique", tag: "En forte hausse" },
                { emoji: "🛣️", title: "Agréé autoroute", tag: "Niche premium" },
                { emoji: "⚙️", title: "Multi-services", tag: "Polyvalent +" },
              ].map(({ emoji, title, tag }) => (
                <div key={title} style={{ background: bg, border: `1px solid ${border}`, borderRadius: 18, padding: 20, textAlign: "center", transition: "border-color .2s" }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = `${secondary}30`)}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = border)}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>{emoji}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>{title}</div>
                  <div style={{ fontSize: 11, color: secondary, marginTop: 4 }}>{tag}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── DOWNLOAD CTA ── */}
      <section id="download" style={{ padding: "80px 24px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg, ${primary}10, transparent, ${secondary}08)` }} />
          <div style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 900, height: 500, background: `${primary}07`, borderRadius: "50%", filter: "blur(100px)" }} />
        </div>
        <div style={{ maxWidth: 700, margin: "0 auto", textAlign: "center", position: "relative" }}>
          <div style={{ width: 80, height: 80, margin: "0 auto 20px", borderRadius: 24, background: `linear-gradient(135deg, ${primary}, #FF3D00)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, boxShadow: `0 0 60px ${primary}40` }}>
            🛞
          </div>
          <h2 style={{ fontSize: "clamp(32px, 6vw, 60px)", fontWeight: 900, letterSpacing: "-1.5px", lineHeight: 1.05, marginBottom: 12 }}>
            Téléchargez
            <br />
            <span style={{ color: primary }}>gratuitement.</span>
          </h2>
          <p style={{ color: muted, fontSize: 17, marginBottom: 32 }}>
            iPhone et Android. Inscription en 30 secondes.<br />Pas d'abonnement, pas de frais cachés.
          </p>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 20, flexWrap: "wrap", marginBottom: 28 }}>
            <BadgeButton store="ios" />
            <BadgeButton store="android" />
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 24, fontSize: 12, color: mutedDim, flexWrap: "wrap" }}>
            <span>✓ Gratuit à télécharger</span>
            <span>✓ Sans abonnement</span>
            <span>✓ Données RGPD sécurisées</span>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ padding: "36px 24px", borderTop: `1px solid ${border}`, backgroundColor: bg }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: 9, background: `linear-gradient(135deg, ${primary}, #FF3D00)`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 12 }}>T</div>
              <span style={{ fontWeight: 900, letterSpacing: "-0.5px" }}>TOW<span style={{ color: primary }}>&</span>GO</span>
            </div>
            <div style={{ display: "flex", gap: 24, fontSize: 13, color: mutedDim, flexWrap: "wrap" }}>
              {["CGU", "Politique de confidentialité", "Mentions légales", "Contact", "Presse"].map(l => (
                <a key={l} href="#" style={{ color: mutedDim, textDecoration: "none", transition: "color .15s" }}
                  onMouseEnter={e => (e.currentTarget.style.color = muted)}
                  onMouseLeave={e => (e.currentTarget.style.color = mutedDim)}>{l}</a>
              ))}
            </div>
          </div>
          <div style={{ textAlign: "center", fontSize: 12, color: "rgba(255,255,255,0.12)" }}>
            © {new Date().getFullYear()} TOW&GO SAS. Tous droits réservés. — 24h/24 - 7j/7 — France métropolitaine
          </div>
        </div>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { margin: 0; }
        .hide-mobile { display: flex !important; }
        .show-mobile { display: none !important; }
        @media (max-width: 768px) {
          .hide-mobile { display: none !important; }
          .show-mobile { display: block !important; }
          .hero-cta-grid { grid-template-columns: 1fr !important; max-width: 100% !important; }
          .breakdown-grid { grid-template-columns: repeat(3, 1fr) !important; }
          .steps-grid { grid-template-columns: 1fr 1fr !important; }
          .features-grid { grid-template-columns: 1fr !important; }
          .testimonials-grid { grid-template-columns: 1fr !important; }
          .providers-grid { grid-template-columns: 1fr !important; }
          .autoroute-grid { grid-template-columns: 1fr !important; }
          .autoroute-badge-col { display: none !important; }
          .providers-card-grid { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 480px) {
          .breakdown-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .steps-grid { grid-template-columns: 1fr !important; }
          .providers-card-grid { grid-template-columns: 1fr 1fr; }
        }
      `}</style>
    </div>
  );
}
