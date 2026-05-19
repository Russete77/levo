import React from 'react';
import { useState as useStateTracking } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, PhoneFrame, ScreenHeader, Stack } from '../components/UI.jsx';
import { useState as useTrkState, useEffect as useTrkEffect } from 'react';
import { getOrder } from '../lib/orders-api.js';

// ============================================================
// LEVÔ · Screens · Tracking
// MapTracking, Delivered (rating)
// ============================================================


// ============================================================
// MAP — Capitão a caminho
// ============================================================

export function ScreenMap({ onContinue, onBack }) {
  const [trkOrder, setTrkOrder] = useTrkState(null);
  useTrkEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    if (!id) return;
    getOrder(id).then((o) => { if (alive) setTrkOrder(o); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      {/* Map area */}
      <div style={{
        position: "relative",
        height: 380,
        background: "linear-gradient(135deg, oklch(94% 0.025 195), oklch(88% 0.04 175))",
        overflow: "hidden",
      }}>
        {/* fake map grid */}
        <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.15 }} viewBox="0 0 400 380" preserveAspectRatio="none">
          {[...Array(12)].map((_, i) => (
            <line key={`h${i}`} x1="0" y1={i * 35} x2="400" y2={i * 35} stroke="oklch(36% 0.08 195)" strokeWidth="0.5"/>
          ))}
          {[...Array(15)].map((_, i) => (
            <line key={`v${i}`} x1={i * 30} y1="0" x2={i * 30} y2="380" stroke="oklch(36% 0.08 195)" strokeWidth="0.5"/>
          ))}
          {/* coastline */}
          <path d="M 0,260 Q 80,240 160,250 T 320,230 T 400,210 L 400,380 L 0,380 Z" fill="oklch(82% 0.05 195)" opacity="0.6"/>
          {/* route */}
          <path d="M 90,280 Q 160,210 240,180 T 320,120" stroke="var(--primary)" strokeWidth="4" strokeDasharray="0" fill="none" strokeLinecap="round"/>
          <path d="M 320,120 Q 340,90 350,80" stroke="var(--primary)" strokeWidth="4" strokeDasharray="6 6" fill="none" strokeLinecap="round" opacity="0.5"/>
        </svg>

        {/* Top bar */}
        <Stack direction="row" justify="space-between" align="center" style={{
          position: "absolute", top: 70, left: 0, right: 0,
          padding: "0 18px", zIndex: 5,
        }}>
          <IconButton icon="arrow-left" variant="glass" onClick={onBack} />
          <IconButton icon="more" variant="glass" />
        </Stack>

        {/* Captain pin */}
        <div style={{
          position: "absolute", top: 200, left: 230,
          width: 50, height: 50, borderRadius: 99,
          background: "var(--primary)",
          border: "4px solid white",
          boxShadow: "var(--shadow-md), 0 0 0 8px oklch(60% 0.165 38 / 0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "white",
          animation: "lvo-pulse 2s infinite",
        }}>
          <Icon name="navigation" size={22} strokeWidth={2} />
        </div>

        {/* Destination pin */}
        <div style={{
          position: "absolute", top: 105, left: 335,
          width: 36, height: 36, borderRadius: "50% 50% 50% 0",
          transform: "rotate(-45deg)",
          background: "var(--fg)",
          border: "3px solid white",
          boxShadow: "var(--shadow-md)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Icon name="building" size={14} strokeWidth={2.4} style={{ color: "white", transform: "rotate(45deg)" }} />
        </div>

        {/* ETA badge */}
        <div style={{
          position: "absolute", bottom: 24, left: 18,
          padding: "10px 14px", borderRadius: 99,
          background: "oklch(100% 0 0 / 0.95)",
          backdropFilter: "blur(12px)",
          boxShadow: "var(--shadow-md)",
          display: "flex", alignItems: "center", gap: 8,
        }}>
          <div style={{ width: 8, height: 8, borderRadius: 99, background: "var(--success)" }} />
          <span style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.12em", textTransform: "uppercase",
            color: "var(--fg-muted)", fontWeight: 600,
          }}>Em movimento</span>
        </div>
      </div>

      {/* Sheet */}
      <div style={{ background: "var(--surface)", borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -20, position: "relative", zIndex: 10 }}>
        <div style={{ display: "flex", justifyContent: "center", paddingTop: 12 }}>
          <div style={{ width: 40, height: 5, borderRadius: 99, background: "var(--border-strong)" }} />
        </div>

        <div style={{ padding: "18px 22px 8px" }}>
          <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 14 }}>
            <Stack direction="column" gap={2}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--primary)", fontWeight: 600,
              }}>
                Capitão a caminho
              </div>
              <h2 style={{
                fontFamily: "var(--font-display)",
                fontSize: 26, fontWeight: 600,
                letterSpacing: "-0.025em", margin: 0,
                color: "var(--fg)", lineHeight: 1,
              }}>
                <span style={{ fontVariantNumeric: "tabular-nums" }}>8 min</span>
                <span style={{ color: "var(--fg-muted)", fontSize: 16, fontWeight: 500 }}> · 600m</span>
              </h2>
            </Stack>
            <Badge variant="success" leftIcon="zap">No prazo</Badge>
          </Stack>

          {/* Progress timeline mini */}
          <Stack direction="row" gap={4} style={{ marginBottom: 18 }}>
            <span style={{ flex: 1, height: 4, borderRadius: 99, background: "var(--success)" }} />
            <span style={{ flex: 1, height: 4, borderRadius: 99, background: "var(--success)" }} />
            <span style={{ flex: 1, height: 4, borderRadius: 99, background: "var(--primary)" }} />
            <span style={{ flex: 1, height: 4, borderRadius: 99, background: "var(--surface-3)" }} />
          </Stack>

          {/* Captain card */}
          <Card style={{ padding: 14, marginBottom: 14, borderRadius: 16 }}>
            <Stack direction="row" gap={14} align="center">
              <div style={{
                width: 54, height: 54, borderRadius: 99,
                background: "linear-gradient(135deg, oklch(85% 0.06 50), oklch(72% 0.16 42))",
                color: "white",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "var(--font-display)",
                fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em",
                flexShrink: 0,
              }}>JR</div>
              <Stack direction="column" gap={3} style={{ flex: 1 }}>
                <Stack direction="row" gap={5} align="center">
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 16, fontWeight: 600,
                    letterSpacing: "-0.02em", color: "var(--fg)",
                  }}>Joaquim R.</span>
                  <Icon name="badge-check" size={14} strokeWidth={2} style={{ color: "var(--success)" }} />
                </Stack>
                <Stack direction="row" gap={10} align="center">
                  <Stack direction="row" gap={3} align="center">
                    <Icon name="star-filled" size={12} style={{ color: "oklch(72% 0.16 70)" }} />
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--fg)" }}>4,93</span>
                  </Stack>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>· 312 entregas</span>
                </Stack>
              </Stack>
              <Stack direction="row" gap={8}>
                <IconButton icon="message-circle" variant="solid" />
                <IconButton icon="phone" />
              </Stack>
            </Stack>
          </Card>

          {/* Code reveal */}
          <Card style={{
            padding: "14px 16px", borderRadius: 14,
            background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
            borderColor: "transparent",
            marginBottom: 16,
          }}>
            <Stack direction="row" justify="space-between" align="center">
              <Stack direction="column" gap={2}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 10,
                  letterSpacing: "0.16em", textTransform: "uppercase",
                  color: "var(--primary-soft-fg)", fontWeight: 600,
                }}>Código de entrega</span>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 28, fontWeight: 700,
                  color: "var(--fg)", letterSpacing: "0.08em",
                  lineHeight: 1,
                }}>4 7 2 9</span>
              </Stack>
              <Icon name="shield-check" size={32} strokeWidth={1.6} style={{ color: "var(--primary)" }} />
            </Stack>
          </Card>

          {trkOrder && (
            <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', fontWeight: 500, marginBottom: 10 }}>
              Status: {trkOrder.state}
            </div>
          )}
          <Button variant="outline" size="lg" block leftIcon="info" onClick={onContinue}>
            Detalhes do pedido
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// DELIVERED — rating
// ============================================================

export function ScreenDelivered({ onContinue, onBack }) {
  const [rating, setRating] = useStateTracking(5);
  const [trkOrder, setTrkOrder] = useTrkState(null);
  useTrkEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    if (!id) return;
    getOrder(id).then((o) => { if (alive) setTrkOrder(o); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader title="Pedido entregue" subtitle="#LV-A3X9K2 · 23 min atrás" />

      <div style={{ padding: "12px 22px 16px" }}>
        <Card style={{
          padding: "22px 22px 20px", borderRadius: 18,
          background: "linear-gradient(135deg, oklch(94% 0.045 155), oklch(96% 0.025 175))",
          borderColor: "transparent",
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: "oklch(100% 0 0)", color: "var(--success-soft-fg)",
            display: "flex", alignItems: "center", justifyContent: "center",
            marginBottom: 16,
          }}>
            <Icon name="check" size={28} strokeWidth={2.6} />
          </div>

          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            color: "var(--success-soft-fg)", fontWeight: 600, marginBottom: 8,
          }}>
            Entregue às 10:14
          </div>

          <h2 style={{
            fontFamily: "var(--font-display)",
            fontSize: 28, fontWeight: 600,
            letterSpacing: "-0.03em", lineHeight: 1.05,
            margin: "0 0 6px", color: "var(--fg)",
            fontStyle: "italic",
          }}>
            Bom apetite!
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--fg-muted)", margin: 0, lineHeight: 1.5 }}>
            Joaquim entregou na recepção. Código <strong style={{ fontFamily: "var(--font-mono)", color: "var(--fg)", fontWeight: 700 }}>4729</strong> confirmado.
          </p>
        </Card>
      </div>

      {/* Rate captain */}
      <div style={{ padding: "16px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Como foi a entrega?</div>

        <Card style={{ padding: 18, borderRadius: 16 }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 18 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 99,
              background: "linear-gradient(135deg, oklch(85% 0.06 50), oklch(72% 0.16 42))",
              color: "white",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)",
              fontSize: 17, fontWeight: 700,
            }}>JR</div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 15.5, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)",
              }}>Capitão Joaquim</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Entregou em 23 minutos
              </span>
            </Stack>
          </Stack>

          <Stack direction="row" gap={10} justify="center" style={{ marginBottom: 14 }}>
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} onClick={() => setRating(n)} style={{
                width: 42, height: 42,
                color: n <= rating ? "oklch(72% 0.16 70)" : "var(--surface-3)",
                transition: "transform 140ms",
              }}>
                <Icon name="star-filled" size={36} />
              </button>
            ))}
          </Stack>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
            {["Rápido", "Educado", "Cuidadoso", "Pontual"].map(tag => (
              <button key={tag} style={{
                padding: "7px 12px", borderRadius: 99,
                background: "var(--surface-2)",
                fontSize: 12, fontWeight: 600,
                color: "var(--fg-muted)",
                border: "1px solid var(--border)",
              }}>
                {tag}
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Rate merchant */}
      <div style={{ padding: "20px 22px 0" }}>
        <Card style={{ padding: 14, borderRadius: 16 }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 42, height: 42, borderRadius: 12,
              background: "var(--primary-soft)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="pizza" size={22} strokeWidth={1.6} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 14.5, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)",
              }}>Pizzaria do Mar</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Avaliar comida →
              </span>
            </Stack>
            <Icon name="chevron-right" size={18} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 24px", display: "flex", flexDirection: "column", gap: 10 }}>
        {trkOrder && (
          <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', fontWeight: 500, marginBottom: 2 }}>
            Status: {trkOrder.state}
          </div>
        )}
        <Button variant="primary" size="lg" block onClick={onContinue}>
          Enviar avaliação
        </Button>
        <Button variant="ghost" block onClick={onContinue}>
          Pular avaliação
        </Button>
      </div>
    </PhoneFrame>
  );
}

// named exports are declared inline above
