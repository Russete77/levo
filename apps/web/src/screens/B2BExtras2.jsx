import React from 'react';
import { useState as useStateB2BPlus2 } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Pousada B2B extras 2
// ScreenB2BRooms, ScreenB2BGuest, ScreenB2BPromos,
// ScreenB2BSupport, ScreenB2BSplash
// ============================================================


// B2B SPLASH — welcome / overview
function ScreenB2BSplash({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Bem-vinda" right={<IconButton icon="bell" dot />} />

      {/* Hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "22px 22px",
          background: "linear-gradient(135deg, oklch(54% 0.135 155) 0%, oklch(42% 0.12 165) 100%)",
          color: "oklch(98% 0.005 75)",
          borderColor: "transparent", borderRadius: 22,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -40, right: -40,
            width: 200, height: 200, borderRadius: 99,
            background: "oklch(100% 0 0 / 0.08)",
          }} />
          <div style={{ position: "relative" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.2em", textTransform: "uppercase",
              opacity: 0.7, fontWeight: 600, marginBottom: 8,
            }}>Pousada do Mar · Vila do Abraão</div>
            <h2 style={{
              fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 600,
              letterSpacing: "-0.03em", lineHeight: 1.05,
              margin: "0 0 12px",
              fontStyle: "italic",
            }}>Oi, Marina.</h2>
            <p style={{ fontSize: 13.5, opacity: 0.9, margin: 0, lineHeight: 1.5, fontWeight: 500 }}>
              Sua pousada gerou <strong style={{ fontWeight: 800 }}>R$ 312 de comissão</strong> esse mês. Próximo PIX dia 28.
            </p>
          </div>
        </Card>
      </div>

      {/* Quick actions */}
      <div style={{ padding: "16px 22px 0" }}>
        <Stack direction="row" gap={8}>
          {[
            { i: "qr-code", l: "QR Code", c: "var(--primary)" },
            { i: "building", l: "Quartos", c: "var(--accent)" },
            { i: "users", l: "Hóspedes", c: "var(--success)" },
            { i: "copy", l: "Relatório", c: "var(--fg)" },
          ].map(a => (
            <Card key={a.l} interactive style={{
              flex: 1, padding: 14, borderRadius: 14, textAlign: "center",
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: 11,
                background: `oklch(from ${a.c} l c h / 0.12)`, color: a.c,
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                marginBottom: 6,
              }}>
                <Icon name={a.i} size={18} strokeWidth={1.8} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--fg)" }}>{a.l}</div>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Active orders right now */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--primary)", fontWeight: 600,
            display: "flex", alignItems: "center", gap: 6,
          }}>
            <span style={{ width: 7, height: 7, borderRadius: 99, background: "var(--primary)", animation: "lvo-pulse 1.5s infinite" }} />
            Pedidos agora · 3
          </div>
          <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700 }}>Ver tudo</span>
        </Stack>

        <Stack direction="column" gap={8}>
          {[
            { qt: "Qt 7", name: "Mariana R.", item: "Pizzaria do Mar · R$ 86", status: "Em rota", tone: "primary" },
            { qt: "Qt 3", name: "Pedro M.",   item: "Mercado Caiçara · R$ 42", status: "Preparando", tone: "warning" },
            { qt: "Qt 10", name: "Fam. Lima", item: "Burger da Praia · R$ 124", status: "Pago", tone: "success" },
          ].map((o, i) => (
            <Card key={i} interactive style={{ padding: 12, borderRadius: 13 }}>
              <Stack direction="row" gap={12} align="center">
                <Badge variant="solid">{o.qt}</Badge>
                <Stack direction="column" gap={1} style={{ flex: 1, minWidth: 0 }}>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{o.name}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{o.item}</span>
                </Stack>
                <Badge variant={o.tone}>{o.status}</Badge>
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Tips */}
      <div style={{ padding: "22px 22px 26px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Pra você</div>

        <Card interactive style={{
          padding: 16, borderRadius: 16,
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent",
        }}>
          <Stack direction="row" gap={14} align="center">
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: "var(--surface)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="sparkles" size={20} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Crie um cupom de boas-vindas</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                10% off no primeiro pedido aumenta conversão em 3x
              </span>
            </Stack>
            <Icon name="arrow-right" size={16} strokeWidth={2} style={{ color: "var(--primary)" }} />
          </Stack>
        </Card>
      </div>
    </PhoneFrame>
  );
}

// B2B ROOMS — manage quartos
function ScreenB2BRooms({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Quartos" subtitle="12 quartos · 8 ocupados" right={<span style={{ fontSize: 12, color: "var(--primary)", fontWeight: 700 }}>+ Novo</span>} />

      {/* Stats */}
      <div style={{ padding: "12px 22px 0" }}>
        <Stack direction="row" gap={8}>
          {[
            { l: "Ocupação", v: "66%", t: "8 de 12" },
            { l: "Hóspedes ativos", v: "28", t: "+ 6 hoje" },
            { l: "Pedidos / quarto", v: "5,2", t: "este mês" },
          ].map((s, i) => (
            <Card key={i} style={{ flex: 1, padding: 12, borderRadius: 12 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 4,
              }}>{s.l}</div>
              <div style={{
                fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>{s.v}</div>
              <div style={{ fontSize: 10, color: "var(--fg-muted)", marginTop: 3, fontWeight: 500 }}>{s.t}</div>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Filter chips */}
      <div style={{ padding: "16px 22px 0" }}>
        <Stack direction="row" gap={6}>
          {[
            { l: "Todos", c: 12, on: true },
            { l: "Ocupados", c: 8 },
            { l: "Livres", c: 4 },
            { l: "Manutenção", c: 0 },
          ].map(t => (
            <button key={t.l} style={{
              padding: "7px 12px", borderRadius: 99,
              background: t.on ? "var(--fg)" : "var(--surface)",
              color: t.on ? "var(--fg-on-primary)" : "var(--fg-muted)",
              border: `1px solid ${t.on ? "var(--fg)" : "var(--border)"}`,
              fontSize: 12, fontWeight: 700,
              display: "inline-flex", alignItems: "center", gap: 5,
            }}>
              {t.l}
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                opacity: 0.7, fontWeight: 700,
              }}>{t.c}</span>
            </button>
          ))}
        </Stack>
      </div>

      {/* Rooms grid */}
      <div style={{ padding: "16px 22px 26px" }}>
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10,
        }}>
          {[
            { n: "01", state: "free", guest: null, orders: 0 },
            { n: "02", state: "busy", guest: "Carlos S.",  orders: 4 },
            { n: "03", state: "busy", guest: "Pedro & A.", orders: 2 },
            { n: "04", state: "free", guest: null, orders: 0 },
            { n: "05", state: "busy", guest: "Família R.", orders: 3 },
            { n: "07", state: "busy", guest: "Mariana R.", orders: 4, top: true },
            { n: "08", state: "busy", guest: "Ana L.",     orders: 1 },
            { n: "09", state: "free", guest: null, orders: 0 },
            { n: "10", state: "busy", guest: "Fam. Lima",  orders: 6, top: true },
            { n: "11", state: "busy", guest: "Jorge T.",   orders: 2 },
            { n: "12", state: "free", guest: null, orders: 0 },
            { n: "14", state: "busy", guest: "Sofia M.",   orders: 1 },
          ].map(r => {
            const busy = r.state === "busy";
            return (
              <Card key={r.n} interactive onClick={r.top ? onContinue : undefined} style={{
                padding: 12, borderRadius: 14,
                background: busy ? "var(--surface)" : "var(--surface-2)",
                borderColor: busy ? "var(--border)" : "transparent",
                opacity: busy ? 1 : 0.85,
              }}>
                <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: busy ? 10 : 0 }}>
                  <Stack direction="row" gap={6} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700,
                      letterSpacing: "-0.025em", color: "var(--fg)",
                      lineHeight: 1, fontVariantNumeric: "tabular-nums",
                    }}>Qt {r.n}</span>
                    {r.top && <Icon name="trophy" size={13} strokeWidth={2} style={{ color: "oklch(72% 0.16 70)" }} />}
                  </Stack>
                  <span style={{
                    width: 8, height: 8, borderRadius: 99,
                    background: busy ? "var(--success)" : "var(--surface-3)",
                  }} />
                </Stack>
                {busy ? (
                  <Stack direction="column" gap={2}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--fg)" }}>{r.guest}</span>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 10,
                      color: "var(--fg-muted)", fontWeight: 600,
                    }}>{r.orders} pedidos</span>
                  </Stack>
                ) : (
                  <span style={{ fontSize: 11, color: "var(--fg-subtle)", fontWeight: 600, fontStyle: "italic" }}>
                    Livre
                  </span>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </PhoneFrame>
  );
}

// B2B GUEST DETAIL
function ScreenB2BGuest({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Hóspede" subtitle="Qt 7 · check-in 14/05" right={<IconButton icon="more" />} />

      {/* Guest hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{ padding: 18, borderRadius: 18 }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 14 }}>
            <div style={{
              width: 64, height: 64, borderRadius: 99,
              background: "var(--surface-2)", color: "var(--fg-muted)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700,
              flexShrink: 0,
            }}>MR</div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <Stack direction="row" gap={6} align="center">
                <h2 style={{
                  fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 600,
                  letterSpacing: "-0.025em", margin: 0, color: "var(--fg)",
                }}>Mariana Rodriguez</h2>
                <Icon name="badge-check" size={15} strokeWidth={2} style={{ color: "var(--success)" }} />
              </Stack>
              <Stack direction="row" gap={6}>
                <Badge variant="solid">Qt 7</Badge>
                <Badge variant="success" leftIcon="trophy">Top hóspede</Badge>
              </Stack>
            </Stack>
          </Stack>

          <Stack direction="row" gap={12} style={{
            paddingTop: 14, borderTop: "1px solid var(--border)",
          }}>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Pedidos</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)",
                fontVariantNumeric: "tabular-nums",
              }}>8</span>
            </Stack>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Gastou</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)",
                fontVariantNumeric: "tabular-nums",
              }}>R$ 1.124</span>
            </Stack>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Sua comissão</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--success-soft-fg)",
                fontVariantNumeric: "tabular-nums",
              }}>R$ 33,72</span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Reservation */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Reserva</div>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { l: "Check-in",  v: "14 mai · 14:00",  i: "arrow-right" },
            { l: "Check-out", v: "21 mai · 11:00",  i: "arrow-left" },
            { l: "Hóspedes",  v: "2 adultos",        i: "users" },
            { l: "Telefone",  v: "+55 21 9 ****-2842", i: "phone" },
          ].map((r, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "13px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: 9,
                background: "var(--surface-2)", color: "var(--fg-muted)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon name={r.i} size={15} strokeWidth={1.8} />
              </div>
              <span style={{ flex: 1, fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>{r.l}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)" }}>{r.v}</span>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Recent orders */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Últimos pedidos · 8</div>
          <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700 }}>Ver tudo</span>
        </Stack>

        <Stack direction="column" gap={8}>
          {[
            { d: "16 mai · 09:41", m: "Pizzaria do Mar", t: "R$ 101,85", icon: "pizza", tone: "warm" },
            { d: "15 mai · 19:22", m: "Burger da Praia", t: "R$ 58,00",  icon: "beef", tone: "amber" },
            { d: "14 mai · 21:08", m: "Mercado Caiçara · FF", t: "R$ 87,40", icon: "shopping-bag", tone: "ocean" },
          ].map((o, i) => (
            <Card key={i} style={{ padding: 11, borderRadius: 12 }}>
              <Stack direction="row" gap={11} align="center">
                <PhotoSlot width={36} height={36} radius={10} tone={o.tone} icon={o.icon} />
                <Stack direction="column" gap={1} style={{ flex: 1, minWidth: 0 }}>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 12.5, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{o.m}</span>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9.5,
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>{o.d}</span>
                </Stack>
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                  fontVariantNumeric: "tabular-nums",
                }}>{o.t}</span>
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", gap: 10 }}>
        <Button variant="outline" size="lg" style={{ flex: 1 }} leftIcon="message-circle">
          Mensagem
        </Button>
        <Button variant="primary" size="lg" style={{ flex: 1 }} leftIcon="ticket" onClick={onContinue}>
          Enviar cupom
        </Button>
      </div>
    </PhoneFrame>
  );
}

// B2B PROMOS — host promotions
function ScreenB2BPromos({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Promoções" subtitle="Pra seus hóspedes" right={<span style={{ fontSize: 12, color: "var(--primary)", fontWeight: 700 }}>+ Nova</span>} />

      {/* Active */}
      <div style={{ padding: "12px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 12,
          display: "flex", alignItems: "center", gap: 6,
        }}>
          <span style={{ width: 7, height: 7, borderRadius: 99, background: "var(--primary)", animation: "lvo-pulse 1.5s infinite" }} />
          Ativas · 2
        </div>

        <Stack direction="column" gap={10}>
          {[
            { code: "BEMVINDO10", off: "10%", title: "Boas-vindas Pousada do Mar", used: 18, total: null, days: 7, hot: true },
            { code: "ILHA20",     off: "20%", title: "Pacote ilha · pousada parceira", used: 7, total: 50, days: 14 },
          ].map((p, i) => (
            <Card key={i} interactive onClick={i === 0 ? onContinue : undefined} style={{
              padding: 16, borderRadius: 16,
              borderColor: p.hot ? "var(--primary)" : "var(--border)",
            }}>
              <Stack direction="row" gap={14} align="center" style={{ marginBottom: 12 }}>
                <div style={{
                  width: 60, height: 60, borderRadius: 16,
                  background: "var(--primary)", color: "var(--fg-on-primary)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 700,
                  letterSpacing: "-0.025em",
                  flexShrink: 0,
                }}>{p.off}</div>
                <Stack direction="column" gap={3} style={{ flex: 1 }}>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 14.5, fontWeight: 600,
                    letterSpacing: "-0.02em", color: "var(--fg)", lineHeight: 1.2,
                  }}>{p.title}</span>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 11,
                    color: "var(--fg-muted)", fontWeight: 700,
                    letterSpacing: "0.08em", textTransform: "uppercase",
                  }}>Cupom {p.code}</span>
                </Stack>
                {p.hot && <Badge variant="primary" leftIcon="flame">Hot</Badge>}
              </Stack>

              <Stack direction="row" gap={14} style={{
                paddingTop: 12, borderTop: "1px solid var(--border)",
              }}>
                <Stack direction="column" gap={2}>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9,
                    letterSpacing: "0.14em", textTransform: "uppercase",
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>Usado</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)" }}>
                    {p.used}{p.total ? ` / ${p.total}` : "× "}
                  </span>
                </Stack>
                <Stack direction="column" gap={2}>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9,
                    letterSpacing: "0.14em", textTransform: "uppercase",
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>Termina em</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)" }}>{p.days} dias</span>
                </Stack>
                <Stack direction="column" gap={2} style={{ marginLeft: "auto" }}>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9,
                    letterSpacing: "0.14em", textTransform: "uppercase",
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>Sua comissão</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--success-soft-fg)" }}>+ R$ 84</span>
                </Stack>
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Suggested */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Sugeridas pelo LEVÔ</div>

        <Stack direction="column" gap={8}>
          {[
            { l: "Frete grátis · fim de semana", s: "Aumenta vendas 32%", i: "bike" },
            { l: "Pacote café da manhã + entrega", s: "Especial pra pousada", i: "coffee" },
            { l: "10% off no primeiro pedido", s: "Boas-vindas automático", i: "sparkles" },
          ].map(s => (
            <Card key={s.l} interactive style={{
              padding: 12, borderRadius: 13,
              background: "var(--surface-2)", borderColor: "transparent",
            }}>
              <Stack direction="row" gap={12} align="center">
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: "var(--surface)", color: "var(--primary)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon name={s.i} size={16} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--fg)" }}>{s.l}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{s.s}</span>
                </Stack>
                <Icon name="plus" size={14} strokeWidth={2.2} style={{ color: "var(--primary)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="sparkles" onClick={onContinue}>
          Criar promoção do zero
        </Button>
      </div>
    </PhoneFrame>
  );
}

// B2B SUPPORT
function ScreenB2BSupport({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Suporte" subtitle="Time LEVÔ Pousadas" />

      {/* Manager card */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: 18, borderRadius: 20,
          background: "linear-gradient(135deg, oklch(94% 0.045 155), oklch(96% 0.025 175))",
          borderColor: "transparent",
        }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 14 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 99,
              background: "linear-gradient(135deg, oklch(54% 0.135 155), oklch(42% 0.12 165))",
              color: "white",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 700,
              boxShadow: "var(--shadow-sm)",
            }}>JA</div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--success-soft-fg)", fontWeight: 600,
              }}>Sua gerente B2B</div>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)",
              }}>Júlia Almeida</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Responde em até 2h · seg–sex 9h–18h
              </span>
            </Stack>
          </Stack>
          <Stack direction="row" gap={8}>
            <Button variant="primary" size="md" leftIcon="message-circle" onClick={onContinue} style={{ flex: 1 }}>
              Chat priority
            </Button>
            <Button variant="outline" size="md" leftIcon="mail" style={{ flex: 1 }}>
              Email
            </Button>
          </Stack>
        </Card>
      </div>

      {/* Categories */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Tópicos comuns</div>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { i: "logo-pix", l: "Comissão e pagamentos",  s: "PIX, cronograma" },
            { i: "qr-code",  l: "QR Code da pousada",     s: "Imprimir, renovar" },
            { i: "users",    l: "Hóspedes e privacidade", s: "LGPD, dados" },
            { i: "ticket",   l: "Promoções e cupons",     s: "Boas práticas" },
            { i: "info",     l: "Onboarding e contrato",  s: "Termos, comissão" },
          ].map(r => (
            <Stack key={r.l} direction="row" gap={12} align="center" style={{
              padding: "13px 16px",
              borderBottom: r.l !== "Onboarding e contrato" ? "1px solid var(--border)" : "none",
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: "var(--surface-2)", color: "var(--fg-muted)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon name={r.i} size={16} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
                <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{r.s}</span>
              </Stack>
              <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
            </Stack>
          ))}
        </Card>
      </div>

      {/* FAQ */}
      <div style={{ padding: "22px 22px 26px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Top perguntas</div>
        <Card style={{ padding: 0, borderRadius: 14 }}>
          {[
            "Como calculo a comissão de 3%?",
            "Quando o PIX cai na conta?",
            "Posso ter mais de uma pousada?",
            "Como compartilhar o QR com hóspedes que chegam tarde?",
          ].map((q, i, arr) => (
            <Stack key={i} direction="row" gap={10} align="center" style={{
              padding: "14px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <span style={{ flex: 1, fontSize: 12.5, color: "var(--fg)", fontWeight: 500, lineHeight: 1.4 }}>{q}</span>
              <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
            </Stack>
          ))}
        </Card>
      </div>
    </PhoneFrame>
  );
}

export { ScreenB2BSplash, ScreenB2BRooms, ScreenB2BGuest, ScreenB2BPromos, ScreenB2BSupport };
