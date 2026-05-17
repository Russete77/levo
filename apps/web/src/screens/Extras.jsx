import React from 'react';
import { useState as useStateExtra } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, Input, InputGroup, PhoneFrame, ScreenHeader, Stack } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Extensões finais
// FreeformAccepted, NotificationCenter, CaptainOnboarding,
// CaptainPickup, CaptainReviews, PartnerPromo,
// B2BOnboarding, B2BQRCustom
// ============================================================


// ============================================================
// FREEFORM ACCEPTED — Capitão aceitou, paga via PIX
// ============================================================

function ScreenFreeformAccepted({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Capitão aceitou" subtitle="#LV-FF8K2 · 14:18" />

      {/* Captain card */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "20px 18px",
          background: "linear-gradient(135deg, var(--success-soft), oklch(96% 0.025 170))",
          borderColor: "transparent",
          borderRadius: 20,
        }}>
          <Stack direction="row" gap={16} align="center">
            <div style={{
              width: 64, height: 64, borderRadius: 99,
              background: "linear-gradient(135deg, oklch(85% 0.06 50), oklch(72% 0.16 42))",
              color: "white",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)",
              fontSize: 22, fontWeight: 700,
              flexShrink: 0,
              boxShadow: "var(--shadow-sm)",
            }}>JR</div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--success-soft-fg)", fontWeight: 600,
              }}>Aceitou em 2 min</span>
              <Stack direction="row" gap={5} align="center">
                <span style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 18, fontWeight: 600,
                  letterSpacing: "-0.02em", color: "var(--fg)",
                }}>Joaquim R.</span>
                <Icon name="badge-check" size={15} strokeWidth={2} style={{ color: "var(--success)" }} />
              </Stack>
              <Stack direction="row" gap={10}>
                <Stack direction="row" gap={3} align="center">
                  <Icon name="star-filled" size={12} style={{ color: "oklch(72% 0.16 70)" }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--fg)" }}>4,93</span>
                </Stack>
                <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 600 }}>· 312 entregas</span>
              </Stack>
            </Stack>
            <Stack direction="row" gap={6}>
              <IconButton icon="message-circle" variant="solid" />
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* PIX section */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600,
          marginBottom: 10,
        }}>Pague agora · PIX</div>
        <h2 style={{
          fontFamily: "var(--font-display)",
          fontSize: 26, fontWeight: 600,
          letterSpacing: "-0.025em", lineHeight: 1.1,
          margin: "0 0 16px", color: "var(--fg)",
        }}>
          R$ 120,00<br/>
          <span style={{ fontSize: 14, fontWeight: 500, color: "var(--fg-muted)", letterSpacing: "0" }}>
            pra liberar o Capitão.
          </span>
        </h2>

        {/* QR code */}
        <Card style={{ padding: 20, borderRadius: 18 }}>
          <div style={{
            width: "100%", aspectRatio: "1/1", maxWidth: 220,
            margin: "0 auto 14px",
            padding: 14, borderRadius: 14,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            position: "relative",
          }}>
            <div style={{
              width: "100%", height: "100%",
              background: `
                repeating-conic-gradient(var(--fg) 0% 25%, transparent 0% 50%) 50% / 12px 12px,
                var(--surface)
              `,
              position: "relative",
            }}>
              {[{ t: 6, l: 6 }, { t: 6, r: 6 }, { b: 6, l: 6 }].map((p, i) => (
                <div key={i} style={{
                  position: "absolute",
                  top: p.t, left: p.l, right: p.r, bottom: p.b,
                  width: 28, height: 28,
                  border: "3px solid var(--fg)",
                  borderRadius: 4,
                  background: "var(--surface)",
                }} />
              ))}
              <div style={{
                position: "absolute", top: "50%", left: "50%",
                transform: "translate(-50%, -50%)",
                width: 40, height: 40, borderRadius: 10,
                background: "var(--surface)", color: "var(--primary)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon name="logo-pix" size={22} strokeWidth={1.8} />
              </div>
            </div>
          </div>

          <Stack direction="row" gap={6} align="center" justify="center" style={{ marginBottom: 8 }}>
            <Icon name="clock" size={13} strokeWidth={2} style={{ color: "var(--fg-muted)" }} />
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 11,
              color: "var(--fg-muted)", fontWeight: 600,
              letterSpacing: "0.06em",
            }}>Expira em 04:32</span>
          </Stack>

          <Button variant="outline" size="sm" block leftIcon="copy">
            Copiar código PIX
          </Button>
        </Card>
      </div>

      {/* Notice */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "12px 14px",
          background: "var(--surface-2)",
          borderColor: "transparent",
          borderRadius: 12,
        }}>
          <Stack direction="row" gap={11} align="flex-start">
            <Icon name="info" size={17} strokeWidth={2} style={{ color: "var(--fg-muted)", flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 12, color: "var(--fg-muted)", lineHeight: 1.45, fontWeight: 500 }}>
              <strong style={{ color: "var(--fg)", fontWeight: 700 }}>Sobrou da pré-autorização?</strong> Volta automaticamente pro seu cartão em até 7 dias.
            </span>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="check" onClick={onContinue}>
          Já paguei · acompanhar
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// NOTIFICATION CENTER — shared
// ============================================================

function ScreenNotifications({ onContinue, onBack }) {
  const items = [
    { id: "1", type: "primary", icon: "navigation", title: "Capitão a caminho", sub: "Joaquim já saiu da pizzaria. ETA 8 min.", time: "agora", unread: true },
    { id: "2", type: "success", icon: "check", title: "Pagamento confirmado", sub: "PIX de R$ 101,85 recebido. Pedido #LV-A3X9K2.", time: "12 min", unread: true },
    { id: "3", type: "accent",  icon: "sparkles", title: "Cupom novo da casa", sub: "Pizzaria do Mar liberou 10% para você. Validade 7 dias.", time: "2h" },
    { id: "4", type: "warning", icon: "ticket", title: "Lembrete · avalie sua entrega", sub: "Como foi o pedido #LV-A1J2K7 da Burger da Praia?", time: "ontem" },
    { id: "5", type: "neutral", icon: "info", title: "Política de privacidade atualizada", sub: "Revisamos os termos. Reveja antes do próximo pedido.", time: "3 dias" },
  ];

  const tones = {
    primary: { bg: "var(--primary-soft)", fg: "var(--primary-soft-fg)" },
    success: { bg: "var(--success-soft)", fg: "var(--success-soft-fg)" },
    accent:  { bg: "var(--accent-soft)",  fg: "var(--accent-soft-fg)" },
    warning: { bg: "var(--warning-soft)", fg: "var(--warning-soft-fg)" },
    neutral: { bg: "var(--surface-2)",    fg: "var(--fg-muted)" },
  };

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader
        onBack={onBack}
        title="Notificações"
        subtitle="2 não lidas"
        right={<span style={{ fontSize: 12, color: "var(--primary)", fontWeight: 700 }}>Marcar todas</span>}
      />

      {/* Tabs */}
      <div style={{
        padding: "0 22px",
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
      }}>
        <Stack direction="row" gap={20}>
          {[
            { label: "Tudo", count: 5, active: true },
            { label: "Pedidos", count: 2 },
            { label: "Promos", count: 1 },
            { label: "Sistema", count: 1 },
          ].map(t => (
            <button key={t.label} style={{
              padding: "12px 0",
              borderBottom: `2px solid ${t.active ? "var(--fg)" : "transparent"}`,
              color: t.active ? "var(--fg)" : "var(--fg-muted)",
              fontSize: 13.5, fontWeight: 600,
              display: "flex", alignItems: "center", gap: 6,
              letterSpacing: "-0.005em",
            }}>
              {t.label}
              {t.count > 0 && (
                <span style={{
                  minWidth: 16, height: 16, padding: "0 5px", borderRadius: 99,
                  background: t.active ? "var(--fg)" : "var(--surface-2)",
                  color: t.active ? "var(--fg-on-primary)" : "var(--fg-muted)",
                  fontSize: 9.5, fontWeight: 700,
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                }}>{t.count}</span>
              )}
            </button>
          ))}
        </Stack>
      </div>

      {/* Section: today */}
      <div style={{ padding: "16px 22px 4px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 8,
        }}>Hoje</div>
      </div>

      <div style={{ padding: "0 22px 0", display: "flex", flexDirection: "column", gap: 8 }}>
        {items.slice(0, 3).map(n => {
          const t = tones[n.type];
          return (
            <Card key={n.id} interactive style={{
              padding: 14, borderRadius: 14,
              background: n.unread ? "var(--surface)" : "var(--surface)",
              borderColor: n.unread ? "var(--border-strong)" : "var(--border)",
              position: "relative",
            }}>
              {n.unread && <span style={{
                position: "absolute", top: 14, right: 14,
                width: 7, height: 7, borderRadius: 99,
                background: "var(--primary)",
              }} />}
              <Stack direction="row" gap={12} align="flex-start">
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: t.bg, color: t.fg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name={n.icon} size={17} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={3} style={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" gap={6} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 14, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{n.title}</span>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 10,
                      color: "var(--fg-subtle)", marginLeft: "auto",
                      fontWeight: 500,
                      paddingRight: n.unread ? 12 : 0,
                    }}>{n.time}</span>
                  </Stack>
                  <span style={{ fontSize: 12.5, color: "var(--fg-muted)", lineHeight: 1.4, fontWeight: 500 }}>
                    {n.sub}
                  </span>
                </Stack>
              </Stack>
            </Card>
          );
        })}
      </div>

      <div style={{ padding: "16px 22px 4px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 8,
        }}>Antes</div>
      </div>

      <div style={{ padding: "0 22px 26px", display: "flex", flexDirection: "column", gap: 8 }}>
        {items.slice(3).map(n => {
          const t = tones[n.type];
          return (
            <Card key={n.id} interactive style={{
              padding: 14, borderRadius: 14,
              background: "var(--surface)",
              opacity: 0.85,
            }}>
              <Stack direction="row" gap={12} align="flex-start">
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: t.bg, color: t.fg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name={n.icon} size={17} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={3} style={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" gap={6} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 14, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{n.title}</span>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 10,
                      color: "var(--fg-subtle)", marginLeft: "auto",
                      fontWeight: 500,
                    }}>{n.time}</span>
                  </Stack>
                  <span style={{ fontSize: 12.5, color: "var(--fg-muted)", lineHeight: 1.4, fontWeight: 500 }}>
                    {n.sub}
                  </span>
                </Stack>
              </Stack>
            </Card>
          );
        })}
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CAPTAIN ONBOARDING — multi-step cadastro
// ============================================================

function ScreenCaptainOnboarding({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
        <Stack direction="row" gap={8} align="center">
          <span style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.16em", color: "var(--fg-subtle)", fontWeight: 600,
          }}>02 / 04</span>
          <Stack direction="row" gap={3}>
            <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--success)" }} />
            <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--primary)" }} />
            <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--surface-3)" }} />
            <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--surface-3)" }} />
          </Stack>
        </Stack>
      </div>

      <div style={{ padding: "24px 28px 16px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 12,
        }}>Documentação</div>

        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: 30, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Pra rodar na ilha,<br/>preciso ver alguns docs.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px" }}>
          Tudo criptografado, validado em até 24h. Você só começa a rodar depois que sair tudo OK.
        </p>

        {/* Doc upload cards */}
        <Stack direction="column" gap={12}>
          {[
            { id: "self",  i: "user",         t: "Selfie de identificação",  s: "Tire uma foto sua agora", state: "done" },
            { id: "rg",    i: "credit-card",  t: "CNH ou RG",                s: "Frente e verso", state: "uploading" },
            { id: "comp",  i: "home",         t: "Comprovante de residência", s: "Conta de luz/água/internet", state: "todo" },
            { id: "veic",  i: "wind",         t: "Foto do veículo",          s: "Bicicleta, moto ou a pé", state: "todo" },
          ].map(d => {
            const tones = {
              done: { bg: "var(--success-soft)", fg: "var(--success)", label: "Validado", icon: "badge-check" },
              uploading: { bg: "var(--warning-soft)", fg: "var(--warning-soft-fg)", label: "Enviando", icon: "clock" },
              todo: { bg: "var(--surface-2)", fg: "var(--fg-subtle)", label: "Pendente", icon: "plus" },
            };
            const t = tones[d.state];
            return (
              <Card key={d.id} interactive style={{ padding: 14, borderRadius: 14 }}>
                <Stack direction="row" gap={12} align="center">
                  <div style={{
                    width: 44, height: 44, borderRadius: 12,
                    background: t.bg, color: t.fg,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    <Icon name={d.i} size={20} strokeWidth={1.8} />
                  </div>
                  <Stack direction="column" gap={3} style={{ flex: 1, minWidth: 0 }}>
                    <span style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 14, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{d.t}</span>
                    <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{d.s}</span>
                  </Stack>
                  <Stack direction="row" gap={4} align="center" style={{
                    padding: "5px 10px", borderRadius: 99,
                    background: t.bg, color: t.fg,
                  }}>
                    <Icon name={t.icon} size={11} strokeWidth={2.2} />
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 9.5,
                      letterSpacing: "0.08em", fontWeight: 700,
                    }}>{t.label.toUpperCase()}</span>
                  </Stack>
                </Stack>
              </Card>
            );
          })}
        </Stack>

        <div style={{ marginTop: 24 }}>
          <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={onContinue}>
            Continuar
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CAPTAIN PICKUP — chegou na loja, validar pedido
// ============================================================

function ScreenCaptainPickup({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Conferir pedido" subtitle="Você chegou · 09:54" />

      {/* Merchant */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{ padding: 14, borderRadius: 16 }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: "linear-gradient(135deg, oklch(88% 0.06 50), oklch(75% 0.13 45))",
              color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="pizza" size={22} strokeWidth={1.4} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <Stack direction="row" gap={5} align="center">
                <span style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 15, fontWeight: 600,
                  letterSpacing: "-0.02em", color: "var(--fg)",
                }}>Pizzaria do Mar</span>
                <Icon name="badge-check" size={14} strokeWidth={2} style={{ color: "var(--success)" }} />
              </Stack>
              <Stack direction="row" gap={5} align="center" style={{ color: "var(--fg-muted)" }}>
                <Icon name="map-pin" size={11} strokeWidth={2} />
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>Rua Getúlio Vargas, 89</span>
              </Stack>
            </Stack>
            <IconButton icon="phone" />
          </Stack>
        </Card>
      </div>

      {/* Checklist */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600,
          marginBottom: 12,
        }}>Confira antes de sair</div>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { i: "pizza", l: "1× Margherita · Média", note: "+ mussarela extra · sem cebola", check: true },
            { i: "pizza", l: "1× Calabresa · Média",  note: "Sem adicionais", check: true },
            { i: "shopping-bag", l: "Embalagem lacrada", note: "Selo de segurança intacto", check: false },
          ].map((it, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "14px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <button style={{
                width: 24, height: 24, borderRadius: 7,
                border: `2px solid ${it.check ? "var(--success)" : "var(--border-strong)"}`,
                background: it.check ? "var(--success)" : "transparent",
                color: "white",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                {it.check && <Icon name="check" size={13} strokeWidth={3} />}
              </button>
              <div style={{
                width: 40, height: 40, borderRadius: 11,
                background: "var(--surface-2)", color: "var(--fg-muted)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <Icon name={it.i} size={18} strokeWidth={1.6} />
              </div>
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--fg)", letterSpacing: "-0.01em" }}>
                  {it.l}
                </span>
                <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                  {it.note}
                </span>
              </Stack>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Customer info */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Próxima parada · 600m</div>
        <Card style={{ padding: 14, borderRadius: 16 }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 40, height: 40, borderRadius: 11,
              background: "var(--accent-soft)", color: "var(--accent-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="building" size={18} strokeWidth={2} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Pousada do Mar · Qt 7</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Rua da Praia, 145 · Mariana R.
              </span>
            </Stack>
            <IconButton icon="navigation" variant="solid" />
          </Stack>
        </Card>
      </div>

      {/* Notice */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "12px 14px",
          background: "var(--warning-soft)",
          borderColor: "transparent",
          borderRadius: 12,
        }}>
          <Stack direction="row" gap={11} align="flex-start">
            <Icon name="info" size={17} strokeWidth={2} style={{ color: "var(--warning-soft-fg)", flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 12, color: "var(--warning-soft-fg)", lineHeight: 1.45, fontWeight: 500 }}>
              <strong style={{ fontWeight: 800 }}>Algo errado?</strong> Tire foto e abra suporte antes de sair. Você não é responsável por divergências reportadas.
            </span>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="navigation" onClick={onContinue}>
          Saí com o pedido · navegar
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CAPTAIN REVIEWS — avaliações recebidas
// ============================================================

function ScreenCaptainReviews({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Avaliações" subtitle="Joaquim · 312 entregas" />

      {/* Summary */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{ padding: 20, borderRadius: 18 }}>
          <Stack direction="row" gap={20} align="center">
            <Stack direction="column" gap={2} align="flex-start">
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 48, fontWeight: 600,
                letterSpacing: "-0.04em", lineHeight: 1,
                color: "var(--fg)", fontVariantNumeric: "tabular-nums",
              }}>4,93</span>
              <Stack direction="row" gap={2}>
                {[1,2,3,4,5].map(n => (
                  <Icon key={n} name="star-filled" size={13} style={{ color: "oklch(72% 0.16 70)" }} />
                ))}
              </Stack>
              <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500, marginTop: 2 }}>
                de 248 avaliações
              </span>
            </Stack>
            <Stack direction="column" gap={6} style={{ flex: 1 }}>
              {[
                { s: 5, c: 218, p: 88 },
                { s: 4, c: 24,  p: 10 },
                { s: 3, c: 4,   p: 2 },
                { s: 2, c: 2,   p: 1 },
                { s: 1, c: 0,   p: 0 },
              ].map(r => (
                <Stack key={r.s} direction="row" gap={6} align="center">
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--fg-muted)", width: 8 }}>{r.s}</span>
                  <Icon name="star-filled" size={9} style={{ color: "oklch(72% 0.16 70)" }} />
                  <div style={{ flex: 1, height: 5, borderRadius: 99, background: "var(--surface-2)" }}>
                    <div style={{ width: `${r.p}%`, height: "100%", background: "oklch(72% 0.16 70)", borderRadius: 99 }} />
                  </div>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 10,
                    color: "var(--fg-muted)", width: 22, textAlign: "right",
                    fontVariantNumeric: "tabular-nums", fontWeight: 600,
                  }}>{r.c}</span>
                </Stack>
              ))}
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Top tags */}
      <div style={{ padding: "16px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 10,
        }}>Mais elogiado</div>
        <Stack direction="row" gap={6} style={{ flexWrap: "wrap" }}>
          {[
            { l: "Rápido", c: 142 },
            { l: "Educado", c: 128 },
            { l: "Pontual", c: 96 },
            { l: "Cuidadoso", c: 71 },
            { l: "Atencioso", c: 58 },
          ].map(t => (
            <span key={t.l} style={{
              padding: "7px 12px", borderRadius: 99,
              background: "var(--success-soft)",
              color: "var(--success-soft-fg)",
              fontSize: 12, fontWeight: 700,
              display: "inline-flex", alignItems: "center", gap: 5,
              letterSpacing: "-0.005em",
            }}>
              {t.l}
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                opacity: 0.65, fontWeight: 600,
              }}>{t.c}</span>
            </span>
          ))}
        </Stack>
      </div>

      {/* Reviews list */}
      <div style={{ padding: "22px 22px 4px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Recentes</div>
      </div>

      <div style={{ padding: "0 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        {[
          { name: "Mariana R.", time: "agora", stars: 5, text: "Super rápido! Trouxe tudo embalado direitinho, atencioso com a recepção da pousada. Recomendo demais.", tags: ["Rápido", "Cuidadoso"] },
          { name: "Pedro M.",   time: "2h",    stars: 5, text: "Joaquim é fera. Avisou no chat assim que saiu do mercado e chegou antes do tempo.", tags: ["Pontual"] },
          { name: "Camila S.",  time: "ontem", stars: 4, text: "Tudo certo. Demorou um pouquinho mais por causa da chuva, mas tranquilo.", tags: [] },
        ].map((r, i) => (
          <Card key={i} style={{ padding: 16, borderRadius: 16 }}>
            <Stack direction="row" justify="space-between" align="flex-start" style={{ marginBottom: 8 }}>
              <Stack direction="row" gap={10} align="center">
                <div style={{
                  width: 36, height: 36, borderRadius: 99,
                  background: "var(--surface-2)", color: "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "var(--font-display)",
                  fontSize: 13, fontWeight: 700,
                }}>{r.name.split(" ").map(s => s[0]).join("")}</div>
                <Stack direction="column" gap={1}>
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 13.5, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{r.name}</span>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 10,
                    color: "var(--fg-subtle)", fontWeight: 500,
                  }}>{r.time}</span>
                </Stack>
              </Stack>
              <Stack direction="row" gap={1}>
                {[1,2,3,4,5].map(n => (
                  <Icon key={n} name="star-filled" size={12} style={{ color: n <= r.stars ? "oklch(72% 0.16 70)" : "oklch(90% 0.012 65)" }} />
                ))}
              </Stack>
            </Stack>
            <p style={{ fontSize: 13, color: "var(--fg)", lineHeight: 1.5, margin: "0 0 10px", fontWeight: 500 }}>
              {r.text}
            </p>
            {r.tags.length > 0 && (
              <Stack direction="row" gap={4} style={{ flexWrap: "wrap" }}>
                {r.tags.map(t => (
                  <Badge key={t} variant="success">{t}</Badge>
                ))}
              </Stack>
            )}
          </Card>
        ))}
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// PARTNER PROMO — criar promoção
// ============================================================

function ScreenPartnerPromo({ onContinue, onBack }) {
  const [type, setType] = useStateExtra("percent");

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Nova promoção" subtitle="Atraia mais pedidos esta semana" />

      {/* Promo type */}
      <div style={{ padding: "12px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 10,
        }}>Tipo</div>
        <Stack direction="column" gap={8}>
          {[
            { id: "percent",  l: "Desconto %",       s: "Ex: 20% off em pizzas", i: "ticket", popular: true },
            { id: "fixed",    l: "Desconto fixo",    s: "Ex: R$ 10 off acima de R$ 50", i: "credit-card" },
            { id: "freeship", l: "Frete grátis",     s: "Acima de um valor mínimo", i: "bike" },
          ].map(o => {
            const isS = type === o.id;
            return (
              <button key={o.id} onClick={() => setType(o.id)} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "13px 14px", borderRadius: 14,
                border: `1px solid ${isS ? "var(--primary)" : "var(--border)"}`,
                background: isS ? "var(--primary-soft)" : "var(--surface)",
                textAlign: "left", width: "100%",
              }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 12,
                  background: isS ? "var(--primary)" : "var(--surface-2)",
                  color: isS ? "var(--fg-on-primary)" : "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name={o.i} size={20} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={2} style={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" gap={6} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 14, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{o.l}</span>
                    {o.popular && <Badge variant="primary">+ Popular</Badge>}
                  </Stack>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{o.s}</span>
                </Stack>
                <div style={{
                  width: 22, height: 22, borderRadius: 99,
                  border: `2px solid ${isS ? "var(--primary)" : "var(--border-strong)"}`,
                  background: isS ? "var(--primary)" : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  {isS && <span style={{ width: 8, height: 8, background: "white", borderRadius: 99 }} />}
                </div>
              </button>
            );
          })}
        </Stack>
      </div>

      {/* Value + minimum */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="row" gap={10}>
          <InputGroup label="Desconto">
            <div style={{ position: "relative" }}>
              <Input defaultValue="20" placeholder="0" style={{
                paddingRight: 42, fontWeight: 700,
                fontFamily: "var(--font-display)", fontSize: 18,
                letterSpacing: "-0.02em",
                fontVariantNumeric: "tabular-nums",
              }} />
              <span style={{
                position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)",
                fontSize: 16, fontWeight: 700, color: "var(--primary)",
              }}>%</span>
            </div>
          </InputGroup>
          <InputGroup label="Pedido mínimo">
            <div style={{ position: "relative" }}>
              <span style={{
                position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
                fontSize: 13, fontWeight: 700, color: "var(--fg-subtle)",
                fontFamily: "var(--font-mono)",
              }}>R$</span>
              <Input defaultValue="50" placeholder="0" style={{
                paddingLeft: 42, fontWeight: 700,
                fontFamily: "var(--font-display)", fontSize: 18,
                letterSpacing: "-0.02em",
                fontVariantNumeric: "tabular-nums",
              }} />
            </div>
          </InputGroup>
        </Stack>
      </div>

      {/* Coupon code */}
      <div style={{ padding: "20px 22px 0" }}>
        <InputGroup label="Código do cupom" hint="Maiúsculas, sem espaços. Hóspedes copiam e colam.">
          <div style={{ position: "relative" }}>
            <Input defaultValue="ILHAGRANDE20" style={{
              fontFamily: "var(--font-mono)", letterSpacing: "0.08em",
              textTransform: "uppercase", fontWeight: 700,
              paddingRight: 80,
            }} />
            <button style={{
              position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)",
              background: "var(--surface-2)", color: "var(--fg)",
              padding: "6px 11px", borderRadius: 9,
              fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700,
              letterSpacing: "0.06em",
              display: "flex", alignItems: "center", gap: 4,
            }}>
              <Icon name="sparkles" size={11} strokeWidth={2} /> GERAR
            </button>
          </div>
        </InputGroup>
      </div>

      {/* Duration */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 10,
        }}>Duração</div>
        <Stack direction="row" gap={6}>
          {[
            { l: "Hoje",    on: false },
            { l: "7 dias",  on: true },
            { l: "30 dias", on: false },
            { l: "Custom",  on: false },
          ].map(d => (
            <button key={d.l} style={{
              flex: 1, padding: "11px 6px",
              borderRadius: 12,
              border: `1px solid ${d.on ? "var(--primary)" : "var(--border)"}`,
              background: d.on ? "var(--primary-soft)" : "var(--surface)",
              color: d.on ? "var(--primary)" : "var(--fg-muted)",
              fontSize: 12.5, fontWeight: 700,
              letterSpacing: "-0.005em",
            }}>
              {d.l}
            </button>
          ))}
        </Stack>
      </div>

      {/* Preview */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 10,
        }}>Como aparece pro cliente</div>
        <Card style={{
          padding: 16, borderRadius: 16,
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent",
        }}>
          <Stack direction="row" gap={14} align="center">
            <div style={{
              width: 56, height: 56, borderRadius: 16,
              background: "var(--primary)", color: "var(--fg-on-primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)",
              fontSize: 22, fontWeight: 700,
              letterSpacing: "-0.03em",
              flexShrink: 0,
            }}>20%</div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 16, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)",
                lineHeight: 1.15,
              }}>20% off na Pizzaria do Mar</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Mínimo R$ 50 · usar <strong style={{ color: "var(--fg)", fontFamily: "var(--font-mono)", fontWeight: 700 }}>ILHAGRANDE20</strong>
              </span>
            </Stack>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="sparkles" onClick={onContinue}>
          Publicar promoção
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// B2B ONBOARDING — setup inicial pousada
// ============================================================

function ScreenB2BOnboarding({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
        <Stack direction="row" gap={3}>
          <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--success)" }} />
          <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--primary)" }} />
          <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--surface-3)" }} />
        </Stack>
      </div>

      <div style={{ padding: "24px 28px 16px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--success)", fontWeight: 600, marginBottom: 12,
        }}>Sobre a sua pousada</div>

        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: 30, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Vamos configurar.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px" }}>
          Essas infos vão no QR Code, no recibo dos hóspedes e na sua página pública.
        </p>

        <Stack direction="column" gap={16}>
          <InputGroup label="Nome da pousada">
            <Input defaultValue="Pousada do Mar" placeholder="Como aparece na placa" />
          </InputGroup>

          <Stack direction="row" gap={10}>
            <InputGroup label="Quartos">
              <Input defaultValue="12" placeholder="0" style={{
                fontWeight: 700, fontFamily: "var(--font-display)", fontSize: 18,
                letterSpacing: "-0.02em",
                fontVariantNumeric: "tabular-nums",
              }} />
            </InputGroup>
            <InputGroup label="Categoria">
              <Stack direction="row" gap={6} align="center" style={{
                padding: "13px 14px", borderRadius: 14,
                border: "1px solid var(--border)", background: "var(--surface)",
              }}>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: "var(--fg)" }}>Pousada</span>
                <Icon name="chevron-down" size={14} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            </InputGroup>
          </Stack>

          <InputGroup label="Endereço">
            <Input defaultValue="Rua da Praia, 145 — Vila do Abraão" placeholder="Rua, número, bairro" />
          </InputGroup>

          <InputGroup label="CNPJ ou CPF">
            <Input defaultValue="33.123.456/0001-89" placeholder="00.000.000/0000-00" />
          </InputGroup>
        </Stack>

        {/* Logo upload */}
        <div style={{ marginTop: 22 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.16em", textTransform: "uppercase",
            color: "var(--fg-muted)", fontWeight: 500, marginBottom: 10,
          }}>Logo · opcional</div>
          <button style={{
            width: "100%", padding: 18,
            borderRadius: 14,
            background: "var(--surface)",
            border: "1px dashed var(--border-strong)",
            color: "var(--fg-muted)",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            fontSize: 13, fontWeight: 600,
          }}>
            <Icon name="plus" size={17} strokeWidth={2} style={{ color: "var(--primary)" }} />
            Subir logo da pousada
          </button>
          <span style={{ fontSize: 11, color: "var(--fg-subtle)", display: "block", marginTop: 6, fontWeight: 500 }}>
            PNG ou JPG, fundo transparente preferível, até 2MB.
          </span>
        </div>

        <div style={{ marginTop: 28 }}>
          <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={onContinue}>
            Continuar
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// B2B QR CUSTOMIZE — personalizar QR Code
// ============================================================

function ScreenB2BQR({ onContinue, onBack }) {
  const [color, setColor] = useStateExtra("warm");
  const [size, setSize] = useStateExtra("A4");

  const palettes = {
    warm:   { dark: "oklch(40% 0.14 38)",  bg: "oklch(96% 0.04 55)" },
    ocean:  { dark: "oklch(34% 0.08 195)", bg: "oklch(94% 0.025 195)" },
    sage:   { dark: "oklch(34% 0.11 155)", bg: "oklch(94% 0.045 155)" },
    mono:   { dark: "oklch(22% 0.014 55)", bg: "oklch(96% 0.009 70)" },
  };
  const palette = palettes[color];

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Customizar QR" subtitle="Pousada do Mar" right={<IconButton icon="share" />} />

      {/* Live preview */}
      <div style={{ padding: "12px 22px 0" }}>
        <div style={{
          padding: 28,
          borderRadius: 22,
          background: palette.bg,
          display: "flex", flexDirection: "column", alignItems: "center", gap: 16,
          transition: "background 220ms",
        }}>
          <div style={{
            fontFamily: "var(--font-display)",
            fontSize: 24, fontWeight: 700,
            letterSpacing: "-0.04em",
            color: palette.dark,
            lineHeight: 1,
          }}>
            Pousada do Mar
          </div>
          <div style={{
            width: 160, height: 160, borderRadius: 14,
            background: "var(--surface)",
            padding: 8,
            boxShadow: "var(--shadow-sm)",
            position: "relative",
          }}>
            <div style={{
              width: "100%", height: "100%",
              background: `
                repeating-conic-gradient(${palette.dark} 0% 25%, transparent 0% 50%) 50% / 11px 11px,
                var(--surface)
              `,
              position: "relative",
              transition: "background 220ms",
            }}>
              {[{ t: 4, l: 4 }, { t: 4, r: 4 }, { b: 4, l: 4 }].map((p, i) => (
                <div key={i} style={{
                  position: "absolute",
                  top: p.t, left: p.l, right: p.r, bottom: p.b,
                  width: 22, height: 22,
                  border: `3px solid ${palette.dark}`,
                  borderRadius: 4,
                  background: "var(--surface)",
                  transition: "border-color 220ms",
                }} />
              ))}
              <div style={{
                position: "absolute", top: "50%", left: "50%",
                transform: "translate(-50%, -50%)",
                width: 32, height: 32, borderRadius: 9,
                background: palette.dark, color: "white",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 700,
                letterSpacing: "-0.03em",
                transition: "background 220ms",
              }}>
                Ô
              </div>
            </div>
          </div>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.16em", textTransform: "uppercase",
            color: palette.dark, fontWeight: 700, opacity: 0.8,
            textAlign: "center",
          }}>
            Aponte a câmera e peça pelo LEVÔ
          </div>
        </div>
      </div>

      {/* Color picker */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 10,
        }}>Paleta</div>
        <Stack direction="row" gap={10}>
          {Object.entries(palettes).map(([id, p]) => {
            const isS = color === id;
            return (
              <button key={id} onClick={() => setColor(id)} style={{
                flex: 1, padding: 10,
                borderRadius: 14,
                background: p.bg,
                border: `2px solid ${isS ? p.dark : "transparent"}`,
                cursor: "pointer",
                position: "relative",
                transition: "all 140ms",
              }}>
                <div style={{
                  width: "100%", aspectRatio: "1/1", borderRadius: 7,
                  background: p.dark,
                }} />
                {isS && (
                  <div style={{
                    position: "absolute", top: 4, right: 4,
                    width: 16, height: 16, borderRadius: 99,
                    background: p.dark, color: "white",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Icon name="check" size={11} strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </Stack>
      </div>

      {/* Size */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 10,
        }}>Tamanho do papel</div>
        <Stack direction="row" gap={6}>
          {[
            { id: "A6", l: "A6", s: "105×148" },
            { id: "A5", l: "A5", s: "148×210" },
            { id: "A4", l: "A4", s: "210×297" },
            { id: "card", l: "Cartão", s: "85×55" },
          ].map(o => {
            const isS = size === o.id;
            return (
              <button key={o.id} onClick={() => setSize(o.id)} style={{
                flex: 1, padding: "11px 6px",
                borderRadius: 12,
                border: `1px solid ${isS ? "var(--primary)" : "var(--border)"}`,
                background: isS ? "var(--primary-soft)" : "var(--surface)",
              }}>
                <div style={{
                  fontSize: 13, fontWeight: 700,
                  color: isS ? "var(--primary)" : "var(--fg)",
                }}>{o.l}</div>
                <div style={{
                  fontFamily: "var(--font-mono)", fontSize: 9.5,
                  color: isS ? "var(--primary-soft-fg)" : "var(--fg-subtle)",
                  marginTop: 1, fontWeight: 600,
                }}>{o.s}mm</div>
              </button>
            );
          })}
        </Stack>
      </div>

      {/* Extras */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Incluir no QR</div>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { l: "Logo da pousada no centro", on: true },
            { l: "Bordas decorativas",        on: true },
            { l: "Instruções em inglês/espanhol", on: false },
            { l: "Wi-Fi da pousada",          on: false },
          ].map((r, i, arr) => (
            <Stack key={r.l} direction="row" justify="space-between" align="center" style={{
              padding: "14px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
              <div style={{
                width: 36, height: 22, borderRadius: 99,
                background: r.on ? "var(--primary)" : "var(--surface-3)",
                position: "relative",
              }}>
                <div style={{
                  position: "absolute", top: 2,
                  left: r.on ? 16 : 2,
                  width: 18, height: 18, borderRadius: 99,
                  background: "white",
                  boxShadow: "var(--shadow-xs)",
                }} />
              </div>
            </Stack>
          ))}
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", gap: 10 }}>
        <Button variant="outline" size="lg" style={{ flex: 1 }} leftIcon="share">
          Compartilhar
        </Button>
        <Button variant="primary" size="lg" style={{ flex: 1.4 }} leftIcon="copy" onClick={onContinue}>
          Baixar PDF
        </Button>
      </div>
    </PhoneFrame>
  );
}

export {
  ScreenFreeformAccepted, ScreenNotifications,
  ScreenCaptainOnboarding, ScreenCaptainPickup, ScreenCaptainReviews,
  ScreenPartnerPromo,
  ScreenB2BOnboarding, ScreenB2BQR,
};
