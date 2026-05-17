import React from 'react';
import { useState as useStateClientCrit } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, Input, InputGroup, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Cliente Critical (P0)
// ScreenAddAddress, ScreenAddCard, ScreenEmptyCart,
// ScreenMerchantClosed, ScreenPaymentFailed
// ============================================================


// ADD ADDRESS — map picker
function ScreenAddAddress({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="light" scrollable>
      {/* Map */}
      <div style={{
        position: "relative", height: 280, marginTop: -50,
        background: "linear-gradient(135deg, oklch(94% 0.025 195), oklch(88% 0.04 175))",
        overflow: "hidden",
      }}>
        <svg width="100%" height="100%" viewBox="0 0 400 280" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, opacity: 0.15 }}>
          {[...Array(9)].map((_, i) => (
            <line key={`h${i}`} x1="0" y1={i * 32} x2="400" y2={i * 32} stroke="oklch(36% 0.08 195)" strokeWidth="0.5"/>
          ))}
          {[...Array(13)].map((_, i) => (
            <line key={`v${i}`} x1={i * 32} y1="0" x2={i * 32} y2="280" stroke="oklch(36% 0.08 195)" strokeWidth="0.5"/>
          ))}
          <path d="M 0,200 Q 100,180 200,190 T 400,170 L 400,280 L 0,280 Z" fill="oklch(82% 0.05 195)" opacity="0.6"/>
        </svg>

        <Stack direction="row" justify="space-between" align="center" style={{
          position: "absolute", top: 70, left: 0, right: 0, padding: "0 18px", zIndex: 5,
        }}>
          <IconButton icon="arrow-left" variant="glass" onClick={onBack} />
          <IconButton icon="search" variant="glass" />
        </Stack>

        {/* Center pin */}
        <div style={{
          position: "absolute", top: "50%", left: "50%",
          transform: "translate(-50%, -100%)",
          width: 44, height: 44, borderRadius: "50% 50% 50% 0",
          background: "var(--primary)",
          border: "4px solid white",
          boxShadow: "var(--shadow-md)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{ transform: "rotate(45deg)", color: "white" }}>
            <Icon name="map-pin" size={20} strokeWidth={2.2} />
          </div>
        </div>
        <div style={{
          position: "absolute", top: "50%", left: "50%",
          transform: "translate(-50%, -50%)",
          width: 14, height: 14, borderRadius: 99,
          background: "oklch(20% 0.02 60 / 0.2)",
        }} />
      </div>

      {/* Sheet */}
      <div style={{ background: "var(--surface)", borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -20, position: "relative", zIndex: 10 }}>
        <div style={{ display: "flex", justifyContent: "center", paddingTop: 12 }}>
          <div style={{ width: 40, height: 5, borderRadius: 99, background: "var(--border-strong)" }} />
        </div>

        <div style={{ padding: "16px 22px 0" }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            color: "var(--primary)", fontWeight: 600, marginBottom: 8,
          }}>Posicione o pin</div>
          <h2 style={{
            fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
            letterSpacing: "-0.025em", margin: "0 0 16px", color: "var(--fg)", lineHeight: 1.1,
          }}>Pra onde entregamos?</h2>

          <Card style={{
            padding: 14, marginBottom: 16,
            background: "var(--surface-2)", borderColor: "transparent",
            borderRadius: 14,
          }}>
            <Stack direction="row" gap={10} align="flex-start">
              <Icon name="navigation" size={18} strokeWidth={2} style={{ color: "var(--primary)", flexShrink: 0, marginTop: 1 }} />
              <Stack direction="column" gap={2} style={{ flex: 1 }}>
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                }}>Rua da Praia, 145</span>
                <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                  Vila do Abraão · Ilha Grande · RJ · 23968-000
                </span>
              </Stack>
            </Stack>
          </Card>

          <Stack direction="column" gap={14}>
            <Stack direction="row" gap={10}>
              <InputGroup label="Número">
                <Input defaultValue="145" placeholder="—" />
              </InputGroup>
              <InputGroup label="Complemento">
                <Input placeholder="Qt 7" defaultValue="Qt 7" />
              </InputGroup>
            </Stack>
            <InputGroup label="Ponto de referência" hint="Ajuda o Capitão a achar você">
              <Input placeholder="Ex: portão azul, em frente à padaria" defaultValue="Portão azul, em frente à praça" />
            </InputGroup>
          </Stack>

          <div style={{ marginTop: 18 }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.16em", textTransform: "uppercase",
              color: "var(--fg-muted)", fontWeight: 500, marginBottom: 10,
            }}>Marcador</div>
            <Stack direction="row" gap={6}>
              {[
                { l: "Casa", on: false, i: "home" },
                { l: "Trabalho", on: false, i: "store" },
                { l: "Pousada", on: true, i: "building" },
                { l: "Outro", on: false, i: "map-pin" },
              ].map(m => (
                <button key={m.l} style={{
                  flex: 1, padding: "11px 6px",
                  borderRadius: 12,
                  border: `1px solid ${m.on ? "var(--primary)" : "var(--border)"}`,
                  background: m.on ? "var(--primary-soft)" : "var(--surface)",
                  color: m.on ? "var(--primary)" : "var(--fg-muted)",
                  fontSize: 12.5, fontWeight: 700,
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                }}>
                  <Icon name={m.i} size={16} strokeWidth={1.8} />
                  {m.l}
                </button>
              ))}
            </Stack>
          </div>
        </div>

        <div style={{ padding: "22px 22px 26px" }}>
          <Button variant="primary" size="lg" block leftIcon="check" onClick={onContinue}>
            Salvar endereço
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

// ADD CARD
function ScreenAddCard({ onContinue, onBack }) {
  const [num, setNum] = useStateClientCrit("4727");

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Adicionar cartão" subtitle="Seguro · criptografia E2E" />

      {/* Live card preview */}
      <div style={{ padding: "12px 22px 0" }}>
        <div style={{
          padding: "20px 22px 18px",
          background: "linear-gradient(135deg, oklch(28% 0.05 280), oklch(20% 0.04 270))",
          color: "oklch(96% 0.01 75)",
          borderRadius: 18,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -30, right: -30,
            width: 180, height: 180, borderRadius: 99,
            background: "radial-gradient(circle, oklch(60% 0.165 38 / 0.4), transparent 70%)",
          }} />
          <div style={{ position: "relative" }}>
            <Stack direction="row" justify="space-between" align="flex-start" style={{ marginBottom: 28 }}>
              <Icon name="credit-card" size={22} strokeWidth={1.8} />
              <div style={{
                fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 800,
                letterSpacing: "-0.02em", fontStyle: "italic",
              }}>VISA</div>
            </Stack>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 17,
              letterSpacing: "0.18em", fontWeight: 600, marginBottom: 16,
            }}>•••• •••• •••• {num.padEnd(4, "•")}</div>
            <Stack direction="row" justify="space-between">
              <Stack direction="column" gap={2}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, opacity: 0.55, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 600 }}>Titular</span>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>MARIANA RODRIGUEZ</span>
              </Stack>
              <Stack direction="column" gap={2} align="flex-end">
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, opacity: 0.55, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 600 }}>Validade</span>
                <span style={{ fontSize: 12.5, fontWeight: 600, fontFamily: "var(--font-mono)" }}>MM/AA</span>
              </Stack>
            </Stack>
          </div>
        </div>
      </div>

      {/* Form */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="column" gap={14}>
          <InputGroup label="Número do cartão">
            <div style={{ position: "relative" }}>
              <Input
                value={`4242 4242 4242 ${num}`}
                onChange={e => setNum((e.target.value.replace(/\s/g, "")).slice(12, 16))}
                placeholder="0000 0000 0000 0000"
                style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.08em", fontWeight: 700, paddingRight: 60 }}
              />
              <div style={{
                position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                padding: "4px 9px", background: "var(--fg)", color: "var(--fg-on-primary)",
                borderRadius: 6, fontSize: 10, fontWeight: 800, fontFamily: "var(--font-display)",
                letterSpacing: "-0.01em", fontStyle: "italic",
              }}>VISA</div>
            </div>
          </InputGroup>

          <Stack direction="row" gap={10}>
            <InputGroup label="Validade">
              <Input defaultValue="09/27" placeholder="MM/AA" style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }} />
            </InputGroup>
            <InputGroup label="CVV">
              <div style={{ position: "relative" }}>
                <Input defaultValue="•••" placeholder="000" style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }} />
                <Icon name="lock" size={14} strokeWidth={2} style={{
                  position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)",
                  color: "var(--fg-subtle)",
                }} />
              </div>
            </InputGroup>
          </Stack>

          <InputGroup label="Titular · igual no cartão">
            <Input defaultValue="MARIANA RODRIGUEZ" placeholder="Nome completo" style={{ textTransform: "uppercase" }} />
          </InputGroup>

          <InputGroup label="CPF do titular">
            <Input defaultValue="123.456.789-00" placeholder="000.000.000-00" />
          </InputGroup>
        </Stack>
      </div>

      {/* Options */}
      <div style={{ padding: "20px 22px 0" }}>
        <Card style={{ padding: 14, borderRadius: 14 }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: "var(--primary-soft)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="sparkles" size={17} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>Usar como padrão</span>
              <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>Próximos pedidos cobram aqui</span>
            </Stack>
            <div style={{
              width: 36, height: 22, borderRadius: 99,
              background: "var(--primary)", position: "relative",
            }}>
              <div style={{
                position: "absolute", top: 2, left: 16,
                width: 18, height: 18, borderRadius: 99,
                background: "white", boxShadow: "var(--shadow-xs)",
              }} />
            </div>
          </Stack>
        </Card>
      </div>

      {/* Security */}
      <div style={{ padding: "16px 22px 0", display: "flex", justifyContent: "center", gap: 18 }}>
        {[
          { i: "shield-check", l: "Criptografia AES-256" },
          { i: "lock", l: "PCI DSS Level 1" },
        ].map(t => (
          <Stack key={t.l} direction="row" gap={5} align="center">
            <Icon name={t.i} size={13} strokeWidth={2} style={{ color: "var(--success)" }} />
            <span style={{ fontSize: 10.5, color: "var(--fg-muted)", fontWeight: 600 }}>{t.l}</span>
          </Stack>
        ))}
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="lock" onClick={onContinue}>
          Salvar com segurança
        </Button>
      </div>
    </PhoneFrame>
  );
}

// EMPTY CART
function ScreenEmptyCart({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Seu carrinho" />

      <div style={{
        padding: "60px 28px 32px",
        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
      }}>
        <div style={{
          width: 120, height: 120, borderRadius: 32,
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          color: "var(--primary)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 22,
        }}>
          <Icon name="shopping-cart" size={56} strokeWidth={1.4} />
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 10,
        }}>Carrinho vazio</div>

        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.1,
          margin: "0 0 12px", color: "var(--fg)", maxWidth: 280,
        }}>
          <em style={{ fontStyle: "italic", color: "var(--primary)" }}>Já que tu tá indo…</em><br/>
          bora começar?
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px", maxWidth: 300 }}>
          Sua próxima refeição tá a alguns toques de distância. A ilha inteira tá esperando.
        </p>

        <Button variant="primary" size="lg" block leftIcon="search" onClick={onContinue} style={{ maxWidth: 320 }}>
          Explorar lugares
        </Button>
      </div>

      {/* Suggestions */}
      <div style={{ padding: "12px 22px 26px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Que tal um destes?</div>

        <Stack direction="column" gap={8}>
          {[
            { n: "Pizzaria do Mar", c: "Margherita · R$ 38", icon: "pizza", tone: "warm" },
            { n: "Burger da Praia",  c: "Smash · R$ 28", icon: "beef", tone: "amber" },
            { n: "Mercado Caiçara",  c: "Pedido livre",   icon: "shopping-bag", tone: "ocean" },
          ].map((s, i) => (
            <Card key={i} interactive style={{ padding: 12, borderRadius: 13 }}>
              <Stack direction="row" gap={11} align="center">
                <PhotoSlot width={42} height={42} radius={11} tone={s.tone} icon={s.icon} />
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{s.n}</span>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{s.c}</span>
                </Stack>
                <Icon name="arrow-right" size={15} strokeWidth={2} style={{ color: "var(--primary)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>
    </PhoneFrame>
  );
}

// MERCHANT CLOSED
function ScreenMerchantClosed({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="light" scrollable>
      <div style={{
        position: "relative", height: 200, marginTop: -50,
        background: "linear-gradient(135deg, oklch(85% 0.05 50), oklch(72% 0.1 42))",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "oklch(98% 0.005 75)", opacity: 0.7,
      }}>
        <Icon name="pizza" size={90} strokeWidth={1.2} style={{ opacity: 0.4, filter: "grayscale(40%)" }} />
        <div style={{ position: "absolute", inset: 0, background: "oklch(20% 0.02 60 / 0.35)" }} />
        <Stack direction="row" justify="space-between" align="center" style={{
          position: "absolute", top: 70, left: 0, right: 0, padding: "0 18px", zIndex: 5,
        }}>
          <IconButton icon="arrow-left" variant="glass" onClick={onBack} />
          <IconButton icon="bell" variant="glass" />
        </Stack>
      </div>

      <div style={{ padding: "24px 22px 0" }}>
        <Stack direction="row" gap={8} align="center" style={{ marginBottom: 8 }}>
          <h2 style={{
            fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 600,
            letterSpacing: "-0.025em", margin: 0, color: "var(--fg)",
          }}>Pizzaria do Mar</h2>
          <Icon name="badge-check" size={17} strokeWidth={2} style={{ color: "var(--success)" }} />
        </Stack>

        <Stack direction="row" gap={6} style={{ marginBottom: 22 }}>
          <Badge variant="danger" leftIcon="clock">Fechado agora</Badge>
        </Stack>

        <Card style={{
          padding: "20px 20px",
          background: "linear-gradient(135deg, var(--warning-soft), oklch(96% 0.04 80))",
          borderColor: "transparent", borderRadius: 20,
          marginBottom: 18,
        }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 14 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 16,
              background: "var(--surface)", color: "var(--warning-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="clock" size={24} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={3}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--warning-soft-fg)", fontWeight: 600,
              }}>Reabre em</div>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)", lineHeight: 1,
              }}>4h 32min</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 600 }}>
                Hoje · 18:00
              </span>
            </Stack>
          </Stack>

          <Button variant="primary" size="md" block leftIcon="bell" onClick={onContinue}>
            Me avise quando abrir
          </Button>
        </Card>

        {/* Schedule */}
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Horário de funcionamento</div>
        <Card style={{ padding: 0, borderRadius: 14 }}>
          {[
            { d: "Seg–Qui", h: "18:00 → 23:30", today: false },
            { d: "Sexta",   h: "18:00 → 00:00", today: false },
            { d: "Sábado",  h: "12:00 → 00:00", today: true },
            { d: "Domingo", h: "Fechado", off: true },
          ].map((r, i, arr) => (
            <Stack key={i} direction="row" justify="space-between" align="center" style={{
              padding: "12px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
              background: r.today ? "var(--primary-soft)" : "transparent",
            }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 11.5,
                color: r.today ? "var(--primary)" : "var(--fg)", fontWeight: 700,
                letterSpacing: "0.04em",
              }}>{r.d} {r.today && "· hoje"}</span>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 12,
                color: r.off ? "var(--fg-subtle)" : "var(--fg)", fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
                fontStyle: r.off ? "italic" : "normal",
              }}>{r.h}</span>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Alternatives */}
      <div style={{ padding: "22px 22px 26px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Abertos agora · 8 perto de você</div>
        <Stack direction="column" gap={8}>
          {[
            { n: "Burger da Praia",  c: "Hambúrguer · 4,9 ★", icon: "beef", tone: "amber" },
            { n: "Peixe da Ilha",    c: "Frutos do mar · 4,7 ★", icon: "fish", tone: "ocean" },
          ].map((s, i) => (
            <Card key={i} interactive style={{ padding: 12, borderRadius: 13 }}>
              <Stack direction="row" gap={11} align="center">
                <PhotoSlot width={44} height={44} radius={11} tone={s.tone} icon={s.icon} />
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{s.n}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{s.c}</span>
                </Stack>
                <Icon name="arrow-right" size={15} strokeWidth={2} style={{ color: "var(--primary)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>
    </PhoneFrame>
  );
}

// PAYMENT FAILED
function ScreenPaymentFailed({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Pagamento" />

      {/* Hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "26px 22px",
          background: "linear-gradient(135deg, var(--danger-soft), oklch(94% 0.06 25))",
          borderColor: "transparent", borderRadius: 22,
          textAlign: "center",
        }}>
          <div style={{
            width: 76, height: 76, borderRadius: 24,
            background: "var(--surface)",
            color: "var(--danger)",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            marginBottom: 16,
            boxShadow: "var(--shadow-sm)",
          }}>
            <Icon name="x" size={36} strokeWidth={2.4} />
          </div>

          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            color: "var(--danger)", fontWeight: 600, marginBottom: 10,
          }}>Cartão recusado</div>

          <h2 style={{
            fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 600,
            letterSpacing: "-0.025em", lineHeight: 1.1,
            margin: "0 0 8px", color: "var(--fg)", fontStyle: "italic",
          }}>
            Ih, deu ruim.
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--fg-muted)", margin: 0, lineHeight: 1.5, fontWeight: 500, maxWidth: 280, marginLeft: "auto", marginRight: "auto" }}>
            Visa ••• 4727 não passou. Pode ser saldo, limite, ou bloqueio do banco.
          </p>
        </Card>
      </div>

      {/* What you can do */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>O que dá pra fazer</div>
        <Stack direction="column" gap={8}>
          {[
            { i: "logo-pix",    l: "Pagar com PIX",          s: "Instantâneo · sem taxa", tone: "success", primary: true },
            { i: "credit-card", l: "Tentar outro cartão",     s: "Master •• 1234",          tone: "accent" },
            { i: "smartphone",  l: "Apple Pay",                s: "Touch ID · iPhone 15",    tone: "neutral" },
            { i: "info",        l: "Falar com meu banco",     s: "Pode ser bloqueio antifraude", tone: "warning" },
          ].map(o => {
            const palette = {
              success: { bg: "var(--success-soft)", fg: "var(--success-soft-fg)" },
              accent:  { bg: "var(--accent-soft)",  fg: "var(--accent-soft-fg)" },
              neutral: { bg: "var(--surface-2)",    fg: "var(--fg-muted)" },
              warning: { bg: "var(--warning-soft)", fg: "var(--warning-soft-fg)" },
            }[o.tone];
            return (
              <Card key={o.l} interactive onClick={o.primary ? onContinue : undefined} style={{
                padding: 14, borderRadius: 14,
                borderColor: o.primary ? "var(--primary)" : "var(--border)",
                background: o.primary ? "var(--primary-soft)" : "var(--surface)",
              }}>
                <Stack direction="row" gap={12} align="center">
                  <div style={{
                    width: 44, height: 44, borderRadius: 13,
                    background: palette.bg, color: palette.fg,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    <Icon name={o.i} size={20} strokeWidth={1.8} />
                  </div>
                  <Stack direction="column" gap={2} style={{ flex: 1 }}>
                    <span style={{
                      fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{o.l}</span>
                    <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{o.s}</span>
                  </Stack>
                  {o.primary && <Badge variant="primary">Recomendado</Badge>}
                  <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
                </Stack>
              </Card>
            );
          })}
        </Stack>
      </div>

      {/* Order preview */}
      <div style={{ padding: "22px 22px 0" }}>
        <Card style={{
          padding: "12px 14px",
          background: "var(--surface-2)", borderColor: "transparent",
          borderRadius: 12,
        }}>
          <Stack direction="row" justify="space-between" align="center">
            <Stack direction="column" gap={2}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Pedido aguardando</span>
              <span style={{ fontSize: 12.5, color: "var(--fg)", fontWeight: 600 }}>
                Pizzaria do Mar · 2 itens
              </span>
            </Stack>
            <span style={{
              fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700,
              letterSpacing: "-0.02em", color: "var(--fg)",
              fontVariantNumeric: "tabular-nums",
            }}>R$ 101,85</span>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "16px 22px 26px" }}>
        <Button variant="ghost" block style={{ color: "var(--fg-muted)" }}>
          Cancelar pedido
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenAddAddress, ScreenAddCard, ScreenEmptyCart, ScreenMerchantClosed, ScreenPaymentFailed };
