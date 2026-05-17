import React from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, Badge, Card, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Long Tail (P3)
// ScreenTutorial, ScreenMaintenance, ScreenMultiProperty
// ============================================================

// TUTORIAL — coachmarks first time
function ScreenTutorial({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      {/* Dimmed background simulation */}
      <div style={{
        position: "relative", minHeight: 700,
        background: "var(--surface-2)",
      }}>
        {/* Fake home behind */}
        <div style={{
          padding: "60px 22px 22px",
          opacity: 0.3, pointerEvents: "none", filter: "blur(2px)",
        }}>
          <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 20 }}>
            <Stack direction="column" gap={4}>
              <span style={{ fontSize: 10, color: "var(--fg-muted)" }}>POUSADA DO MAR · QT 7</span>
              <h1 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600, letterSpacing: "-0.025em", margin: 0 }}>Bom dia, Mariana</h1>
            </Stack>
          </Stack>
          <Card style={{ padding: 14, marginBottom: 12 }}>
            <Stack direction="row" gap={12} align="center">
              <PhotoSlot width={48} height={48} radius={11} tone="warm" icon="pizza" />
              <Stack direction="column" gap={2} style={{ flex: 1 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>Pizzaria do Mar</span>
                <span style={{ fontSize: 11, color: "var(--fg-muted)" }}>4,8 ★ · 25–35 min</span>
              </Stack>
            </Stack>
          </Card>
        </div>

        {/* Spotlight on search */}
        <div style={{
          position: "absolute", top: 90, left: 22, right: 22,
          height: 50, borderRadius: 14,
          boxShadow: "0 0 0 9999px oklch(20% 0.02 60 / 0.6), 0 0 0 4px var(--primary)",
          background: "transparent", pointerEvents: "none",
        }} />

        {/* Tooltip */}
        <div style={{
          position: "absolute", top: 160, left: 22, right: 22,
          padding: 18, borderRadius: 18,
          background: "var(--fg)", color: "var(--fg-on-primary)",
          boxShadow: "0 20px 40px oklch(20% 0.02 60 / 0.4)",
          position: "absolute",
        }}>
          {/* Arrow up */}
          <div style={{
            position: "absolute", top: -8, left: 60,
            width: 0, height: 0,
            borderLeft: "10px solid transparent",
            borderRight: "10px solid transparent",
            borderBottom: "10px solid var(--fg)",
          }} />

          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 9.5,
            letterSpacing: "0.2em", textTransform: "uppercase",
            opacity: 0.6, fontWeight: 600, marginBottom: 8,
          }}>Dica 2 de 5</div>
          <h3 style={{
            fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 600,
            letterSpacing: "-0.025em", margin: "0 0 8px", lineHeight: 1.15,
            fontStyle: "italic",
          }}>Busque qualquer coisa.</h3>
          <p style={{ fontSize: 12.5, opacity: 0.85, margin: "0 0 16px", lineHeight: 1.5, fontWeight: 500 }}>
            Toque na busca e pesquise por restaurante, prato, mercado ou farmácia. Funciona até em inglês.
          </p>

          {/* Pagination */}
          <Stack direction="row" justify="space-between" align="center">
            <Stack direction="row" gap={4}>
              {[1, 2, 3, 4, 5].map(n => (
                <span key={n} style={{
                  width: n === 2 ? 16 : 6, height: 6, borderRadius: 99,
                  background: n === 2 ? "oklch(100% 0 0)" : "oklch(100% 0 0 / 0.3)",
                  transition: "width 220ms",
                }} />
              ))}
            </Stack>
            <Stack direction="row" gap={8}>
              <button style={{
                padding: "7px 12px", borderRadius: 99,
                background: "transparent", color: "oklch(100% 0 0 / 0.7)",
                fontSize: 12, fontWeight: 600,
              }}>Pular</button>
              <button onClick={onContinue} style={{
                padding: "8px 14px", borderRadius: 99,
                background: "oklch(100% 0 0)", color: "var(--fg)",
                fontSize: 12, fontWeight: 700,
                display: "flex", alignItems: "center", gap: 5,
              }}>
                Próximo <Icon name="arrow-right" size={13} strokeWidth={2.4} />
              </button>
            </Stack>
          </Stack>
        </div>
      </div>
    </PhoneFrame>
  );
}

// MAINTENANCE
function ScreenMaintenance({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{
        padding: "70px 28px 32px",
        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
        minHeight: 600,
      }}>
        {/* Animated dots */}
        <div style={{
          width: 120, height: 120, borderRadius: 32,
          background: "var(--warning-soft)",
          color: "var(--warning-soft-fg)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 24, position: "relative",
        }}>
          <Icon name="info" size={50} strokeWidth={1.4} />
          {/* Pulsing dots */}
          <div style={{
            position: "absolute", bottom: -8, right: -8,
            display: "flex", gap: 3,
            padding: "6px 9px", borderRadius: 99,
            background: "var(--surface)",
            border: "2px solid var(--warning-soft)",
          }}>
            {[0, 1, 2].map(i => (
              <span key={i} style={{
                width: 5, height: 5, borderRadius: 99,
                background: "var(--warning-soft-fg)",
              }} />
            ))}
          </div>
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--warning-soft-fg)", fontWeight: 600, marginBottom: 10,
        }}>Manutenção rápida</div>

        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.1,
          margin: "0 0 12px", color: "var(--fg)", maxWidth: 320,
        }}>
          <em style={{ fontStyle: "italic", color: "var(--warning-soft-fg)" }}>Voltamos já</em>.<br/>
          15 minutos.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px", maxWidth: 320 }}>
          Estamos atualizando o sistema de pagamentos. Pedidos em andamento seguem rolando normalmente.
        </p>

        {/* Estimated time */}
        <Card style={{
          padding: "14px 16px",
          background: "var(--surface-2)", borderColor: "transparent",
          borderRadius: 14, width: "100%", maxWidth: 320, marginBottom: 18,
        }}>
          <Stack direction="row" justify="space-between" align="center">
            <Stack direction="column" gap={2}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-muted)", fontWeight: 600,
              }}>Volta em</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)",
                fontVariantNumeric: "tabular-nums",
              }}>14:32</span>
            </Stack>
            <Icon name="clock" size={28} strokeWidth={1.6} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
        </Card>

        <Button variant="outline" size="lg" leftIcon="arrow-right" onClick={onContinue} style={{ width: "100%", maxWidth: 320 }}>
          Tentar de novo
        </Button>
      </div>

      {/* Status link */}
      <div style={{ padding: "0 22px 26px", textAlign: "center" }}>
        <Stack direction="row" gap={5} align="center" justify="center">
          <span style={{ width: 7, height: 7, borderRadius: 99, background: "var(--warning)" }} />
          <span style={{
            fontFamily: "var(--font-mono)", fontSize: 11,
            color: "var(--fg-muted)", fontWeight: 600,
            letterSpacing: "0.06em",
          }}>status.levo.app</span>
        </Stack>
      </div>
    </PhoneFrame>
  );
}

// MULTI-PROPERTY — gestor B2B com várias pousadas
function ScreenMultiProperty({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Suas propriedades" subtitle="3 ativas · 1 em onboarding" right={<span style={{ fontSize: 12, color: "var(--primary)", fontWeight: 700 }}>+ Nova</span>} />

      {/* Consolidated KPI */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "20px 22px",
          background: "var(--fg)", color: "var(--fg-on-primary)",
          borderColor: "transparent", borderRadius: 20,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -30, right: -30,
            width: 180, height: 180, borderRadius: 99,
            background: "radial-gradient(circle, oklch(54% 0.135 155 / 0.35), transparent 70%)",
          }} />
          <div style={{ position: "relative" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.2em", textTransform: "uppercase",
              opacity: 0.6, fontWeight: 600, marginBottom: 8,
            }}>Comissão consolidada · maio</div>
            <Stack direction="row" gap={10} align="baseline" style={{ marginBottom: 14 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 600,
                letterSpacing: "-0.04em", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>R$ 1.087</span>
              <Badge variant="success" leftIcon="arrow-up">+ 38%</Badge>
            </Stack>
            <Stack direction="row" gap={14}>
              {[
                { l: "Propriedades", v: "3" },
                { l: "Hóspedes ativos", v: "67" },
                { l: "Pedidos / mês",   v: "498" },
              ].map(s => (
                <Stack key={s.l} direction="column" gap={2}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, opacity: 0.55, letterSpacing: "0.14em", fontWeight: 600 }}>{s.l}</span>
                  <span style={{ fontSize: 16, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{s.v}</span>
                </Stack>
              ))}
            </Stack>
          </div>
        </Card>
      </div>

      {/* Properties list */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Propriedades</div>

        <Stack direction="column" gap={10}>
          {[
            { n: "Pousada do Mar",        loc: "Vila do Abraão",          rooms: 12, guests: 28, comm: "R$ 312", state: "live", primary: true },
            { n: "Pousada Praia Grande",  loc: "Praia Grande",            rooms: 8,  guests: 19, comm: "R$ 248", state: "live" },
            { n: "Hospedagem Aventureiro", loc: "Praia do Aventureiro",   rooms: 6,  guests: 20, comm: "R$ 527", state: "live" },
            { n: "Pousada Lopes Mendes",   loc: "Trilha Lopes Mendes",    rooms: 4,  guests: 0,  comm: "R$ 0",   state: "onboarding" },
          ].map((p, i) => (
            <Card key={i} interactive onClick={i === 0 ? onContinue : undefined} style={{
              padding: 14, borderRadius: 16,
              borderColor: p.primary ? "var(--primary)" : "var(--border)",
            }}>
              <Stack direction="row" gap={12} align="center" style={{ marginBottom: 12 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: p.state === "live"
                    ? "linear-gradient(135deg, oklch(94% 0.045 155), oklch(85% 0.09 155))"
                    : "var(--surface-2)",
                  color: p.state === "live" ? "var(--success-soft-fg)" : "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name="building" size={22} strokeWidth={1.6} />
                </div>
                <Stack direction="column" gap={3} style={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" gap={6} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)", fontSize: 14.5, fontWeight: 600,
                      letterSpacing: "-0.02em", color: "var(--fg)",
                    }}>{p.n}</span>
                    {p.primary && <Badge variant="primary">Principal</Badge>}
                  </Stack>
                  <Stack direction="row" gap={5} align="center" style={{ color: "var(--fg-muted)" }}>
                    <Icon name="map-pin" size={11} strokeWidth={2} />
                    <span style={{ fontSize: 11.5, fontWeight: 600 }}>{p.loc}</span>
                  </Stack>
                </Stack>
                <Badge variant={p.state === "live" ? "success" : "warning"}>
                  {p.state === "live" ? "Live" : "Setup"}
                </Badge>
              </Stack>

              <Stack direction="row" gap={14} style={{
                paddingTop: 12, borderTop: "1px solid var(--border)",
              }}>
                <Stack direction="column" gap={2}>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9,
                    letterSpacing: "0.14em", textTransform: "uppercase",
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>Quartos</span>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--fg)" }}>{p.rooms}</span>
                </Stack>
                <Stack direction="column" gap={2}>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9,
                    letterSpacing: "0.14em", textTransform: "uppercase",
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>Hóspedes</span>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--fg)" }}>{p.guests}</span>
                </Stack>
                <Stack direction="column" gap={2} style={{ marginLeft: "auto" }}>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9,
                    letterSpacing: "0.14em", textTransform: "uppercase",
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>Comissão maio</span>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 700,
                    letterSpacing: "-0.015em",
                    color: p.state === "live" ? "var(--success-soft-fg)" : "var(--fg-subtle)",
                    fontVariantNumeric: "tabular-nums",
                  }}>{p.comm}</span>
                </Stack>
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="outline" size="lg" block leftIcon="plus" onClick={onContinue}>
          Adicionar nova propriedade
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenTutorial, ScreenMaintenance, ScreenMultiProperty };
