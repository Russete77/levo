import React from 'react';
import { useState as useStateCheckout } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, Input, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';
import { useState as useOrdState, useEffect as useOrdEffect } from 'react';
import { createOrder, getOrder } from '../lib/orders-api.js';

// ============================================================
// LEVÔ · Screens · Checkout flow
// Cart, Checkout, Success
// ============================================================


// ============================================================
// CART
// ============================================================

export function ScreenCart({ onContinue, onBack }) {
  const [cartEstId, setCartEstId] = useOrdState(
    (typeof window !== 'undefined' && window.__levoEstId) || null);
  const [cartItems, setCartItems] = useOrdState(
    (typeof window !== 'undefined' && window.__levoCart) || []);
  const [cartBusy, setCartBusy] = useOrdState(false);
  const [cartErr, setCartErr] = useOrdState('');

  async function handleCheckout() {
    setCartBusy(true); setCartErr('');
    try {
      if (!cartEstId || cartItems.length === 0) throw new Error('Carrinho vazio');
      const order = await createOrder({ establishmentId: cartEstId, items: cartItems });
      if (typeof window !== 'undefined') window.__levoOrderId = order.id;
      onContinue();
    } catch (e) {
      setCartErr(e && e.message ? e.message : 'Falha de conexão');
    } finally {
      setCartBusy(false);
    }
  }

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader
        onBack={onBack}
        title="Seu carrinho"
        subtitle="2 itens · R$ 86,00"
        right={<IconButton icon="trash" />}
      />

      {/* Merchant banner */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: 14, borderRadius: 14,
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent",
        }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: "var(--surface)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="pizza" size={22} strokeWidth={1.6} />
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
                <Icon name="clock" size={11} strokeWidth={2} />
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>25–35 min · R$ 8 frete</span>
              </Stack>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Items */}
      <div style={{ padding: "22px 22px 4px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Itens</div>
        <Stack direction="column" gap={10}>
          {[
            { id: "marg", name: "Margherita · Média", meta: "+ Mussarela extra · sem cebola", price: "R$ 44,00", icon: "pizza", tone: "warm" },
            { id: "cala", name: "Calabresa · Média", meta: "Sem adicionais", price: "R$ 42,00", icon: "pizza", tone: "amber" },
          ].map(item => (
            <Card key={item.id} style={{ padding: 12, borderRadius: 14 }}>
              <Stack direction="row" gap={12} align="flex-start">
                <PhotoSlot width={60} height={60} radius={11} tone={item.tone} icon={item.icon} />
                <Stack direction="column" gap={4} style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 14, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{item.name}</div>
                  <div style={{ fontSize: 11.5, color: "var(--fg-muted)", lineHeight: 1.4, fontWeight: 500 }}>
                    {item.meta}
                  </div>
                  <Stack direction="row" justify="space-between" align="center" style={{ marginTop: 6 }}>
                    <Stack direction="row" gap={0} align="center" style={{
                      padding: 3, borderRadius: 10, background: "var(--surface-2)",
                    }}>
                      <button style={{
                        width: 26, height: 26, borderRadius: 7,
                        background: "var(--surface)", color: "var(--fg)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}><Icon name="minus" size={12} strokeWidth={2.4} /></button>
                      <span style={{ padding: "0 9px", fontSize: 12.5, fontWeight: 700 }}>1</span>
                      <button style={{
                        width: 26, height: 26, borderRadius: 7,
                        background: "var(--surface)", color: "var(--fg)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}><Icon name="plus" size={12} strokeWidth={2.4} /></button>
                    </Stack>
                    <span style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>{item.price}</span>
                  </Stack>
                </Stack>
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Add more */}
      <div style={{ padding: "12px 22px 4px" }}>
        <button style={{
          width: "100%", padding: 13,
          borderRadius: 14, border: "1px dashed var(--primary)",
          background: "transparent",
          color: "var(--primary)",
          fontSize: 13, fontWeight: 600,
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        }}>
          <Icon name="plus" size={15} strokeWidth={2.2} />
          Adicionar mais itens
        </button>
      </div>

      {/* Coupon */}
      <div style={{ padding: "16px 22px 4px" }}>
        <div style={{ position: "relative" }}>
          <Icon name="ticket" size={17} strokeWidth={1.8} style={{
            position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
            color: "oklch(60% 0.13 80)",
          }} />
          <Input placeholder="Tem cupom? Aplique aqui" style={{ paddingLeft: 42, paddingRight: 80 }} />
          <button style={{
            position: "absolute", right: 5, top: "50%", transform: "translateY(-50%)",
            background: "var(--fg)", color: "var(--fg-on-primary)",
            padding: "7px 13px", borderRadius: 10,
            fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700,
            letterSpacing: "0.08em",
          }}>APLICAR</button>
        </div>
      </div>

      {/* Summary */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Resumo</div>
        <Card style={{
          padding: "16px 18px", background: "var(--surface-2)",
          borderColor: "transparent", borderRadius: 16,
        }}>
          {[
            { l: "Subtotal", v: "R$ 86,00" },
            { l: "Frete", v: "R$ 8,00" },
            { l: "Taxa de serviço", v: "R$ 3,00", info: true },
          ].map(r => (
            <Stack key={r.l} direction="row" justify="space-between" align="center" style={{ padding: "6px 0" }}>
              <Stack direction="row" gap={4} align="center">
                <span style={{ fontSize: 13, color: "var(--fg-muted)", fontWeight: 600 }}>{r.l}</span>
                {r.info && <Icon name="info" size={13} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />}
              </Stack>
              <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>{r.v}</span>
            </Stack>
          ))}
          <div style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />
          <Stack direction="row" justify="space-between" align="baseline" style={{ paddingTop: 4 }}>
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 15, fontWeight: 600,
              letterSpacing: "-0.02em", color: "var(--fg)",
            }}>Total</span>
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 26, fontWeight: 600,
              letterSpacing: "-0.03em", color: "var(--fg)",
              fontVariantNumeric: "tabular-nums",
            }}>R$ 97,00</span>
          </Stack>
        </Card>
      </div>

      {/* ETA */}
      <div style={{ padding: "14px 22px 0" }}>
        <Card style={{
          padding: "14px 16px",
          background: "var(--success-soft)",
          borderColor: "transparent",
          borderRadius: 14,
        }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 38, height: 38, borderRadius: 99,
              background: "var(--surface)", color: "var(--success-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="zap" size={18} strokeWidth={2} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--success-soft-fg)", fontWeight: 600,
              }}>Previsão de entrega</span>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 15, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Hoje, entre 10:06 e 10:16</span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* CTA */}
      <div style={{ padding: "16px 22px 24px" }}>
        <Button variant="primary" size="lg" block onClick={handleCheckout} disabled={cartBusy} leftIcon="shield-check" data-testid="cart-checkout" style={{ justifyContent: "space-between" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Icon name="shield-check" size={18} />
            Ir pra pagamento
          </span>
          <span style={{ fontWeight: 800 }}>R$ 97,00</span>
        </Button>
        {cartErr ? <p data-testid="cart-error" style={{ color: 'var(--danger)', fontSize: 13, margin: '8px 0 0' }}>{cartErr}</p> : null}
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CHECKOUT — payment
// ============================================================

export function ScreenCheckout({ onContinue, onBack }) {
  const [pay, setPay] = useStateCheckout("pix");
  const [tip, setTip] = useStateCheckout("5");
  const [coOrder, setCoOrder] = useOrdState(null);
  const [coTick, setCoTick] = useOrdState(false);
  useOrdEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    setCoTick(true);
    if (!id) return;
    getOrder(id).then((o) => { if (alive) setCoOrder(o); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const methods = [
    { id: "pix",   name: "PIX",            desc: "Confirmação instantânea · 0% taxa", icon: "logo-pix", tone: { bg: "var(--success-soft)", fg: "var(--success-soft-fg)" }, badge: "Recomendado" },
    { id: "card",  name: "Cartão",         desc: "Visa, Master, Amex · BR e internacional", icon: "credit-card", tone: { bg: "var(--accent-soft)", fg: "var(--accent-soft-fg)" } },
    { id: "apple", name: "Apple Pay",      desc: "Toque para pagar com Face ID", icon: "smartphone", tone: { bg: "var(--fg)", fg: "var(--fg-on-primary)" } },
    { id: "pp",    name: "PayPal",         desc: "Pague com sua conta PayPal", icon: "wallet", tone: { bg: "var(--warning-soft)", fg: "var(--warning-soft-fg)" } },
  ];

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader
        onBack={onBack}
        title="Pagamento"
        subtitle="Confirme e pague seu pedido"
      />

      {/* Step indicator */}
      <div style={{ padding: "0 22px 16px" }}>
        <Stack direction="row" gap={6}>
          <span style={{ flex: 1, height: 3, borderRadius: 99, background: "var(--success)" }} />
          <span style={{ flex: 1, height: 3, borderRadius: 99, background: "var(--success)" }} />
          <span style={{ flex: 1, height: 3, borderRadius: 99, background: "var(--primary)" }} />
        </Stack>
        {coTick && (
          <div data-testid="checkout-loaded" style={{ marginTop: 6 }}>
            {coOrder && (
              <span style={{ fontSize: 11.5, color: 'var(--fg-muted)', fontWeight: 500 }}>
                {coOrder.state === 'PAYMENT_PENDING' ? 'Aguardando pagamento' : coOrder.state}
                {coOrder.totalCents ? ` · R$ ${(coOrder.totalCents / 100).toFixed(2)}` : ''}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Section 1 — address */}
      <div style={{ padding: "10px 22px 20px", borderTop: "1px solid var(--border)" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 14 }}>
          <Stack direction="row" gap={9} align="center">
            <div style={{
              width: 22, height: 22, borderRadius: 99,
              background: "var(--fg)", color: "var(--fg-on-primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700,
            }}>1</div>
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 15, fontWeight: 600,
              letterSpacing: "-0.015em", color: "var(--fg)",
            }}>Entregar em</span>
          </Stack>
          <button style={{
            fontSize: 12, color: "var(--primary)", fontWeight: 600,
            display: "inline-flex", alignItems: "center", gap: 3,
          }}>
            Mudar <Icon name="edit" size={13} strokeWidth={2} />
          </button>
        </Stack>
        <Card style={{ padding: 14, background: "var(--surface-2)", borderColor: "transparent" }}>
          <Stack direction="row" gap={12} align="flex-start">
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: "var(--primary-soft)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="building" size={20} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <Stack direction="row" gap={6} align="center">
                <span style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 14, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                }}>Pousada do Mar · Qt 7</span>
                <Badge variant="solid">B2B</Badge>
              </Stack>
              <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 500 }}>
                Rua da Praia, 145 · Vila do Abraão
              </span>
              <span style={{ fontSize: 11.5, color: "var(--fg-subtle)", fontStyle: "italic", fontWeight: 500 }}>
                Entrega na recepção pra Mariana
              </span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Section 2 — payment */}
      <div style={{ padding: "10px 22px 20px", borderTop: "1px solid var(--border)" }}>
        <Stack direction="row" gap={9} align="center" style={{ marginBottom: 14 }}>
          <div style={{
            width: 22, height: 22, borderRadius: 99,
            background: "var(--fg)", color: "var(--fg-on-primary)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700,
          }}>2</div>
          <span style={{
            fontFamily: "var(--font-display)",
            fontSize: 15, fontWeight: 600,
            letterSpacing: "-0.015em", color: "var(--fg)",
          }}>Como pagar</span>
        </Stack>

        <Stack direction="column" gap={8}>
          {methods.map(m => {
            const isS = pay === m.id;
            return (
              <button key={m.id} onClick={() => setPay(m.id)} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "13px 14px", borderRadius: 14,
                border: `1px solid ${isS ? "var(--primary)" : "var(--border)"}`,
                background: isS ? "var(--primary-soft)" : "var(--surface)",
                textAlign: "left", width: "100%",
                transition: "all 140ms",
              }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 12,
                  background: m.tone.bg, color: m.tone.fg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name={m.icon} size={20} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={2} style={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" gap={6} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 14, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{m.name}</span>
                    {m.badge && <Badge variant="success">{m.badge}</Badge>}
                  </Stack>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{m.desc}</span>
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

      {/* Section 3 — tip */}
      <div style={{ padding: "10px 22px 20px", borderTop: "1px solid var(--border)" }}>
        <Stack direction="row" gap={9} align="center" style={{ marginBottom: 4 }}>
          <div style={{
            width: 22, height: 22, borderRadius: 99,
            background: "var(--fg)", color: "var(--fg-on-primary)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700,
          }}>3</div>
          <span style={{
            fontFamily: "var(--font-display)",
            fontSize: 15, fontWeight: 600,
            letterSpacing: "-0.015em", color: "var(--fg)",
          }}>Gorjeta pro Capitão</span>
        </Stack>
        <p style={{ fontSize: 12, color: "var(--fg-muted)", margin: "0 0 12px 31px", fontWeight: 500 }}>
          Vai 100% pra ele
        </p>
        <Stack direction="row" gap={8}>
          {[
            { id: "0",  pct: "Sem",   v: "R$ 0" },
            { id: "5",  pct: "5%",    v: "R$ 4,85" },
            { id: "10", pct: "10%",   v: "R$ 9,70" },
            { id: "x",  pct: "Outro", v: "R$ —" },
          ].map(t => {
            const isS = tip === t.id;
            return (
              <button key={t.id} onClick={() => setTip(t.id)} style={{
                flex: 1, padding: "12px 4px",
                borderRadius: 12,
                border: `1px solid ${isS ? "var(--primary)" : "var(--border)"}`,
                background: isS ? "var(--primary-soft)" : "var(--surface)",
                textAlign: "center",
                transition: "all 140ms",
              }}>
                <div style={{
                  fontFamily: "var(--font-mono)", fontSize: 10,
                  fontWeight: 600, letterSpacing: "0.08em",
                  color: isS ? "var(--primary)" : "var(--fg-muted)",
                  textTransform: "uppercase",
                }}>{t.pct}</div>
                <div style={{
                  fontSize: 13, fontWeight: 700,
                  color: isS ? "var(--primary)" : "var(--fg)",
                  marginTop: 2,
                  letterSpacing: "-0.01em",
                }}>{t.v}</div>
              </button>
            );
          })}
        </Stack>
      </div>

      {/* Summary */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "16px 18px",
          background: "var(--surface-2)",
          borderColor: "transparent",
          borderRadius: 16,
        }}>
          <Stack direction="row" justify="space-between" align="center" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 13, color: "var(--fg-muted)", fontWeight: 600 }}>Subtotal</span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 86,00</span>
          </Stack>
          <Stack direction="row" justify="space-between" align="center" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 13, color: "var(--fg-muted)", fontWeight: 600 }}>Frete + taxa</span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 11,00</span>
          </Stack>
          <Stack direction="row" justify="space-between" align="center" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 13, color: "var(--success-soft-fg)", fontWeight: 700 }}>Gorjeta (5%)</span>
            <span style={{ fontSize: 13, color: "var(--success-soft-fg)", fontWeight: 700 }}>+ R$ 4,85</span>
          </Stack>
          <div style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />
          <Stack direction="row" justify="space-between" align="baseline">
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 14, fontWeight: 600,
              letterSpacing: "-0.015em", color: "var(--fg)",
            }}>Total a pagar</span>
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 22, fontWeight: 600,
              letterSpacing: "-0.025em", color: "var(--fg)",
              fontVariantNumeric: "tabular-nums",
            }}>R$ 101,85</span>
          </Stack>
        </Card>
      </div>

      {/* CTA */}
      <div style={{ padding: "16px 22px 12px" }}>
        <Button variant="primary" size="lg" block leftIcon="lock" onClick={onContinue}>
          Confirmar pedido · R$ 101,85
        </Button>
      </div>

      <div style={{ padding: "0 22px 26px", display: "flex", justifyContent: "center", gap: 18 }}>
        {[
          { i: "shield-check", l: "Criptografado" },
          { i: "mail", l: "Recibo por email" },
        ].map(t => (
          <Stack key={t.l} direction="row" gap={5} align="center">
            <Icon name={t.i} size={13} strokeWidth={2} style={{ color: "var(--success)" }} />
            <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 600 }}>{t.l}</span>
          </Stack>
        ))}
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// SUCCESS — order confirmed
// ============================================================

export function ScreenSuccess({ onContinue, onBack }) {
  const [sucOrder, setSucOrder] = useOrdState(null);
  const [sucTick, setSucTick] = useOrdState(false);
  useOrdEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    setSucTick(true);
    if (!id) return;
    getOrder(id).then((o) => { if (alive) setSucOrder(o); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <PhoneFrame statusBarTone="light" scrollable>
      {/* Hero */}
      <div style={{
        marginTop: -50,
        background: "linear-gradient(170deg, oklch(48% 0.12 155) 0%, oklch(38% 0.1 160) 100%)",
        color: "oklch(98% 0.005 75)",
        padding: "70px 28px 36px",
        position: "relative",
        overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", inset: 0,
          background: "radial-gradient(600px 300px at 80% 20%, oklch(100% 0 0 / 0.08), transparent 60%)",
        }} />

        <div style={{ position: "relative", textAlign: "center" }}>
          <div style={{
            width: 88, height: 88, borderRadius: 99,
            background: "oklch(100% 0 0 / 0.18)",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 22px",
            position: "relative",
          }}>
            <div style={{
              width: 64, height: 64, borderRadius: 99,
              background: "oklch(100% 0 0)",
              color: "oklch(48% 0.12 155)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="check" size={36} strokeWidth={2.8} />
            </div>
          </div>

          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            opacity: 0.8, fontWeight: 600, marginBottom: 10,
          }}>
            Pedido #LV-A3X9K2
          </div>

          <h1 style={{
            fontFamily: "var(--font-display)",
            fontSize: 38, fontWeight: 600,
            letterSpacing: "-0.035em", lineHeight: 1,
            margin: "0 0 12px",
            fontStyle: "italic",
          }}>
            Foi!
          </h1>

          <p style={{
            fontSize: 14, opacity: 0.92, margin: 0,
            lineHeight: 1.5, fontWeight: 500,
            maxWidth: 280, marginLeft: "auto", marginRight: "auto",
          }}>
            PIX recebido. O Capitão Levô já tá<br/>rumando pra te buscar.
          </p>
        </div>
      </div>

      {/* ETA floating card */}
      <div style={{
        margin: "-30px 18px 0",
        background: "var(--surface)",
        borderRadius: 20,
        padding: "18px 20px",
        boxShadow: "var(--shadow-lg)",
        position: "relative",
        zIndex: 5,
      }}>
        <Stack direction="row" gap={14} align="center">
          <div style={{
            width: 54, height: 54, borderRadius: 14,
            background: "var(--primary-soft)",
            color: "var(--primary)",
            display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0,
          }}>
            <Icon name="zap" size={26} strokeWidth={2} />
          </div>
          <Stack direction="column" gap={3} style={{ flex: 1 }}>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.16em", textTransform: "uppercase",
              color: "var(--fg-subtle)", fontWeight: 600,
            }}>Previsão de entrega</span>
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 18, fontWeight: 600,
              letterSpacing: "-0.02em", color: "var(--fg)",
              lineHeight: 1.15,
            }}>Entre 10:06 e 10:16</span>
            <span style={{ fontSize: 12, color: "var(--success-soft-fg)", fontWeight: 700 }}>
              Aproximadamente 25 minutos
            </span>
          </Stack>
        </Stack>
      </div>

      {/* Timeline */}
      <div style={{ padding: "26px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 16,
        }}>Acompanhe</div>

        <div style={{ position: "relative", paddingLeft: 14 }}>
          <div style={{
            position: "absolute", left: 9, top: 14, bottom: 14,
            width: 2, background: "var(--border)",
          }} />
          {[
            { state: "done",   title: "Pagamento confirmado", sub: "9:41 · PIX via Asaas" },
            { state: "active", title: "Pizzaria preparando", sub: "Estimativa: 20 minutos" },
            { state: "todo",   title: "Capitão a caminho", sub: "Acompanhe no mapa em tempo real" },
            { state: "todo",   title: "Entregue", sub: "Use o código de 4 dígitos pra confirmar" },
          ].map((t, i) => {
            const bg = t.state === "done" ? "var(--success)" : t.state === "active" ? "var(--primary)" : "var(--surface-3)";
            return (
              <Stack key={i} direction="row" gap={14} align="flex-start" style={{ padding: "10px 0" }}>
                <div style={{
                  width: 20, height: 20, borderRadius: 99,
                  background: bg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "white",
                  position: "absolute", left: -1, marginLeft: 0,
                  border: "3px solid var(--surface)",
                  boxShadow: t.state === "active" ? "0 0 0 4px var(--primary-soft)" : "none",
                  flexShrink: 0,
                  zIndex: 1,
                }}>
                  {t.state === "done" && <Icon name="check" size={11} strokeWidth={3} />}
                  {t.state === "active" && <span style={{ width: 6, height: 6, background: "white", borderRadius: 99 }} />}
                </div>
                <Stack direction="column" gap={2} style={{ paddingLeft: 22, flex: 1 }}>
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 14, fontWeight: 600,
                    letterSpacing: "-0.015em",
                    color: t.state === "todo" ? "var(--fg-muted)" : "var(--fg)",
                  }}>{t.title}</span>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{t.sub}</span>
                </Stack>
              </Stack>
            );
          })}
        </div>
      </div>

      {/* Order summary */}
      <div style={{ padding: "22px 22px 0" }}>
        {sucTick && (
          <div data-testid="success-loaded" style={{ marginBottom: 8 }}>
            {sucOrder && sucOrder.deliveryCode && (
              <span style={{ fontSize: 12, color: 'var(--fg-muted)', fontWeight: 500 }}>
                Código de entrega: {sucOrder.deliveryCode}
              </span>
            )}
          </div>
        )}
        <Card style={{
          padding: "14px 18px",
          background: "var(--surface-2)",
          borderColor: "transparent",
          borderRadius: 16,
        }}>
          <Stack direction="row" gap={8} align="center" style={{
            paddingBottom: 10, marginBottom: 10,
            borderBottom: "1px solid var(--border)",
          }}>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.16em", textTransform: "uppercase",
              color: "var(--fg-subtle)", fontWeight: 600,
            }}>Pedido</span>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 13,
              fontWeight: 600, color: "var(--fg)", flex: 1,
              letterSpacing: "0.04em",
            }}>#LV-A3X9K2</span>
            <button style={{ color: "var(--primary)" }}>
              <Icon name="copy" size={16} strokeWidth={2} />
            </button>
          </Stack>
          <Stack direction="row" justify="space-between" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>
              2 itens · Pizzaria do Mar
            </span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 86,00</span>
          </Stack>
          <Stack direction="row" justify="space-between" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>
              Frete + taxa + gorjeta
            </span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 15,85</span>
          </Stack>
          <div style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />
          <Stack direction="row" justify="space-between" align="baseline">
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 14, fontWeight: 600,
              letterSpacing: "-0.015em", color: "var(--fg)",
            }}>Total pago</span>
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 18, fontWeight: 600,
              letterSpacing: "-0.025em", color: "var(--fg)",
              fontVariantNumeric: "tabular-nums",
            }}>R$ 101,85</span>
          </Stack>
        </Card>
      </div>

      {/* Actions */}
      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="primary" size="lg" block leftIcon="map-pin">
          Acompanhar no mapa
        </Button>
        <Button variant="outline" size="lg" block leftIcon="message-circle" onClick={onBack}>
          Falar com o Capitão
        </Button>
      </div>
    </PhoneFrame>
  );
}

// named exports are declared inline above
