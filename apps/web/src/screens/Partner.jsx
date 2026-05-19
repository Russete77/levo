import React from 'react';
import { useState as useStatePartner } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';
import { useState as usePoState, useEffect as usePoEffect } from 'react';
import { listMerchantOrders, getOrder, acceptOrder, rejectOrder, setPreparing } from '../lib/orders-api.js';

// ============================================================
// LEVÔ · Screens · Parceiro (Estabelecimento) + Pousada B2B
// PartnerOrders, PartnerNewOrder, PartnerDashboard, B2BDashboard
// ============================================================


// ============================================================
// PARTNER ORDERS — live queue
// ============================================================

export function ScreenPartnerOrders({ onContinue, onBack }) {
  const [tab, setTab] = useStatePartner("new");
  const [poList, setPoList] = usePoState(null);
  usePoEffect(() => {
    let alive = true;
    listMerchantOrders()
      .then((l) => { if (alive) setPoList(Array.isArray(l) ? l : []); })
      .catch(() => { if (alive) setPoList([]); });
    return () => { alive = false; };
  }, []);

  const staticNewOrders = [
    { id: "A3X9K2", customer: "Mariana R.", items: "2 itens", total: "R$ 86,00", time: "agora", icon: "pizza", urgent: true },
    { id: "A3W7L1", customer: "Pedro M.",   items: "1 item",  total: "R$ 38,00", time: "1 min",  icon: "pizza" },
  ];
  const newOrders = poList && poList.length > 0
    ? poList.map((o) => ({
        id: o.id,
        customer: o.customerName || '—',
        items: Array.isArray(o.items) ? `${o.items.length} itens` : '—',
        total: o.totalCents != null ? `R$ ${(o.totalCents / 100).toFixed(2).replace('.', ',')}` : '—',
        time: o.state || '—',
        icon: 'pizza',
        urgent: o.state === 'AWAITING_MERCHANT_ACCEPT',
        _apiOrder: o,
      }))
    : staticNewOrders;
  const preparing = [
    { id: "A3V2M8", customer: "Camila S.",  items: "3 itens", total: "R$ 124,00", time: "8 min", icon: "pizza", progress: 60 },
    { id: "A3T9N4", customer: "Lucas O.",   items: "2 itens", total: "R$ 67,00",  time: "12 min", icon: "pizza", progress: 30 },
  ];

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      {/* Header */}
      <div style={{ padding: "14px 22px 16px", background: "var(--surface)" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 14 }}>
          <Stack direction="column" gap={2}>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.16em", textTransform: "uppercase",
              color: "var(--fg-muted)", fontWeight: 600,
            }}>Pizzaria do Mar</span>
            <h1 style={{
              fontFamily: "var(--font-display)",
              fontSize: 22, fontWeight: 600,
              letterSpacing: "-0.025em", margin: 0,
              color: "var(--fg)",
            }}>Pedidos</h1>
          </Stack>
          <Stack direction="row" gap={8}>
            <Stack direction="row" gap={6} align="center" style={{
              padding: "8px 12px", borderRadius: 99,
              background: "var(--success-soft)", color: "var(--success-soft-fg)",
            }}>
              <span style={{ width: 7, height: 7, borderRadius: 99, background: "var(--success)" }} />
              <span style={{ fontSize: 12, fontWeight: 700 }}>Aberto</span>
            </Stack>
          </Stack>
        </Stack>

        {/* Quick stats */}
        <Stack direction="row" gap={8}>
          {[
            { l: "Hoje", v: "23", t: "pedidos" },
            { l: "Faturamento", v: "R$ 1.2k", t: "+ R$ 240 vs ontem", tone: "primary" },
            { l: "Tempo médio", v: "22m", t: "prep" },
          ].map((s, i) => (
            <Card key={i} style={{
              flex: 1, padding: "10px 12px",
              background: s.tone === "primary" ? "var(--fg)" : "var(--surface-2)",
              color: s.tone === "primary" ? "var(--fg-on-primary)" : "var(--fg)",
              borderColor: "transparent",
              borderRadius: 12,
            }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                letterSpacing: "0.14em", textTransform: "uppercase",
                opacity: 0.6, fontWeight: 600,
              }}>{s.l}</div>
              <div style={{
                fontFamily: "var(--font-display)",
                fontSize: 18, fontWeight: 600,
                letterSpacing: "-0.02em",
                fontVariantNumeric: "tabular-nums",
                marginTop: 2, lineHeight: 1.1,
              }}>{s.v}</div>
              <div style={{ fontSize: 9.5, opacity: 0.65, marginTop: 2, fontWeight: 500 }}>{s.t}</div>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Tabs */}
      <div style={{
        padding: "0 22px",
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
      }}>
        <Stack direction="row" gap={20}>
          {[
            { id: "new", label: "Novos", count: 2 },
            { id: "prep", label: "Preparando", count: 2 },
            { id: "done", label: "Pronto", count: 0 },
          ].map(t => {
            const isA = tab === t.id;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                padding: "12px 0",
                borderBottom: `2px solid ${isA ? "var(--fg)" : "transparent"}`,
                color: isA ? "var(--fg)" : "var(--fg-muted)",
                fontSize: 13.5, fontWeight: 600,
                display: "flex", alignItems: "center", gap: 6,
                letterSpacing: "-0.005em",
              }}>
                {t.label}
                {t.count > 0 && (
                  <span style={{
                    minWidth: 18, height: 18, padding: "0 5px", borderRadius: 99,
                    background: isA ? "var(--fg)" : "var(--surface-2)",
                    color: isA ? "var(--fg-on-primary)" : "var(--fg-muted)",
                    fontSize: 10, fontWeight: 700,
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                  }}>{t.count}</span>
                )}
              </button>
            );
          })}
        </Stack>
      </div>

      {/* New orders */}
      {tab === "new" && (
        <>
          <div style={{ padding: "16px 22px 4px" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.18em", textTransform: "uppercase",
              color: "var(--primary)", fontWeight: 600,
              marginBottom: 12,
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: "var(--primary)", animation: "lvo-pulse 1.5s infinite" }} />
              Aguardando aceitação · {newOrders.length}
            </div>
          </div>

          {poList !== null && <div data-testid="partnerorders-loaded" style={{ display: "none" }} />}
          <div style={{ padding: "0 22px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
            {newOrders.map((o, i) => (
              <Card key={o.id} style={{
                padding: 16, borderRadius: 16,
                borderColor: o.urgent ? "var(--primary)" : "var(--border)",
                background: o.urgent ? "var(--primary-soft)" : "var(--surface)",
              }}>
                <Stack direction="row" justify="space-between" align="flex-start" style={{ marginBottom: 12 }}>
                  <Stack direction="column" gap={3}>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 11,
                      letterSpacing: "0.06em",
                      color: "var(--fg)", fontWeight: 700,
                    }}>#{o.id}</span>
                    <Stack direction="row" gap={5} align="center">
                      <Icon name="user" size={12} strokeWidth={2} style={{ color: "var(--fg-muted)" }} />
                      <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{o.customer}</span>
                    </Stack>
                    <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                      {o.items} · {o.time}
                    </span>
                  </Stack>
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 22, fontWeight: 600,
                    letterSpacing: "-0.025em", color: "var(--fg)",
                    fontVariantNumeric: "tabular-nums",
                  }}>{o.total}</span>
                </Stack>

                <Stack direction="row" gap={8}>
                  <Button variant="outline" size="sm" style={{ flex: 1 }} onClick={() => { if (o._apiOrder) { window.__levoOrderId = o._apiOrder.id; } onContinue(); }}>Ver detalhes</Button>
                  <Button variant="primary" size="sm" leftIcon="check" style={{ flex: 1.2 }} onClick={() => { if (o._apiOrder) { window.__levoOrderId = o._apiOrder.id; } onContinue(); }}>Aceitar</Button>
                </Stack>
              </Card>
            ))}
          </div>

          <div style={{ padding: "8px 22px 4px" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.18em", textTransform: "uppercase",
              color: "var(--fg-subtle)", fontWeight: 600,
              marginBottom: 12,
            }}>Em preparo · 2</div>
          </div>

          <div style={{ padding: "0 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
            {preparing.map(o => (
              <Card key={o.id} style={{ padding: 14, borderRadius: 14 }}>
                <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 10 }}>
                  <Stack direction="column" gap={1}>
                    <Stack direction="row" gap={6} align="center">
                      <span style={{
                        fontFamily: "var(--font-mono)", fontSize: 11,
                        color: "var(--fg)", fontWeight: 700,
                      }}>#{o.id}</span>
                      <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>· {o.customer}</span>
                    </Stack>
                    <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                      {o.items} · {o.time} restantes
                    </span>
                  </Stack>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)", fontFamily: "var(--font-display)", letterSpacing: "-0.015em" }}>
                    {o.total}
                  </span>
                </Stack>
                <div style={{ height: 4, borderRadius: 99, background: "var(--surface-2)", overflow: "hidden" }}>
                  <div style={{ width: `${o.progress}%`, height: "100%", background: "var(--primary)", borderRadius: 99 }} />
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </PhoneFrame>
  );
}

// ============================================================
// PARTNER NEW ORDER — order detail
// ============================================================

export function ScreenPartnerOrder({ onContinue, onBack }) {
  const [poOrder, setPoOrder] = usePoState(null);
  const [poMsg, setPoMsg] = usePoState('');
  usePoEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    if (!id) return;
    getOrder(id).then((o) => { if (alive) setPoOrder(o); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  async function poAct(fn) {
    setPoMsg('');
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    if (!id) { setPoMsg('Pedido não encontrado'); return; }
    try { await fn(id); onContinue(); }
    catch (e) { setPoMsg(e && e.message ? e.message : 'Falha de conexão'); }
  }

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title={poOrder ? `Pedido #${poOrder.id}` : "Pedido #A3X9K2"} subtitle="Mariana R. · há 12 segundos" />

      {/* Timer hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "18px 22px",
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent",
          borderRadius: 18,
        }}>
          <Stack direction="row" justify="space-between" align="center">
            <Stack direction="column" gap={3}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.2em", textTransform: "uppercase",
                color: "var(--primary-soft-fg)", fontWeight: 600,
              }}>Aceite em até</span>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 38, fontWeight: 600,
                letterSpacing: "-0.04em", color: "var(--fg)",
                lineHeight: 1, fontVariantNumeric: "tabular-nums",
              }}>02:48</span>
            </Stack>
            <div style={{
              width: 60, height: 60, borderRadius: 99,
              background: "var(--surface)",
              color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="clock" size={28} strokeWidth={1.6} />
            </div>
          </Stack>
        </Card>
      </div>

      {/* Items */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Itens · 2</div>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { qty: 1, name: "Margherita · Média", extras: "+ Mussarela extra", note: "Sem cebola, bem assada", price: "R$ 44,00" },
            { qty: 1, name: "Calabresa · Média", extras: null, note: null, price: "R$ 42,00" },
          ].map((it, i, arr) => (
            <div key={i} style={{
              padding: "14px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <Stack direction="row" justify="space-between" align="flex-start" style={{ marginBottom: it.extras || it.note ? 6 : 0 }}>
                <Stack direction="row" gap={10} align="center" style={{ flex: 1 }}>
                  <div style={{
                    minWidth: 28, height: 28, padding: "0 8px",
                    borderRadius: 8, background: "var(--fg)",
                    color: "var(--fg-on-primary)",
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700,
                  }}>{it.qty}×</div>
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 14.5, fontWeight: 600,
                    letterSpacing: "-0.02em", color: "var(--fg)",
                  }}>{it.name}</span>
                </Stack>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)" }}>{it.price}</span>
              </Stack>
              {it.extras && (
                <div style={{ fontSize: 12, color: "var(--success-soft-fg)", fontWeight: 600, paddingLeft: 38, marginTop: 4 }}>
                  {it.extras}
                </div>
              )}
              {it.note && (
                <div style={{
                  fontSize: 12, color: "var(--fg-muted)",
                  fontStyle: "italic", paddingLeft: 38, marginTop: 4,
                  fontWeight: 500,
                }}>
                  "{it.note}"
                </div>
              )}
            </div>
          ))}
        </Card>
      </div>

      {/* Summary */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "14px 18px",
          background: "var(--surface-2)",
          borderColor: "transparent",
          borderRadius: 14,
        }}>
          {[
            { l: "Subtotal", v: "R$ 86,00" },
            { l: "Frete (cliente)", v: "R$ 8,00" },
            { l: "Taxa LEVÔ (8%)", v: "− R$ 6,88", c: "var(--danger)" },
          ].map(r => (
            <Stack key={r.l} direction="row" justify="space-between" style={{ padding: "3px 0" }}>
              <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>{r.l}</span>
              <span style={{ fontSize: 13, color: r.c || "var(--fg)", fontWeight: 700 }}>{r.v}</span>
            </Stack>
          ))}
          <div style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />
          <Stack direction="row" justify="space-between" align="baseline">
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 14, fontWeight: 600,
              letterSpacing: "-0.015em", color: "var(--fg)",
            }}>Você recebe</span>
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 22, fontWeight: 600,
              letterSpacing: "-0.025em", color: "var(--success-soft-fg)",
              fontVariantNumeric: "tabular-nums",
            }}>R$ 79,12</span>
          </Stack>
        </Card>
      </div>

      {/* Delivery info */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{ padding: 14, borderRadius: 14 }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: "var(--accent-soft)", color: "var(--accent-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="map-pin" size={18} strokeWidth={2} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Pousada do Mar · Qt 7</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Rua da Praia, 145 · 400m
              </span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* CTAs */}
      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        {poMsg ? <p data-testid="partnerorder-msg" style={{ color: 'var(--danger)', fontSize: 12, margin: 0 }}>{poMsg}</p> : null}
        <div style={{ display: "flex", gap: 10 }}>
          {/* reject + preparing share the "Recusar" outline slot; no separate preparing button in this screen's original layout */}
          <Button variant="outline" size="lg" data-testid="partnerorder-reject" onClick={() => poAct((id) => rejectOrder(id, 'Recusado pelo estabelecimento'))} style={{ flex: 1 }}>
            Recusar
          </Button>
          <Button variant="primary" size="lg" leftIcon="check" data-testid="partnerorder-accept" onClick={() => poAct((id) => acceptOrder(id))} style={{ flex: 1.8 }}>
            Aceitar · 25 min
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// PARTNER DASHBOARD — sales overview
// ============================================================

function ScreenPartnerDashboard({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Dashboard" subtitle="Pizzaria do Mar · este mês" />

      {/* Revenue hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "22px 22px",
          background: "var(--fg)",
          color: "var(--fg-on-primary)",
          borderColor: "transparent",
          borderRadius: 20,
          position: "relative",
          overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -40, right: -40,
            width: 200, height: 200, borderRadius: 99,
            background: "radial-gradient(circle, oklch(60% 0.165 38 / 0.35), transparent 70%)",
          }} />
          <div style={{ position: "relative" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.2em", textTransform: "uppercase",
              opacity: 0.6, fontWeight: 600, marginBottom: 10,
            }}>Faturamento bruto</div>
            <Stack direction="row" gap={10} align="baseline" style={{ marginBottom: 14 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 44, fontWeight: 600,
                letterSpacing: "-0.04em", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>R$ 24.180</span>
            </Stack>
            <Stack direction="row" gap={16}>
              <Stack direction="column" gap={2}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9,
                  letterSpacing: "0.14em", textTransform: "uppercase",
                  opacity: 0.6, fontWeight: 600,
                }}>Pedidos</span>
                <span style={{
                  fontSize: 17, fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                }}>437</span>
              </Stack>
              <Stack direction="column" gap={2}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9,
                  letterSpacing: "0.14em", textTransform: "uppercase",
                  opacity: 0.6, fontWeight: 600,
                }}>Ticket médio</span>
                <span style={{
                  fontSize: 17, fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                }}>R$ 55</span>
              </Stack>
              <Stack direction="column" gap={2}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9,
                  letterSpacing: "0.14em", textTransform: "uppercase",
                  opacity: 0.6, fontWeight: 600,
                }}>vs último</span>
                <Stack direction="row" gap={3} align="center">
                  <Icon name="arrow-up" size={14} strokeWidth={2.4} style={{ color: "oklch(80% 0.18 155)" }} />
                  <span style={{
                    fontSize: 17, fontWeight: 700,
                    color: "oklch(80% 0.18 155)",
                  }}>+ 24%</span>
                </Stack>
              </Stack>
            </Stack>
          </div>
        </Card>
      </div>

      {/* Top products */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Top produtos</div>
          <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700 }}>Ver tudo →</span>
        </Stack>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { rank: 1, name: "Margherita", sold: 124, share: 100, icon: "pizza", tone: "warm" },
            { rank: 2, name: "Calabresa Artesanal", sold: 89, share: 72, icon: "pizza", tone: "amber" },
            { rank: 3, name: "Frutos do Mar", sold: 62, share: 50, icon: "fish", tone: "ocean" },
          ].map((p, i, arr) => (
            <div key={p.rank} style={{
              padding: "12px 14px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <Stack direction="row" gap={12} align="center" style={{ marginBottom: 8 }}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 11,
                  fontWeight: 700, color: "var(--fg-subtle)",
                  width: 16,
                }}>#{p.rank}</span>
                <PhotoSlot width={36} height={36} radius={9} tone={p.tone} icon={p.icon} />
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 13.5, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{p.name}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>
                    {p.sold} vendidos
                  </span>
                </Stack>
              </Stack>
              <div style={{
                height: 3, borderRadius: 99,
                background: "var(--surface-2)", overflow: "hidden",
              }}>
                <div style={{
                  width: `${p.share}%`, height: "100%",
                  background: "var(--primary)", borderRadius: 99,
                }} />
              </div>
            </div>
          ))}
        </Card>
      </div>

      {/* Rating */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{ padding: 16, borderRadius: 16 }}>
          <Stack direction="row" justify="space-between" align="center">
            <Stack direction="column" gap={4}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Avaliação</div>
              <Stack direction="row" gap={8} align="baseline">
                <span style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 32, fontWeight: 600,
                  letterSpacing: "-0.03em", color: "var(--fg)",
                  fontVariantNumeric: "tabular-nums", lineHeight: 1,
                }}>4,8</span>
                <Stack direction="row" gap={2}>
                  {[1,2,3,4,5].map(n => (
                    <Icon key={n} name="star-filled" size={14} style={{ color: n <= 4 ? "oklch(72% 0.16 70)" : "oklch(72% 0.16 70 / 0.4)" }} />
                  ))}
                </Stack>
              </Stack>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                120 avaliações · + 8 este mês
              </span>
            </Stack>
            <Badge variant="success" leftIcon="trophy">Top 10%</Badge>
          </Stack>
        </Card>
      </div>

      {/* Action */}
      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="outline" size="lg" block leftIcon="store" onClick={onContinue}>
          Editar cardápio
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// B2B DASHBOARD — Pousada gestor
// ============================================================

function ScreenB2B({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Pousada do Mar" subtitle="Vila do Abraão · 12 quartos" right={<IconButton icon="more" />} />

      {/* QR Card hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "20px 20px 22px",
          background: "linear-gradient(135deg, oklch(96% 0.025 195), oklch(92% 0.04 175))",
          borderColor: "transparent",
          borderRadius: 20,
        }}>
          <Stack direction="row" gap={16} align="center">
            <div style={{
              width: 100, height: 100, borderRadius: 16,
              background: "var(--surface)",
              padding: 8,
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
              boxShadow: "var(--shadow-sm)",
            }}>
              {/* Stylized QR */}
              <div style={{
                width: "100%", height: "100%",
                background: `
                  repeating-conic-gradient(var(--fg) 0% 25%, transparent 0% 50%) 50% / 11px 11px,
                  var(--surface)
                `,
                position: "relative",
              }}>
                {/* Corner marks */}
                {[
                  { t: 4, l: 4 }, { t: 4, r: 4 }, { b: 4, l: 4 }
                ].map((p, i) => (
                  <div key={i} style={{
                    position: "absolute",
                    top: p.t, left: p.l, right: p.r, bottom: p.b,
                    width: 22, height: 22,
                    border: "3px solid var(--fg)",
                    borderRadius: 4,
                    background: "var(--surface)",
                  }} />
                ))}
              </div>
            </div>
            <Stack direction="column" gap={4} style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.2em", textTransform: "uppercase",
                color: "var(--accent-soft-fg)", fontWeight: 600,
              }}>QR Code da pousada</div>
              <h3 style={{
                fontFamily: "var(--font-display)",
                fontSize: 19, fontWeight: 600,
                letterSpacing: "-0.025em", margin: 0,
                lineHeight: 1.1, color: "var(--fg)",
              }}>Imprima e cole nos quartos.</h3>
              <p style={{ fontSize: 12, color: "var(--fg-muted)", margin: 0, lineHeight: 1.4, fontWeight: 500 }}>
                Hóspedes escaneiam e já caem no app no <strong style={{ color: "var(--fg)" }}>modo hóspede</strong>.
              </p>
            </Stack>
          </Stack>
          <Stack direction="row" gap={8} style={{ marginTop: 16 }}>
            <Button variant="secondary" size="sm" leftIcon="copy" style={{ flex: 1 }}>Baixar PDF</Button>
            <Button variant="outline" size="sm" style={{ flex: 1 }}>Personalizar</Button>
          </Stack>
        </Card>
      </div>

      {/* Stats this month */}
      <div style={{ padding: "20px 22px 4px" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Este mês</div>
          <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 600 }}>1–16 mai</span>
        </Stack>
      </div>

      <div style={{ padding: "0 22px 4px" }}>
        <Stack direction="row" gap={10}>
          {[
            { l: "Hóspedes ativos", v: "28", t: "de 12 quartos" },
            { l: "Pedidos gerados", v: "186", t: "+ 42% vs abr" },
          ].map((s, i) => (
            <Card key={i} style={{ flex: 1, padding: 14, borderRadius: 14 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 6,
              }}>{s.l}</div>
              <div style={{
                fontFamily: "var(--font-display)",
                fontSize: 26, fontWeight: 600,
                letterSpacing: "-0.03em", lineHeight: 1,
                color: "var(--fg)", fontVariantNumeric: "tabular-nums",
              }}>{s.v}</div>
              <div style={{ fontSize: 11, color: "var(--fg-muted)", marginTop: 4, fontWeight: 500 }}>{s.t}</div>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Commission */}
      <div style={{ padding: "10px 22px 0" }}>
        <Card style={{
          padding: 16,
          background: "var(--fg)",
          color: "var(--fg-on-primary)",
          borderColor: "transparent",
          borderRadius: 16,
        }}>
          <Stack direction="row" justify="space-between" align="center">
            <Stack direction="column" gap={4}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.2em", textTransform: "uppercase",
                opacity: 0.6, fontWeight: 600,
              }}>Sua comissão · 3%</div>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 32, fontWeight: 600,
                letterSpacing: "-0.03em", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>R$ 312,80</span>
              <span style={{ fontSize: 11.5, opacity: 0.65, fontWeight: 500 }}>
                Próximo PIX: dia 28
              </span>
            </Stack>
            <Icon name="wallet" size={36} strokeWidth={1.5} style={{ opacity: 0.4 }} />
          </Stack>
        </Card>
      </div>

      {/* Recent guests */}
      <div style={{ padding: "22px 22px 4px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Hóspedes recentes · 3 ativos</div>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { name: "Mariana R.", room: "Qt 7", orders: 4, total: "R$ 312", initials: "MR" },
            { name: "Pedro & Ana", room: "Qt 3", orders: 2, total: "R$ 178", initials: "PA" },
            { name: "Família Lima", room: "Qt 10", orders: 6, total: "R$ 487", initials: "FL" },
          ].map((g, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "12px 14px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: 99,
                background: "var(--surface-2)", color: "var(--fg-muted)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "var(--font-display)",
                fontSize: 13, fontWeight: 700,
                flexShrink: 0,
              }}>{g.initials}</div>
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <Stack direction="row" gap={6} align="center">
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 13.5, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{g.name}</span>
                  <Badge variant="neutral">{g.room}</Badge>
                </Stack>
                <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>
                  {g.orders} pedidos · {g.total}
                </span>
              </Stack>
              <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
            </Stack>
          ))}
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="outline" size="lg" block leftIcon="building" onClick={onContinue}>
          Gerenciar quartos
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenPartnerDashboard, ScreenB2B };
