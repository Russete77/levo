import React from 'react';
import { useState as useStateCapPlus2 } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Capitão extras 2
// ScreenCaptainMap, ScreenCaptainBreak, ScreenCaptainHistory,
// ScreenCaptainBank, ScreenCaptainSOS
// ============================================================


// CAPTAIN MAP — heatmap zones + available orders pinned
function ScreenCaptainMap({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="light" scrollable>
      {/* Map fullscreen */}
      <div style={{
        position: "relative", height: 480, marginTop: -50,
        background: "linear-gradient(135deg, oklch(94% 0.025 195), oklch(88% 0.04 175))",
        overflow: "hidden",
      }}>
        <svg width="100%" height="100%" viewBox="0 0 400 480" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, opacity: 0.18 }}>
          {[...Array(15)].map((_, i) => (
            <line key={`h${i}`} x1="0" y1={i * 32} x2="400" y2={i * 32} stroke="oklch(36% 0.08 195)" strokeWidth="0.5"/>
          ))}
          {[...Array(13)].map((_, i) => (
            <line key={`v${i}`} x1={i * 32} y1="0" x2={i * 32} y2="480" stroke="oklch(36% 0.08 195)" strokeWidth="0.5"/>
          ))}
          <path d="M 0,340 Q 80,310 160,330 T 320,300 T 400,280 L 400,480 L 0,480 Z" fill="oklch(82% 0.05 195)" opacity="0.6"/>
        </svg>

        {/* Heatmap zones */}
        <div style={{
          position: "absolute", top: 80, left: 60,
          width: 180, height: 180, borderRadius: 99,
          background: "radial-gradient(circle, oklch(60% 0.165 38 / 0.4) 0%, oklch(60% 0.165 38 / 0.2) 50%, transparent 80%)",
        }} />
        <div style={{
          position: "absolute", top: 200, right: 30,
          width: 140, height: 140, borderRadius: 99,
          background: "radial-gradient(circle, oklch(66% 0.15 75 / 0.4) 0%, oklch(66% 0.15 75 / 0.2) 50%, transparent 80%)",
        }} />

        {/* Order pins */}
        {[
          { x: 130, y: 130, p: "R$ 32" },
          { x: 280, y: 100, p: "R$ 22" },
          { x: 90,  y: 240, p: "R$ 18" },
          { x: 270, y: 250, p: "R$ 45", hot: true },
        ].map((pin, i) => (
          <div key={i} style={{
            position: "absolute", top: pin.y, left: pin.x,
            transform: "translate(-50%, -100%)",
            padding: "5px 11px 5px 8px",
            borderRadius: 99,
            background: pin.hot ? "var(--primary)" : "var(--surface)",
            color: pin.hot ? "var(--fg-on-primary)" : "var(--fg)",
            fontSize: 12, fontWeight: 800,
            display: "flex", alignItems: "center", gap: 5,
            boxShadow: "0 4px 12px oklch(20% 0.02 60 / 0.25)",
            fontFamily: "var(--font-display)",
            letterSpacing: "-0.02em",
            border: pin.hot ? "none" : "1px solid var(--border)",
            fontVariantNumeric: "tabular-nums",
          }}>
            <Icon name="bike" size={13} strokeWidth={2.2} style={{ color: pin.hot ? "white" : "var(--primary)" }} />
            {pin.p}
          </div>
        ))}

        {/* Top */}
        <Stack direction="row" justify="space-between" align="center" style={{
          position: "absolute", top: 70, left: 0, right: 0, padding: "0 18px", zIndex: 5,
        }}>
          <IconButton icon="arrow-left" variant="glass" onClick={onBack} />
          <Stack direction="row" gap={8}>
            <IconButton icon="sliders" variant="glass" />
            <IconButton icon="navigation" variant="glass" />
          </Stack>
        </Stack>

        {/* Legend */}
        <div style={{
          position: "absolute", top: 70, right: 0, padding: "70px 18px 0", zIndex: 4,
        }}>
        </div>
      </div>

      {/* Bottom sheet */}
      <div style={{ background: "var(--surface)", borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -20, position: "relative", zIndex: 10 }}>
        <div style={{ display: "flex", justifyContent: "center", paddingTop: 12 }}>
          <div style={{ width: 40, height: 5, borderRadius: 99, background: "var(--border-strong)" }} />
        </div>

        <div style={{ padding: "16px 22px 8px" }}>
          <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 14 }}>
            <Stack direction="column" gap={2}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--primary)", fontWeight: 600,
              }}>Zonas quentes agora</div>
              <h2 style={{
                fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
                letterSpacing: "-0.025em", margin: 0, color: "var(--fg)", lineHeight: 1.1,
              }}>4 pedidos perto</h2>
            </Stack>
            <Badge variant="success" leftIcon="circle-dot">Online</Badge>
          </Stack>

          {/* Top zones */}
          <Stack direction="column" gap={10} style={{ marginBottom: 16 }}>
            {[
              { l: "Praia Grande",   o: 2, m: "R$ 24 médio", icon: "navigation", color: "var(--primary)" },
              { l: "Vila do Abraão", o: 1, m: "R$ 18 médio", icon: "navigation", color: "var(--accent)" },
              { l: "Praia do Aventureiro", o: 1, m: "R$ 45 médio", icon: "navigation", color: "oklch(66% 0.15 75)", hot: true },
            ].map((z, i) => (
              <Card key={i} interactive style={{ padding: 12, borderRadius: 14 }}>
                <Stack direction="row" gap={12} align="center">
                  <div style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: `oklch(from ${z.color} l c h / 0.18)`, color: z.color,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Icon name={z.icon} size={16} strokeWidth={2} />
                  </div>
                  <Stack direction="column" gap={1} style={{ flex: 1 }}>
                    <Stack direction="row" gap={6} align="center">
                      <span style={{
                        fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                        letterSpacing: "-0.015em", color: "var(--fg)",
                      }}>{z.l}</span>
                      {z.hot && <Badge variant="primary" leftIcon="flame">Hot</Badge>}
                    </Stack>
                    <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>
                      {z.o} pedido{z.o > 1 ? "s" : ""} · {z.m}
                    </span>
                  </Stack>
                  <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
                </Stack>
              </Card>
            ))}
          </Stack>
        </div>

        <div style={{ padding: "0 22px 22px" }}>
          <Button variant="primary" size="lg" block leftIcon="shopping-bag" onClick={onContinue}>
            Ver fila de pedidos
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

// CAPTAIN BREAK — pause
function ScreenCaptainBreak({ onContinue, onBack }) {
  const [duration, setDuration] = useStateCapPlus2("30");

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Pausar" subtitle="Descansa um pouco" />

      {/* Hero */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "26px 20px",
          background: "linear-gradient(135deg, oklch(94% 0.04 80), oklch(90% 0.07 70))",
          borderColor: "transparent", borderRadius: 22,
          textAlign: "center",
        }}>
          <div style={{
            width: 80, height: 80, borderRadius: 24,
            background: "var(--surface)",
            color: "var(--warning-soft-fg)",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            marginBottom: 16,
            boxShadow: "var(--shadow-sm)",
          }}>
            <Icon name="coffee" size={36} strokeWidth={1.6} />
          </div>
          <h2 style={{
            fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 600,
            letterSpacing: "-0.025em", lineHeight: 1.1,
            margin: "0 0 8px", color: "var(--fg)",
            fontStyle: "italic",
          }}>
            Toma seu café.
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--fg-muted)", margin: 0, lineHeight: 1.45, fontWeight: 500 }}>
            Te marco como offline. Pedidos novos não vão chegar até você voltar.
          </p>
        </Card>
      </div>

      {/* Duration picker */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 10,
        }}>Por quanto tempo?</div>

        <Stack direction="row" gap={8} style={{ marginBottom: 16 }}>
          {[
            { id: "15", l: "15 min" },
            { id: "30", l: "30 min" },
            { id: "60", l: "1 h" },
            { id: "x",  l: "Custom" },
          ].map(o => {
            const isS = duration === o.id;
            return (
              <button key={o.id} onClick={() => setDuration(o.id)} style={{
                flex: 1, padding: "12px 4px",
                borderRadius: 12,
                border: `1px solid ${isS ? "var(--primary)" : "var(--border)"}`,
                background: isS ? "var(--primary-soft)" : "var(--surface)",
                color: isS ? "var(--primary)" : "var(--fg)",
                fontSize: 13, fontWeight: 700,
                letterSpacing: "-0.005em",
              }}>{o.l}</button>
            );
          })}
        </Stack>

        {/* Big countdown preview */}
        <Card style={{
          padding: "22px 20px",
          background: "var(--fg)",
          color: "var(--fg-on-primary)",
          borderColor: "transparent", borderRadius: 18,
          textAlign: "center",
        }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            opacity: 0.55, fontWeight: 600, marginBottom: 8,
          }}>Volta às</div>
          <div style={{
            fontFamily: "var(--font-display)", fontSize: 54, fontWeight: 600,
            letterSpacing: "-0.04em", lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
            marginBottom: 6,
          }}>10:25</div>
          <div style={{ fontSize: 12.5, opacity: 0.75, fontWeight: 500 }}>
            Você fez 4 entregas hoje · R$ 78 ganhos
          </div>
        </Card>
      </div>

      {/* Reason */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 10,
        }}>Por que tá pausando? · opcional</div>
        <Stack direction="row" gap={6} style={{ flexWrap: "wrap" }}>
          {[
            { l: "Almoço",  on: true,  i: "coffee" },
            { l: "Banheiro", on: false, i: "wind" },
            { l: "Descanso", on: false, i: "clock" },
            { l: "Outro",   on: false, i: "more" },
          ].map(r => (
            <button key={r.l} style={{
              padding: "8px 12px", borderRadius: 99,
              background: r.on ? "var(--primary-soft)" : "var(--surface)",
              border: `1px solid ${r.on ? "var(--primary)" : "var(--border)"}`,
              color: r.on ? "var(--primary)" : "var(--fg-muted)",
              fontSize: 12.5, fontWeight: 700,
              display: "inline-flex", alignItems: "center", gap: 5,
            }}>
              <Icon name={r.i} size={12} strokeWidth={2} />
              {r.l}
            </button>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "26px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="coffee" onClick={onContinue}>
          Pausar 30 minutos
        </Button>
      </div>
    </PhoneFrame>
  );
}

// CAPTAIN HISTORY — past deliveries
function ScreenCaptainHistory({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Histórico" subtitle="Maio · 51 entregas" right={<IconButton icon="copy" />} />

      {/* Tabs */}
      <div style={{ padding: "0 22px", background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
        <Stack direction="row" gap={18}>
          {[
            { l: "Hoje", c: 12, active: true },
            { l: "Semana", c: 51 },
            { l: "Mês", c: 218 },
            { l: "Tudo", c: 312 },
          ].map(t => (
            <button key={t.l} style={{
              padding: "12px 0",
              borderBottom: `2px solid ${t.active ? "var(--fg)" : "transparent"}`,
              color: t.active ? "var(--fg)" : "var(--fg-muted)",
              fontSize: 13.5, fontWeight: 600,
              display: "flex", alignItems: "center", gap: 6,
            }}>
              {t.l}
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                color: t.active ? "var(--primary)" : "var(--fg-subtle)",
                fontWeight: 700,
              }}>{t.c}</span>
            </button>
          ))}
        </Stack>
      </div>

      {/* Summary */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: 16, borderRadius: 16,
          background: "var(--primary-soft)",
          borderColor: "transparent",
        }}>
          <Stack direction="row" justify="space-between">
            <Stack direction="column" gap={2}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--primary-soft-fg)", fontWeight: 600,
              }}>Hoje · ganhos</div>
              <div style={{
                fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 600,
                letterSpacing: "-0.03em", lineHeight: 1,
                color: "var(--fg)", fontVariantNumeric: "tabular-nums",
              }}>R$ 184</div>
            </Stack>
            <Stack direction="column" gap={2} align="flex-end">
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--primary-soft-fg)", fontWeight: 600,
              }}>Km rodados</div>
              <div style={{
                fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 600,
                letterSpacing: "-0.03em", lineHeight: 1,
                color: "var(--fg)", fontVariantNumeric: "tabular-nums",
              }}>14,2</div>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Group: today */}
      <div style={{ padding: "20px 22px 4px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Hoje · 16 mai</div>
      </div>

      <div style={{ padding: "0 22px 26px", display: "flex", flexDirection: "column", gap: 8 }}>
        {[
          { id: "A3X9K2", time: "10:14", merchant: "Pizzaria do Mar", customer: "Mariana R.", payout: "32,50", rate: 5, icon: "pizza", tone: "warm" },
          { id: "A3W7L1", time: "09:48", merchant: "Burger da Praia", customer: "Pedro M.", payout: "22,80", rate: 5, icon: "beef", tone: "amber" },
          { id: "A3V2M8", time: "09:12", merchant: "Mercado Caiçara · FF", customer: "Camila S.", payout: "18,00", rate: 4, icon: "shopping-bag", tone: "ocean" },
          { id: "A3T9N4", time: "08:30", merchant: "Pizzaria do Mar", customer: "Lucas O.", payout: "28,20", rate: 5, icon: "pizza", tone: "warm" },
        ].map((d, i) => (
          <Card key={d.id} interactive style={{ padding: 12, borderRadius: 14 }}>
            <Stack direction="row" gap={12} align="center">
              <PhotoSlot width={40} height={40} radius={11} tone={d.tone} icon={d.icon} />
              <Stack direction="column" gap={2} style={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" gap={6} align="center">
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 10,
                    color: "var(--fg)", fontWeight: 700,
                  }}>{d.time}</span>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 10,
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>· #{d.id}</span>
                </Stack>
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                }}>{d.merchant} → {d.customer}</span>
                <Stack direction="row" gap={2}>
                  {[1,2,3,4,5].map(n => (
                    <Icon key={n} name="star-filled" size={9} style={{ color: n <= d.rate ? "oklch(72% 0.16 70)" : "oklch(90% 0.012 65)" }} />
                  ))}
                </Stack>
              </Stack>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--success-soft-fg)",
                fontVariantNumeric: "tabular-nums",
              }}>R$ {d.payout}</span>
            </Stack>
          </Card>
        ))}
      </div>
    </PhoneFrame>
  );
}

// CAPTAIN BANK — conta + chave PIX
function ScreenCaptainBank({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Recebimento" subtitle="Onde cai o PIX" />

      {/* Active PIX */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "20px 20px",
          background: "linear-gradient(135deg, var(--success-soft), oklch(94% 0.03 175))",
          borderColor: "transparent", borderRadius: 20,
        }}>
          <Stack direction="row" justify="space-between" align="flex-start" style={{ marginBottom: 14 }}>
            <Stack direction="row" gap={12} align="center">
              <div style={{
                width: 48, height: 48, borderRadius: 14,
                background: "var(--surface)", color: "var(--success-soft-fg)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon name="logo-pix" size={24} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={2}>
                <div style={{
                  fontFamily: "var(--font-mono)", fontSize: 10,
                  letterSpacing: "0.18em", textTransform: "uppercase",
                  color: "var(--success-soft-fg)", fontWeight: 600,
                }}>Chave ativa · CPF</div>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 700,
                  color: "var(--fg)", letterSpacing: "0.04em",
                }}>123.***.***-00</span>
              </Stack>
            </Stack>
            <Badge variant="success" leftIcon="check">Validada</Badge>
          </Stack>
          <div style={{ fontSize: 12, color: "var(--fg-muted)", lineHeight: 1.45, fontWeight: 500 }}>
            Pagamentos caem em <strong style={{ color: "var(--fg)", fontWeight: 700 }}>Nubank · Conta corrente</strong>, instantaneamente.
          </div>
        </Card>
      </div>

      {/* Other keys */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Outras chaves cadastradas</div>
          <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700 }}>+ Nova</span>
        </Stack>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { t: "Email", v: "joaquim.r@gmail.com", i: "mail" },
            { t: "Telefone", v: "+55 21 9 ****-7842", i: "phone" },
          ].map((k, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "13px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: "var(--surface-2)", color: "var(--fg-muted)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon name={k.i} size={17} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 11,
                  color: "var(--fg-muted)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase",
                }}>{k.t}</span>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--fg)",
                  fontWeight: 600, letterSpacing: "0.02em",
                }}>{k.v}</span>
              </Stack>
              <Icon name="more" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
            </Stack>
          ))}
        </Card>
      </div>

      {/* Withdrawal preferences */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Saque automático</div>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { l: "Frequência", v: "Diário", desc: "Saca todo dia às 23h" },
            { l: "Valor mínimo", v: "R$ 50,00", desc: "Acima disso é sacado" },
            { l: "Reserva mínima", v: "R$ 0,00", desc: "Sempre saca tudo" },
          ].map((r, i, arr) => (
            <Stack key={r.l} direction="row" justify="space-between" align="center" style={{
              padding: "13px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <Stack direction="column" gap={1}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
                <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{r.desc}</span>
              </Stack>
              <Stack direction="row" gap={4} align="center" style={{ color: "var(--primary)" }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{r.v}</span>
                <Icon name="chevron-right" size={14} strokeWidth={2} />
              </Stack>
            </Stack>
          ))}
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="check" onClick={onContinue}>
          Tudo certo
        </Button>
      </div>
    </PhoneFrame>
  );
}

// CAPTAIN SOS — emergência
function ScreenCaptainSOS({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Emergência" subtitle="A gente cuida" />

      {/* Hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "26px 22px",
          background: "linear-gradient(135deg, oklch(94% 0.05 30), oklch(88% 0.08 25))",
          borderColor: "transparent", borderRadius: 22,
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: 20,
            background: "var(--surface)", color: "var(--danger)",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            marginBottom: 16,
            boxShadow: "var(--shadow-sm)",
          }}>
            <Icon name="shield" size={30} strokeWidth={1.8} />
          </div>
          <h2 style={{
            fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 600,
            letterSpacing: "-0.025em", lineHeight: 1.1,
            margin: "0 0 6px", color: "var(--fg)",
          }}>Em segurança</h2>
          <p style={{ fontSize: 13.5, color: "var(--fg-muted)", margin: 0, lineHeight: 1.5, fontWeight: 500 }}>
            Sua localização tá sendo compartilhada com nosso time de suporte 24/7. Você é prioridade.
          </p>
        </Card>
      </div>

      {/* Quick actions */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Ações rápidas</div>

        <Stack direction="column" gap={10}>
          {[
            { i: "phone", l: "Ligar pro suporte LEVÔ", s: "0800 · 24/7 grátis", tone: "primary" },
            { i: "shield", l: "Acionar 190 · Polícia", s: "Você é repassado direto", tone: "danger" },
            { i: "info", l: "Acionar 192 · SAMU", s: "Emergência médica", tone: "warning" },
            { i: "users", l: "Avisar meus contatos", s: "Marina (mãe) e Carlos (irmão)", tone: "accent" },
          ].map(a => {
            const palette = {
              primary: { bg: "var(--primary-soft)", fg: "var(--primary)" },
              danger:  { bg: "var(--danger-soft)", fg: "var(--danger)" },
              warning: { bg: "var(--warning-soft)", fg: "var(--warning-soft-fg)" },
              accent:  { bg: "var(--accent-soft)", fg: "var(--accent-soft-fg)" },
            }[a.tone];
            return (
              <Card key={a.l} interactive style={{ padding: 14, borderRadius: 14 }}>
                <Stack direction="row" gap={14} align="center">
                  <div style={{
                    width: 48, height: 48, borderRadius: 14,
                    background: palette.bg, color: palette.fg,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    <Icon name={a.i} size={22} strokeWidth={1.8} />
                  </div>
                  <Stack direction="column" gap={2} style={{ flex: 1 }}>
                    <span style={{
                      fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{a.l}</span>
                    <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{a.s}</span>
                  </Stack>
                  <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
                </Stack>
              </Card>
            );
          })}
        </Stack>
      </div>

      {/* Live status */}
      <div style={{ padding: "22px 22px 0" }}>
        <Card style={{
          padding: 14, borderRadius: 14,
          background: "var(--surface-2)", borderColor: "transparent",
        }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 36, height: 36, borderRadius: 99,
              background: "var(--success)", color: "white",
              display: "flex", alignItems: "center", justifyContent: "center",
              animation: "lvo-pulse 2s infinite",
              flexShrink: 0,
            }}>
              <Icon name="map-pin" size={17} strokeWidth={2.2} />
            </div>
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--success-soft-fg)", fontWeight: 600,
              }}>Compartilhando localização</span>
              <span style={{ fontSize: 12, color: "var(--fg)", fontWeight: 600 }}>
                Rua Getúlio Vargas · 09:53
              </span>
            </Stack>
            <Icon name="check" size={20} strokeWidth={2.4} style={{ color: "var(--success)" }} />
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="phone" onClick={onContinue} style={{
          background: "var(--danger)", boxShadow: "0 8px 24px oklch(54% 0.19 28 / 0.3)",
        }}>
          Ligar pro suporte LEVÔ agora
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenCaptainMap, ScreenCaptainBreak, ScreenCaptainHistory, ScreenCaptainBank, ScreenCaptainSOS };
