import React from 'react';
import { useState as useStateCaptain } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Capitão (Entregador)
// CaptainHome, CaptainOrderDetail, CaptainActive, CaptainEarnings
// ============================================================


// ============================================================
// CAPTAIN HOME — available orders + status
// ============================================================

function ScreenCaptainHome({ onContinue, onBack }) {
  const [online, setOnline] = useStateCaptain(true);

  const orders = [
    {
      id: "lv1", type: "verified", merchant: "Pizzaria do Mar",
      pickup: "400m", dropoff: "Pousada do Mar · Qt 7",
      payout: "32,50", time: "25 min", icon: "pizza", tone: "warm",
    },
    {
      id: "lv2", type: "freeform", merchant: "Mercado Caiçara",
      pickup: "350m", dropoff: "Quiosque do Pico",
      payout: "18,00", time: "30 min", icon: "shopping-bag", tone: "ocean",
    },
    {
      id: "lv3", type: "verified", merchant: "Burger da Praia",
      pickup: "250m", dropoff: "Camping Sereia",
      payout: "22,80", time: "20 min", icon: "beef", tone: "amber",
    },
  ];

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      {/* Header with online toggle */}
      <div style={{ padding: "14px 22px 16px", background: "var(--surface)" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 14 }}>
          <Stack direction="column" gap={2}>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.16em", textTransform: "uppercase",
              color: "var(--fg-muted)", fontWeight: 600,
            }}>Bom dia, Capitão</span>
            <h1 style={{
              fontFamily: "var(--font-display)",
              fontSize: 22, fontWeight: 600,
              letterSpacing: "-0.025em", margin: 0,
              color: "var(--fg)",
            }}>Joaquim</h1>
          </Stack>
          <button onClick={() => setOnline(!online)} style={{
            padding: "8px 14px 8px 8px", borderRadius: 99,
            background: online ? "var(--success-soft)" : "var(--surface-2)",
            color: online ? "var(--success-soft-fg)" : "var(--fg-muted)",
            display: "flex", alignItems: "center", gap: 8,
            border: `1px solid ${online ? "transparent" : "var(--border)"}`,
            fontSize: 12, fontWeight: 700, letterSpacing: "-0.005em",
          }}>
            <span style={{
              width: 22, height: 22, borderRadius: 99,
              background: online ? "var(--success)" : "var(--surface-3)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "white",
            }}>
              {online && <span style={{ width: 6, height: 6, background: "white", borderRadius: 99 }} />}
            </span>
            {online ? "Online" : "Offline"}
          </button>
        </Stack>

        {/* Stats row */}
        <Stack direction="row" gap={8}>
          {[
            { l: "Ganhos hoje", v: "R$ 184", t: "+ R$ 32 vs ontem", tone: "primary" },
            { l: "Entregas",    v: "12",     t: "Meta diária: 15",   tone: "neutral" },
          ].map((s, i) => (
            <Card key={i} style={{
              flex: 1, padding: 14,
              background: s.tone === "primary" ? "var(--fg)" : "var(--surface-2)",
              color: s.tone === "primary" ? "var(--fg-on-primary)" : "var(--fg)",
              borderColor: "transparent",
              borderRadius: 14,
            }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                opacity: 0.7, fontWeight: 600, marginBottom: 6,
              }}>{s.l}</div>
              <div style={{
                fontFamily: "var(--font-display)",
                fontSize: 24, fontWeight: 600,
                letterSpacing: "-0.03em", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>{s.v}</div>
              <div style={{
                fontSize: 11, opacity: 0.7, marginTop: 4,
                fontWeight: 500,
              }}>{s.t}</div>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Available orders */}
      <div style={{ padding: "18px 22px 4px" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Pedidos disponíveis · 3</div>
          <Stack direction="row" gap={4} align="center" style={{ color: "var(--fg-muted)" }}>
            <Icon name="sliders" size={13} strokeWidth={2} />
            <span style={{ fontSize: 11.5, fontWeight: 600 }}>Filtrar</span>
          </Stack>
        </Stack>
      </div>

      <div style={{ padding: "0 22px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
        {orders.map((o, i) => (
          <Card key={o.id} interactive onClick={i === 0 ? onContinue : undefined} style={{
            padding: 16, borderRadius: 16,
          }}>
            <Stack direction="row" gap={12} align="flex-start">
              <PhotoSlot width={48} height={48} radius={12} tone={o.tone} icon={o.icon} />
              <Stack direction="column" gap={6} style={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" gap={6} align="center" style={{ marginBottom: 2 }}>
                  <Badge variant={o.type === "verified" ? "success" : "primary"}>
                    {o.type === "verified" ? "Verificado" : "Freeform"}
                  </Badge>
                  <span style={{ fontSize: 11, color: "var(--fg-subtle)", fontFamily: "var(--font-mono)", letterSpacing: "0.06em", fontWeight: 600 }}>
                    #{o.id.toUpperCase()}
                  </span>
                </Stack>
                <span style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 15, fontWeight: 600,
                  letterSpacing: "-0.02em", color: "var(--fg)",
                }}>{o.merchant}</span>
                <Stack direction="column" gap={4} style={{ marginTop: 2 }}>
                  <Stack direction="row" gap={6} align="center" style={{ color: "var(--fg-muted)" }}>
                    <Icon name="map-pin" size={11} strokeWidth={2} style={{ color: "var(--primary)" }} />
                    <span style={{ fontSize: 11.5, fontWeight: 500 }}>Retirar · {o.pickup}</span>
                  </Stack>
                  <Stack direction="row" gap={6} align="center" style={{ color: "var(--fg-muted)" }}>
                    <Icon name="navigation" size={11} strokeWidth={2} style={{ color: "var(--accent)" }} />
                    <span style={{ fontSize: 11.5, fontWeight: 500 }}>Entregar · {o.dropoff}</span>
                  </Stack>
                </Stack>
              </Stack>
              <Stack direction="column" gap={3} align="flex-end">
                <span style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 22, fontWeight: 600,
                  letterSpacing: "-0.025em", color: "var(--fg)",
                  fontVariantNumeric: "tabular-nums",
                  lineHeight: 1,
                }}>R$ {o.payout}</span>
                <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 600 }}>
                  ~{o.time}
                </span>
              </Stack>
            </Stack>
          </Card>
        ))}
      </div>

      {/* Bottom nav */}
      <div style={{
        position: "sticky", bottom: 0,
        background: "var(--surface)",
        borderTop: "1px solid var(--border)",
        padding: "12px 22px 26px",
      }}>
        <Stack direction="row" justify="space-around" align="center">
          {[
            { i: "shopping-bag", l: "Pedidos", active: true },
            { i: "map", l: "Mapa" },
            { i: "wallet", l: "Ganhos" },
            { i: "user", l: "Perfil" },
          ].map(t => (
            <Stack key={t.l} direction="column" gap={4} align="center" style={{
              padding: "4px 12px",
              color: t.active ? "var(--primary)" : "var(--fg-subtle)",
            }}>
              <Icon name={t.i} size={20} strokeWidth={t.active ? 2.2 : 1.8} />
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "-0.005em" }}>{t.l}</span>
            </Stack>
          ))}
        </Stack>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CAPTAIN — order detail (accept/reject)
// ============================================================

function ScreenCaptainOrder({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Aceitar pedido?" subtitle="Você tem 30s pra decidir" />

      {/* Timer bar */}
      <div style={{ padding: "0 22px 12px" }}>
        <div style={{
          height: 4, borderRadius: 99,
          background: "var(--surface-2)",
          overflow: "hidden",
        }}>
          <div style={{
            width: "65%", height: "100%",
            background: "linear-gradient(90deg, var(--success), var(--primary))",
            borderRadius: 99,
          }} />
        </div>
      </div>

      {/* Payout hero */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "22px 22px 18px",
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent",
          borderRadius: 20,
        }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            color: "var(--primary-soft-fg)", fontWeight: 600, marginBottom: 10,
          }}>
            Você ganha
          </div>
          <Stack direction="row" gap={8} align="baseline">
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 46, fontWeight: 600,
              letterSpacing: "-0.04em", color: "var(--fg)",
              lineHeight: 1, fontVariantNumeric: "tabular-nums",
            }}>R$ 32,50</span>
            <Badge variant="brand" leftIcon="trophy">+ gorjeta</Badge>
          </Stack>
          <Stack direction="row" gap={14} style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid oklch(60% 0.165 38 / 0.15)" }}>
            <Stack direction="column" gap={2}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--fg-muted)", fontWeight: 600,
              }}>Distância</span>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--fg)" }}>1,2 km</span>
            </Stack>
            <Stack direction="column" gap={2}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--fg-muted)", fontWeight: 600,
              }}>Tempo</span>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--fg)" }}>~25 min</span>
            </Stack>
            <Stack direction="column" gap={2}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--fg-muted)", fontWeight: 600,
              }}>R$/km</span>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--success-soft-fg)" }}>R$ 27</span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Route */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Rota</div>

        <Card style={{ padding: 16, borderRadius: 16 }}>
          {[
            { i: 0, type: "pickup", title: "Pizzaria do Mar", sub: "Rua Getúlio Vargas, 89", icon: "pizza", color: "var(--primary)" },
            { i: 1, type: "drop", title: "Pousada do Mar · Qt 7", sub: "Rua da Praia, 145 · Mariana R.", icon: "building", color: "var(--accent)" },
          ].map((p, i, arr) => (
            <div key={i} style={{ position: "relative" }}>
              <Stack direction="row" gap={14} align="flex-start" style={{ padding: "4px 0" }}>
                <div style={{ position: "relative", flexShrink: 0 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 10,
                    background: p.color, color: "white",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Icon name={p.icon} size={16} strokeWidth={1.8} />
                  </div>
                  {i < arr.length - 1 && (
                    <div style={{
                      position: "absolute", top: 38, left: "50%", transform: "translateX(-50%)",
                      width: 2, height: 30, background: "var(--border)",
                      borderRadius: 99,
                    }} />
                  )}
                </div>
                <Stack direction="column" gap={2} style={{ flex: 1, paddingBottom: 16 }}>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9,
                    letterSpacing: "0.14em", textTransform: "uppercase",
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>{p.type === "pickup" ? "Retirar" : "Entregar"}</span>
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 14.5, fontWeight: 600,
                    letterSpacing: "-0.02em", color: "var(--fg)",
                  }}>{p.title}</span>
                  <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 500 }}>{p.sub}</span>
                </Stack>
              </Stack>
            </div>
          ))}
        </Card>
      </div>

      {/* Buttons */}
      <div style={{ padding: "22px 22px 26px", display: "flex", gap: 10 }}>
        <Button variant="outline" size="lg" onClick={onBack} style={{ flex: 1 }}>
          Recusar
        </Button>
        <Button variant="primary" size="lg" leftIcon="check" onClick={onContinue} style={{ flex: 1.6 }}>
          Aceitar
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CAPTAIN — active delivery
// ============================================================

function ScreenCaptainActive({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="light" scrollable>
      {/* Map */}
      <div style={{
        position: "relative",
        height: 320, marginTop: -50,
        background: "linear-gradient(135deg, oklch(94% 0.025 195), oklch(88% 0.04 175))",
        overflow: "hidden",
      }}>
        <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.15 }} viewBox="0 0 400 320" preserveAspectRatio="none">
          {[...Array(11)].map((_, i) => (
            <line key={`h${i}`} x1="0" y1={i * 32} x2="400" y2={i * 32} stroke="oklch(36% 0.08 195)" strokeWidth="0.5"/>
          ))}
          {[...Array(13)].map((_, i) => (
            <line key={`v${i}`} x1={i * 32} y1="0" x2={i * 32} y2="320" stroke="oklch(36% 0.08 195)" strokeWidth="0.5"/>
          ))}
          <path d="M 60,260 Q 140,200 200,160 T 340,80" stroke="var(--primary)" strokeWidth="5" fill="none" strokeLinecap="round"/>
        </svg>

        <Stack direction="row" justify="space-between" align="center" style={{
          position: "absolute", top: 70, left: 0, right: 0,
          padding: "0 18px", zIndex: 5,
        }}>
          <IconButton icon="arrow-left" variant="glass" onClick={onBack} />
          <Stack direction="row" gap={8}>
            <IconButton icon="phone" variant="glass" />
            <IconButton icon="message-circle" variant="glass" />
          </Stack>
        </Stack>

        <div style={{
          position: "absolute", top: 200, left: 170,
          width: 50, height: 50, borderRadius: 99,
          background: "var(--primary)",
          border: "4px solid white",
          boxShadow: "0 0 0 8px oklch(60% 0.165 38 / 0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "white",
        }}>
          <Icon name="navigation" size={22} strokeWidth={2} />
        </div>
      </div>

      {/* Sheet */}
      <div style={{ background: "var(--surface)", borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -20, position: "relative", zIndex: 10 }}>
        <div style={{ display: "flex", justifyContent: "center", paddingTop: 12 }}>
          <div style={{ width: 40, height: 5, borderRadius: 99, background: "var(--border-strong)" }} />
        </div>

        <div style={{ padding: "16px 22px 8px" }}>
          <Stack direction="row" gap={6} align="center" style={{ marginBottom: 10 }}>
            <Badge variant="primary" leftIcon="navigation">Entregando</Badge>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.12em", color: "var(--fg-subtle)", fontWeight: 600,
            }}>#LV-A3X9K2</span>
          </Stack>

          <h2 style={{
            fontFamily: "var(--font-display)",
            fontSize: 24, fontWeight: 600,
            letterSpacing: "-0.025em", margin: "0 0 4px",
            color: "var(--fg)",
          }}>
            Pousada do Mar · Qt 7
          </h2>
          <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: "0 0 18px", fontWeight: 500 }}>
            Rua da Praia, 145 · Mariana Rodriguez
          </p>

          {/* Big ETA */}
          <Stack direction="row" gap={10} style={{ marginBottom: 16 }}>
            <Card style={{ flex: 1, padding: "14px 16px", borderRadius: 14 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 4,
              }}>Faltam</div>
              <div style={{
                fontFamily: "var(--font-display)",
                fontSize: 22, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)",
                fontVariantNumeric: "tabular-nums", lineHeight: 1,
              }}>8 min</div>
            </Card>
            <Card style={{ flex: 1, padding: "14px 16px", borderRadius: 14 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 4,
              }}>Distância</div>
              <div style={{
                fontFamily: "var(--font-display)",
                fontSize: 22, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)",
                fontVariantNumeric: "tabular-nums", lineHeight: 1,
              }}>600 m</div>
            </Card>
          </Stack>

          {/* Confirm code action */}
          <Card style={{
            padding: "16px 18px", marginBottom: 14, borderRadius: 16,
            background: "var(--surface-2)",
            borderColor: "transparent",
          }}>
            <Stack direction="row" justify="space-between" align="center">
              <Stack direction="column" gap={2}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9.5,
                  letterSpacing: "0.16em", textTransform: "uppercase",
                  color: "var(--fg-subtle)", fontWeight: 600,
                }}>Código pra confirmar</span>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 13,
                  color: "var(--fg-muted)", fontWeight: 600,
                  letterSpacing: "0.04em",
                }}>4 dígitos · pede pra cliente</span>
              </Stack>
              <Icon name="key" size={28} strokeWidth={1.6} style={{ color: "var(--primary)" }} />
            </Stack>
          </Card>

          <Button variant="primary" size="lg" block leftIcon="check" onClick={onContinue}>
            Cheguei · confirmar entrega
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CAPTAIN — earnings
// ============================================================

function ScreenCaptainEarnings({ onContinue, onBack }) {
  const bars = [42, 68, 35, 89, 124, 78, 184];
  const max = Math.max(...bars);
  const days = ["S", "T", "Q", "Q", "S", "S", "D"];

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Ganhos" subtitle="Esta semana" right={<IconButton icon="copy" />} />

      {/* Big number */}
      <div style={{ padding: "12px 22px 16px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 10,
        }}>Total · 13–19 mai</div>
        <Stack direction="row" gap={10} align="baseline">
          <span style={{
            fontFamily: "var(--font-display)",
            fontSize: 56, fontWeight: 600,
            letterSpacing: "-0.04em", color: "var(--fg)",
            lineHeight: 1, fontVariantNumeric: "tabular-nums",
          }}>R$ 620</span>
          <Badge variant="success" leftIcon="arrow-up">+ 18%</Badge>
        </Stack>
        <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: "8px 0 0", fontWeight: 500 }}>
          51 entregas · média de R$ 12,15 cada
        </p>
      </div>

      {/* Chart */}
      <div style={{ padding: "0 22px 16px" }}>
        <Card style={{ padding: 20, borderRadius: 18 }}>
          <Stack direction="row" gap={4} align="flex-end" style={{ height: 140, marginBottom: 10 }}>
            {bars.map((b, i) => {
              const h = (b / max) * 100;
              const isToday = i === 6;
              return (
                <Stack key={i} direction="column" gap={6} style={{ flex: 1 }} align="center">
                  <div style={{
                    width: "100%",
                    height: `${h}%`,
                    minHeight: 12,
                    borderRadius: 8,
                    background: isToday ? "var(--primary)" : "var(--primary-soft)",
                  }} />
                </Stack>
              );
            })}
          </Stack>
          <Stack direction="row" gap={4} style={{ marginTop: 8 }}>
            {days.map((d, i) => (
              <div key={i} style={{
                flex: 1, textAlign: "center",
                fontFamily: "var(--font-mono)", fontSize: 10,
                color: i === 6 ? "var(--fg)" : "var(--fg-subtle)",
                fontWeight: i === 6 ? 700 : 500,
              }}>{d}</div>
            ))}
          </Stack>
        </Card>
      </div>

      {/* Breakdown */}
      <div style={{ padding: "12px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Detalhamento</div>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { l: "Corridas", v: "R$ 489", s: "78,8%", i: "navigation" },
            { l: "Gorjetas", v: "R$ 87",  s: "14,0%", i: "trophy" },
            { l: "Bônus por meta", v: "R$ 44", s: "7,2%", i: "sparkles" },
          ].map((r, i, arr) => (
            <Stack key={i} direction="row" justify="space-between" align="center" style={{
              padding: "14px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <Stack direction="row" gap={12} align="center">
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: "var(--surface-2)", color: "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon name={r.i} size={17} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1}>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-subtle)", fontWeight: 500, fontFamily: "var(--font-mono)" }}>{r.s}</span>
                </Stack>
              </Stack>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 16, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)",
                fontVariantNumeric: "tabular-nums",
              }}>{r.v}</span>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Cashout */}
      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="logo-pix" onClick={onContinue}>
          Sacar R$ 184 via PIX
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenCaptainHome, ScreenCaptainOrder, ScreenCaptainActive, ScreenCaptainEarnings };
