import React, { useState, useEffect, useCallback } from 'react';
import { Icon } from './components/Icon.jsx';
import { Stack } from './components/UI.jsx';
import * as Screens from './screens/index.js';

const SCREEN_COMPONENTS = Screens;

// ============================================================
// LEVÔ · App
// Stage chrome + hierarchical flow navigation · 92 telas
// ============================================================


const APPS = [
  {
    id: "cliente",
    name: "App Cliente",
    accent: "var(--primary)",
    flows: [
      {
        id: "onboarding",
        name: "Onboarding",
        screens: [
          { id: "splash",   label: "Splash",         cmp: "ScreenSplash" },
          { id: "login",    label: "Login",          cmp: "ScreenLogin" },
          { id: "otp",      label: "Código email",   cmp: "ScreenOTP" },
          { id: "phone",    label: "Telefone",       cmp: "ScreenPhone" },
          { id: "forgot",   label: "Esqueci senha",  cmp: "ScreenForgotPassword" },
          { id: "reset",    label: "Nova senha",     cmp: "ScreenResetPassword" },
          { id: "locperm",  label: "Localização",    cmp: "ScreenLocationPermission" },
          { id: "pushperm", label: "Notificações",   cmp: "ScreenPushPermission" },
          { id: "context",  label: "Contexto",       cmp: "ScreenContext" },
        ],
      },
      {
        id: "verificado",
        name: "Pedido verificado",
        screens: [
          { id: "home",         label: "Vitrine",         cmp: "ScreenHome" },
          { id: "merchant",     label: "Estabelecimento", cmp: "ScreenMerchant" },
          { id: "merch-closed", label: "Restaurante fechado", cmp: "ScreenMerchantClosed" },
          { id: "product",      label: "Produto",         cmp: "ScreenProduct" },
          { id: "empty",        label: "Carrinho vazio",  cmp: "ScreenEmptyCart" },
          { id: "cart",         label: "Carrinho",        cmp: "ScreenCart" },
          { id: "add-addr",     label: "Adicionar endereço", cmp: "ScreenAddAddress" },
          { id: "checkout",     label: "Pagamento",       cmp: "ScreenCheckout" },
          { id: "add-card",     label: "Adicionar cartão", cmp: "ScreenAddCard" },
          { id: "pay-fail",     label: "Pagamento recusado", cmp: "ScreenPaymentFailed" },
          { id: "success",      label: "Pedido pago",     cmp: "ScreenSuccess" },
        ],
      },
      {
        id: "tracking",
        name: "Tracking",
        screens: [
          { id: "od",       label: "Detalhe pedido", cmp: "ScreenOrderDetail" },
          { id: "map",      label: "Mapa",           cmp: "ScreenMap" },
          { id: "rejected", label: "Pedido rejeitado", cmp: "ScreenOrderRejected" },
          { id: "cap-canc", label: "Capitão cancelou", cmp: "ScreenCaptainCanceled" },
          { id: "rated",    label: "Entregue",       cmp: "ScreenDelivered" },
          { id: "cancel",   label: "Cancelar",       cmp: "ScreenCancelOrder" },
        ],
      },
      {
        id: "freeform",
        name: "Pedido freeform",
        screens: [
          { id: "ff-new",   label: "Pedido livre",       cmp: "ScreenFreeform" },
          { id: "ff-wait",  label: "Aguardando Capitão", cmp: "ScreenAwaiting" },
          { id: "ff-acc",   label: "Aceito · PIX",       cmp: "ScreenFreeformAccepted" },
          { id: "ff-chat",  label: "Chat",               cmp: "ScreenChat" },
          { id: "ff-over",  label: "Buffer estourou",    cmp: "ScreenFreeformOverflow" },
        ],
      },
      {
        id: "trust",
        name: "Trust & Safety",
        screens: [
          { id: "report",   label: "Reportar problema", cmp: "ScreenReportIssue" },
          { id: "refund",   label: "Reembolso",          cmp: "ScreenRefundRequest" },
          { id: "susp",     label: "Conta suspensa",     cmp: "ScreenAccountSuspended" },
          { id: "rep-user", label: "Denunciar",          cmp: "ScreenReportUser" },
          { id: "privacy",  label: "Privacidade · LGPD", cmp: "ScreenPrivacyCenter" },
        ],
      },
      {
        id: "conta",
        name: "Conta",
        screens: [
          { id: "profile",  label: "Perfil",       cmp: "ScreenClientProfile" },
          { id: "addr",     label: "Endereços",    cmp: "ScreenAddresses" },
          { id: "pay",      label: "Pagamento",    cmp: "ScreenPayments" },
          { id: "hist",     label: "Pedidos",      cmp: "ScreenOrderHistory" },
          { id: "notifs",   label: "Notificações", cmp: "ScreenNotifications" },
          { id: "referral", label: "Indicar",      cmp: "ScreenReferral" },
          { id: "loyalty",  label: "LEVÔ Points",  cmp: "ScreenLoyalty" },
          { id: "email",    label: "Comunicação",  cmp: "ScreenEmailPrefs" },
          { id: "help",     label: "Ajuda",        cmp: "ScreenSupport" },
        ],
      },
      {
        id: "states",
        name: "Discover & Estados",
        screens: [
          { id: "discover", label: "Discover",     cmp: "ScreenDiscover" },
          { id: "tutorial", label: "Tutorial",     cmp: "ScreenTutorial" },
          { id: "offline",  label: "Sem conexão",  cmp: "ScreenOffline" },
          { id: "maint",    label: "Manutenção",   cmp: "ScreenMaintenance" },
        ],
      },
    ],
  },
  {
    id: "capitao",
    name: "App Capitão",
    accent: "oklch(60% 0.165 38)",
    flows: [
      {
        id: "capitao-onb",
        name: "Cadastro",
        screens: [
          { id: "c-login",  label: "Login",           cmp: "ScreenCaptainLogin" },
          { id: "c-onb",    label: "Documentação",    cmp: "ScreenCaptainOnboarding" },
          { id: "c-prof",   label: "Perfil",          cmp: "ScreenCaptainProfile" },
          { id: "c-docs",   label: "Docs vencendo",   cmp: "ScreenDocsExpired" },
          { id: "c-rev",    label: "Avaliações",      cmp: "ScreenCaptainReviews" },
          { id: "c-ach",    label: "Conquistas",      cmp: "ScreenAchievements" },
        ],
      },
      {
        id: "capitao-flow",
        name: "Operação",
        screens: [
          { id: "c-home",  label: "Dashboard",      cmp: "ScreenCaptainHome" },
          { id: "c-map",   label: "Mapa & zonas",   cmp: "ScreenCaptainMap" },
          { id: "c-order", label: "Aceitar pedido", cmp: "ScreenCaptainOrder" },
          { id: "c-pick",  label: "Conferir coleta",cmp: "ScreenCaptainPickup" },
          { id: "c-act",   label: "Entrega ativa",  cmp: "ScreenCaptainActive" },
          { id: "c-proof", label: "Comprovar",      cmp: "ScreenDeliveryProof" },
          { id: "c-brk",   label: "Pausar",         cmp: "ScreenCaptainBreak" },
          { id: "c-hist",  label: "Histórico",      cmp: "ScreenCaptainHistory" },
        ],
      },
      {
        id: "capitao-fin",
        name: "Financeiro & SOS",
        screens: [
          { id: "c-earn",  label: "Ganhos",        cmp: "ScreenCaptainEarnings" },
          { id: "c-cash",  label: "Saque PIX",     cmp: "ScreenCaptainCashout" },
          { id: "c-bank",  label: "Recebimento",   cmp: "ScreenCaptainBank" },
          { id: "c-sos",   label: "Emergência",    cmp: "ScreenCaptainSOS" },
        ],
      },
    ],
  },
  {
    id: "parceiro",
    name: "App Parceiro",
    accent: "oklch(48% 0.085 195)",
    flows: [
      {
        id: "parceiro-onb",
        name: "Cadastro",
        screens: [
          { id: "p-login", label: "Login",      cmp: "ScreenPartnerLogin" },
          { id: "p-onb",   label: "Onboarding", cmp: "ScreenPartnerOnboarding" },
        ],
      },
      {
        id: "parceiro-flow",
        name: "Operação",
        screens: [
          { id: "p-orders", label: "Fila de pedidos", cmp: "ScreenPartnerOrders" },
          { id: "p-order",  label: "Novo pedido",     cmp: "ScreenPartnerOrder" },
          { id: "p-dash",   label: "Dashboard",       cmp: "ScreenPartnerDashboard" },
          { id: "p-sales",  label: "Relatório",       cmp: "ScreenPartnerSales" },
          { id: "p-rev",    label: "Avaliações",      cmp: "ScreenPartnerReviews" },
          { id: "p-inv",    label: "Notas fiscais",   cmp: "ScreenInvoice" },
        ],
      },
      {
        id: "parceiro-manage",
        name: "Cardápio",
        screens: [
          { id: "p-menu",   label: "Cardápio",       cmp: "ScreenPartnerMenu" },
          { id: "p-new",    label: "Novo produto",   cmp: "ScreenPartnerNewProduct" },
          { id: "p-prod",   label: "Editar produto", cmp: "ScreenPartnerProduct" },
          { id: "p-promo",  label: "Promoção",       cmp: "ScreenPartnerPromo" },
          { id: "p-set",    label: "Configurações",  cmp: "ScreenPartnerSettings" },
          { id: "p-help",   label: "Suporte",        cmp: "ScreenPartnerSupport" },
        ],
      },
    ],
  },
  {
    id: "pousada",
    name: "App Pousada · B2B",
    accent: "oklch(54% 0.135 155)",
    flows: [
      {
        id: "pousada-onb",
        name: "Entrada",
        screens: [
          { id: "b2b-login", label: "Login",       cmp: "ScreenB2BLogin" },
          { id: "b2b-onb",   label: "Cadastro",    cmp: "ScreenB2BOnboarding" },
          { id: "b2b-spl",   label: "Boas-vindas", cmp: "ScreenB2BSplash" },
        ],
      },
      {
        id: "pousada-flow",
        name: "Gestão",
        screens: [
          { id: "b2b-dash",  label: "Dashboard",     cmp: "ScreenB2B" },
          { id: "b2b-multi", label: "Multi-pousada", cmp: "ScreenMultiProperty" },
          { id: "b2b-rooms", label: "Quartos",       cmp: "ScreenB2BRooms" },
          { id: "b2b-guest", label: "Hóspede",       cmp: "ScreenB2BGuest" },
          { id: "b2b-qr",    label: "QR Code",       cmp: "ScreenB2BQR" },
          { id: "b2b-rep",   label: "Relatório",     cmp: "ScreenB2BReport" },
          { id: "b2b-pro",   label: "Promoções",     cmp: "ScreenB2BPromos" },
          { id: "b2b-help",  label: "Suporte",       cmp: "ScreenB2BSupport" },
        ],
      },
    ],
  },
];

// Build flat index with sequential step numbers + breadcrumb info
const FLAT = [];
APPS.forEach(app => {
  app.flows.forEach(flow => {
    flow.screens.forEach(s => {
      FLAT.push({
        ...s,
        step: String(FLAT.length + 1).padStart(2, "0"),
        appId: app.id, appName: app.name,
        flowId: flow.id, flowName: flow.name,
        accent: app.accent,
        eyebrow: `${app.name.replace("App ", "")} · ${flow.name}`,
        title: s.label,
      });
    });
  });
});

function App() {
  const [idx, setIdx] = useState(0);
  const screen = FLAT[idx];

  const next = useCallback(() => setIdx(i => Math.min(FLAT.length - 1, i + 1)), []);
  const prev = useCallback(() => setIdx(i => Math.max(0, i - 1)), []);

  useEffect(() => {
    function onKey(e) {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  // Auto-scroll active item into view in left rail
  useEffect(() => {
    const el = document.querySelector(`[data-step-id="${screen.id}"]`);
    if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [screen.id]);

  const ScreenCmp = SCREEN_COMPONENTS[screen.cmp];

  return (
    <div className="lvo-stage">
      {/* LEFT RAIL */}
      <aside className="lvo-stage__rail">
        <div className="lvo-brandmark">
          <div className="lvo-brandmark__wordmark">LEV<em>Ô</em></div>
          <div className="lvo-brandmark__tagline">React · Vite · CSS Globals</div>
        </div>

        <div style={{
          padding: "10px 12px",
          background: "var(--surface-2)",
          borderRadius: 12,
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: 10,
            background: "var(--success-soft)",
            color: "var(--success-soft-fg)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Icon name="check" size={16} strokeWidth={2.4} />
          </div>
          <Stack direction="column" gap={0}>
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 15, fontWeight: 700,
              color: "var(--fg)", letterSpacing: "-0.02em",
              fontVariantNumeric: "tabular-nums",
            }}>{FLAT.length} telas</span>
            <span style={{ fontSize: 10.5, color: "var(--fg-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.08em", fontWeight: 600, textTransform: "uppercase" }}>
              4 apps · {APPS.reduce((s, a) => s + a.flows.length, 0)} fluxos
            </span>
          </Stack>
        </div>

        {APPS.map(app => (
          <div key={app.id} className="lvo-rail-section">
            <div className="lvo-rail-section__label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 6, height: 6, borderRadius: 99, background: app.accent }} />
              {app.name}
            </div>
            {app.flows.map(flow => (
              <div key={flow.id} style={{ marginBottom: 6 }}>
                {app.flows.length > 1 && (
                  <div style={{
                    fontFamily: "var(--font-mono)", fontSize: 9.5,
                    letterSpacing: "0.14em", textTransform: "uppercase",
                    color: "var(--fg-subtle)", fontWeight: 600,
                    padding: "4px 12px 2px", marginTop: 4,
                  }}>{flow.name}</div>
                )}
                {flow.screens.map(s => {
                  const flatIdx = FLAT.findIndex(f => f.id === s.id);
                  const isActive = flatIdx === idx;
                  const isVisited = flatIdx < idx;
                  const cls = [
                    "lvo-step",
                    isActive && "lvo-step--active",
                    isVisited && "lvo-step--visited",
                  ].filter(Boolean).join(" ");
                  return (
                    <button key={s.id} data-step-id={s.id} onClick={() => setIdx(flatIdx)} className={cls}>
                      <span className="lvo-step__num">{FLAT[flatIdx].step}</span>
                      <span className="lvo-step__label">{s.label}</span>
                      <span className="lvo-step__dot" />
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        ))}

        <div style={{ marginTop: 16, paddingTop: 18, borderTop: "1px solid var(--border)" }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 9.5,
            letterSpacing: "0.16em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
            lineHeight: 1.5,
          }}>
            ↔ Setas do teclado<br/>
            navegam entre telas
          </div>
        </div>
      </aside>

      {/* CENTER */}
      <main className="lvo-stage__main">
        <div className="lvo-screen-title">
          <span className="lvo-screen-title__eyebrow">{screen.eyebrow}</span>
          <h2 className="lvo-screen-title__h">{screen.title}</h2>
          <p className="lvo-screen-title__sub">
            Tela {screen.step} de {String(FLAT.length).padStart(2, "0")}
          </p>
        </div>

        <div key={screen.id} className="lvo-fade-in">
          {ScreenCmp ? <ScreenCmp onContinue={next} onBack={prev} /> : (
            <div style={{
              width: 400, height: 700, borderRadius: 48,
              background: "var(--surface-2)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "var(--fg-muted)", fontFamily: "var(--font-mono)",
            }}>Carregando {screen.cmp}…</div>
          )}
        </div>

        <div className="lvo-nav-controls">
          <button
            onClick={prev}
            disabled={idx === 0}
            style={{
              width: 36, height: 36, borderRadius: 99,
              background: idx === 0 ? "var(--surface-2)" : "var(--surface)",
              color: idx === 0 ? "var(--fg-subtle)" : "var(--fg)",
              border: "1px solid var(--border)",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: idx === 0 ? "not-allowed" : "pointer",
            }}
          >
            <Icon name="arrow-left" size={16} strokeWidth={2} />
          </button>
          <span className="lvo-nav-controls__counter">
            {String(idx + 1).padStart(2, "0")} / {String(FLAT.length).padStart(2, "0")}
          </span>
          <button
            onClick={next}
            disabled={idx === FLAT.length - 1}
            style={{
              width: 36, height: 36, borderRadius: 99,
              background: idx === FLAT.length - 1 ? "var(--surface-2)" : "var(--fg)",
              color: idx === FLAT.length - 1 ? "var(--fg-subtle)" : "var(--fg-on-primary)",
              border: "1px solid transparent",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: idx === FLAT.length - 1 ? "not-allowed" : "pointer",
            }}
          >
            <Icon name="arrow-right" size={16} strokeWidth={2} />
          </button>
        </div>
      </main>

      {/* RIGHT RAIL */}
      <aside className="lvo-stage__rail lvo-stage__rail--right">
        <div>
          <h4>Direção</h4>
          <div className="lvo-inspector__type-sample">Bricolage</div>
          <div className="lvo-inspector__type-sample" style={{ fontStyle: "italic" }}>Grotesque</div>
          <div className="lvo-inspector__type-sample--body" style={{ marginTop: 8 }}>
            Display · 600 · -0.025em
          </div>
          <div className="lvo-inspector__type-sample--body" style={{ marginTop: 14, fontFamily: "var(--font-body)" }}>
            Geist · The quick brown fox jumps over the lazy dog.
          </div>
          <div className="lvo-inspector__type-sample--body" style={{ marginTop: 14, fontFamily: "var(--font-mono)", fontSize: 12, letterSpacing: 0 }}>
            Geist Mono · 11px · 0.16em
          </div>
        </div>

        <div>
          <h4>Paleta · oklch</h4>
          <div className="lvo-inspector__group">
            {[
              { name: "primary",  v: "60% .165 38",  c: "var(--primary)" },
              { name: "fg",       v: "22% .014 55",  c: "var(--fg)" },
              { name: "bg",       v: "98% .006 75",  c: "var(--bg)" },
              { name: "surface-2",v: "96% .009 70",  c: "var(--surface-2)" },
              { name: "accent",   v: "46% .085 195", c: "var(--accent)" },
              { name: "success",  v: "54% .135 155", c: "var(--success)" },
              { name: "warning",  v: "66% .15 75",   c: "var(--warning)" },
              { name: "danger",   v: "54% .19 28",   c: "var(--danger)" },
            ].map(t => (
              <div key={t.name} className="lvo-token">
                <span className="lvo-token__swatch" style={{ background: t.c }} />
                <span className="lvo-token__name">{t.name}</span>
                <span className="lvo-token__val">{t.v}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4>Catálogo</h4>
          {APPS.map(app => {
            const total = app.flows.reduce((acc, f) => acc + f.screens.length, 0);
            const visited = FLAT.slice(0, idx + 1).filter(s => s.appId === app.id).length;
            return (
              <Stack key={app.id} direction="column" gap={4} style={{ marginBottom: 12 }}>
                <Stack direction="row" justify="space-between" align="center">
                  <Stack direction="row" gap={6} align="center">
                    <span style={{ width: 6, height: 6, borderRadius: 99, background: app.accent }} />
                    <span style={{
                      fontSize: 11.5, fontWeight: 600,
                      color: "var(--fg)",
                    }}>{app.name}</span>
                  </Stack>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 10,
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>{visited}/{total}</span>
                </Stack>
                <div style={{ height: 2, borderRadius: 99, background: "var(--surface-2)", overflow: "hidden" }}>
                  <div style={{
                    width: `${(visited / total) * 100}%`,
                    height: "100%", background: app.accent,
                  }} />
                </div>
              </Stack>
            );
          })}
        </div>
      </aside>
    </div>
  );
}

export default App;
