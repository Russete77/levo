import React from 'react';
import { useState as useStateTrackPlus } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';
import { useState as useTpState, useEffect as useTpEffect } from 'react';
import { getOrder, cancelOrder } from '../lib/orders-api.js';

// ============================================================
// LEVÔ · Screens · Tracking extras
// ScreenOrderDetail, ScreenCancelOrder, ScreenFreeformOverflow
// ============================================================


// ORDER DETAIL — pedido em andamento expandido
export function ScreenOrderDetail({ onContinue, onBack }) {
  const [odOrder, setOdOrder] = useTpState(null);
  const [odErr, setOdErr] = useTpState('');
  const [odTick, setOdTick] = useTpState(false);
  useTpEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    setOdTick(true);
    if (!id) return;
    getOrder(id)
      .then((o) => { if (alive) setOdOrder(o); })
      .catch((e) => { if (alive) setOdErr(e && e.message ? e.message : 'Falha de conexão'); });
    return () => { alive = false; };
  }, []);

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Pedido #LV-A3X9K2" subtitle="Pizzaria do Mar · 09:41" right={<IconButton icon="more" />} />

      {/* Status hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: 18, borderRadius: 18,
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent",
        }}>
          <Stack direction="row" gap={14} align="center">
            <div style={{
              width: 54, height: 54, borderRadius: 16,
              background: "var(--primary)", color: "var(--fg-on-primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              animation: "lvo-pulse 2s infinite",
            }}>
              <Icon name="navigation" size={26} strokeWidth={2} />
            </div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--primary-soft-fg)", fontWeight: 600,
              }}>Capitão a caminho</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)", lineHeight: 1.1,
              }}>Chega em <span style={{ color: "var(--primary)" }}>8 min</span></span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Entrega prevista 10:06–10:16
              </span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Mini map preview */}
      <div style={{ padding: "14px 22px 0" }}>
        <Card interactive style={{
          padding: 0, borderRadius: 16, overflow: "hidden",
          height: 130, position: "relative",
        }}>
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(135deg, oklch(94% 0.025 195), oklch(88% 0.04 175))",
          }}>
            <svg width="100%" height="100%" viewBox="0 0 400 130" preserveAspectRatio="none" style={{ opacity: 0.4 }}>
              {[...Array(6)].map((_, i) => (
                <line key={i} x1="0" y1={i * 25} x2="400" y2={i * 25} stroke="oklch(36% 0.08 195)" strokeWidth="0.5" />
              ))}
              <path d="M 60,100 Q 160,40 280,70 T 360,30" stroke="var(--primary)" strokeWidth="3" fill="none" strokeLinecap="round" />
            </svg>
            <div style={{
              position: "absolute", top: 70, left: 200,
              width: 28, height: 28, borderRadius: 99,
              background: "var(--primary)",
              border: "3px solid white",
              boxShadow: "0 0 0 5px oklch(60% 0.165 38 / 0.2)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "white",
            }}>
              <Icon name="navigation" size={14} strokeWidth={2.4} />
            </div>
          </div>
          <div style={{
            position: "absolute", top: 12, right: 12,
            padding: "6px 11px", borderRadius: 99,
            background: "oklch(100% 0 0 / 0.95)",
            backdropFilter: "blur(8px)",
            fontSize: 11.5, fontWeight: 700,
            color: "var(--fg)",
            display: "flex", alignItems: "center", gap: 5,
            boxShadow: "var(--shadow-sm)",
          }}>
            Ver mapa <Icon name="arrow-right" size={12} strokeWidth={2.4} />
          </div>
        </Card>
      </div>

      {/* Items mini */}
      <div style={{ padding: "20px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Seu pedido · 2 itens</div>
          <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700 }}>Ver tudo</span>
        </Stack>
        <Card style={{ padding: 0, borderRadius: 14 }}>
          {[
            { qty: 1, name: "Margherita · Média", extras: "+ Mussarela", p: "R$ 44,00", icon: "pizza", tone: "warm" },
            { qty: 1, name: "Calabresa · Média",  extras: null,         p: "R$ 42,00", icon: "pizza", tone: "amber" },
          ].map((it, i, arr) => (
            <Stack key={i} direction="row" gap={11} align="center" style={{
              padding: "12px 14px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <PhotoSlot width={44} height={44} radius={11} tone={it.tone} icon={it.icon} />
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                }}>{it.qty}× {it.name}</span>
                {it.extras && <span style={{ fontSize: 11, color: "var(--success-soft-fg)", fontWeight: 600 }}>{it.extras}</span>}
              </Stack>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)", fontVariantNumeric: "tabular-nums" }}>{it.p}</span>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Captain mini */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{ padding: 12, borderRadius: 14 }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 42, height: 42, borderRadius: 99,
              background: "linear-gradient(135deg, oklch(85% 0.06 50), oklch(72% 0.16 42))",
              color: "white",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 700,
              flexShrink: 0,
            }}>JR</div>
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <Stack direction="row" gap={5} align="center">
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--fg)", fontFamily: "var(--font-display)", letterSpacing: "-0.015em" }}>
                  Joaquim R.
                </span>
                <Icon name="badge-check" size={13} strokeWidth={2} style={{ color: "var(--success)" }} />
              </Stack>
              <Stack direction="row" gap={5} align="center" style={{ color: "var(--fg-muted)" }}>
                <Icon name="star-filled" size={11} style={{ color: "oklch(72% 0.16 70)" }} />
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>4,93 · 312 entregas</span>
              </Stack>
            </Stack>
            <IconButton icon="message-circle" variant="solid" />
            <IconButton icon="phone" />
          </Stack>
        </Card>
      </div>

      {/* Actions */}
      <div style={{ padding: "20px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        {odTick && (
          <div data-testid="orderdetail-loaded">
            {odOrder && (
              <div style={{ fontSize: 12, color: 'var(--fg-muted)', fontWeight: 500, marginBottom: 6 }}>
                <span>{odOrder.state}</span>
                {Array.isArray(odOrder.items) && odOrder.items.map((it, i) => (
                  <div key={i} data-testid="orderdetail-item">
                    {(it.name || it.productId || 'item')} × {it.qty ?? it.quantity ?? 1}
                  </div>
                ))}
                {odOrder.deliveryCode && <span> · Código: {odOrder.deliveryCode}</span>}
              </div>
            )}
            {odErr ? <p data-testid="orderdetail-error" style={{ color: 'var(--danger)', fontSize: 12, margin: '0 0 6px' }}>{odErr}</p> : null}
          </div>
        )}
        <Button variant="outline" size="lg" block leftIcon="copy">Copiar código LV-A3X9K2</Button>
        <Button variant="ghost" block onClick={onContinue} style={{ color: "var(--danger)" }}>
          Cancelar pedido
        </Button>
      </div>
    </PhoneFrame>
  );
}

// CANCEL ORDER — confirm dialog as fullscreen
export function ScreenCancelOrder({ onContinue, onBack }) {
  const [coBusy, setCoBusy] = useTpState(false);
  const [coMsg, setCoMsg] = useTpState('');
  async function handleCancel() {
    setCoBusy(true); setCoMsg('');
    try {
      const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
      if (!id) throw new Error('Pedido não encontrado');
      await cancelOrder(id, 'Cancelado pelo cliente');
      onContinue();
    } catch (e) { setCoMsg(e && e.message ? e.message : 'Falha de conexão'); }
    finally { setCoBusy(false); }
  }

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Cancelar pedido" />

      {/* Warning hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "22px 20px",
          background: "var(--warning-soft)",
          borderColor: "transparent",
          borderRadius: 18,
        }}>
          <div style={{
            width: 60, height: 60, borderRadius: 18,
            background: "var(--surface)", color: "var(--warning-soft-fg)",
            display: "flex", alignItems: "center", justifyContent: "center",
            marginBottom: 16,
          }}>
            <Icon name="info" size={28} strokeWidth={1.8} />
          </div>
          <h2 style={{
            fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
            letterSpacing: "-0.025em", lineHeight: 1.1,
            margin: "0 0 8px", color: "var(--fg)",
          }}>
            Tem certeza?
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--warning-soft-fg)", margin: 0, lineHeight: 1.5, fontWeight: 500 }}>
            A pizza já saiu do forno. Cancelamento agora gera <strong style={{ color: "var(--fg)", fontWeight: 700 }}>R$ 12,00 de taxa</strong> pra cobrir custos do estabelecimento.
          </p>
        </Card>
      </div>

      {/* Refund details */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>O que vai acontecer</div>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { l: "Valor pago",       v: "R$ 101,85", c: "var(--fg)" },
            { l: "Taxa de cancelamento", v: "− R$ 12,00", c: "var(--danger)" },
            { l: "Você recebe de volta", v: "R$ 89,85", c: "var(--success-soft-fg)", bold: true },
          ].map((r, i, arr) => (
            <Stack key={r.l} direction="row" justify="space-between" align="center" style={{
              padding: "13px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <span style={{ fontSize: 13, color: "var(--fg-muted)", fontWeight: 600 }}>{r.l}</span>
              <span style={{
                fontSize: r.bold ? 16 : 13, fontWeight: r.bold ? 800 : 700, color: r.c,
                fontFamily: r.bold ? "var(--font-display)" : "inherit",
                letterSpacing: r.bold ? "-0.02em" : "0",
                fontVariantNumeric: "tabular-nums",
              }}>{r.v}</span>
            </Stack>
          ))}
        </Card>
        <p style={{ fontSize: 11.5, color: "var(--fg-subtle)", margin: "8px 0 0", lineHeight: 1.45, fontWeight: 500 }}>
          Devolução via PIX em até 1h útil. Cartão pode levar 7 dias.
        </p>
      </div>

      {/* Reason */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 10,
        }}>Por quê? · opcional</div>
        <Stack direction="row" gap={6} style={{ flexWrap: "wrap" }}>
          {["Demorou muito", "Errei o endereço", "Mudei de ideia", "Outro motivo"].map(r => (
            <button key={r} style={{
              padding: "8px 12px", borderRadius: 99,
              background: r === "Mudei de ideia" ? "var(--primary-soft)" : "var(--surface)",
              border: `1px solid ${r === "Mudei de ideia" ? "var(--primary)" : "var(--border)"}`,
              color: r === "Mudei de ideia" ? "var(--primary)" : "var(--fg-muted)",
              fontSize: 12.5, fontWeight: 700,
            }}>{r}</button>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "26px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        {coMsg ? <p data-testid="cancelorder-msg" style={{ color: 'var(--danger)', fontSize: 12, margin: 0 }}>{coMsg}</p> : null}
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="outline" size="lg" style={{ flex: 1 }} onClick={onBack}>
            Manter pedido
          </Button>
          <Button variant="primary" size="lg" leftIcon="x" data-testid="cancelorder-confirm" disabled={coBusy} style={{
            flex: 1.4,
            background: "var(--danger)", color: "white",
          }} onClick={handleCancel}>
            Cancelar mesmo assim
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

// FREEFORM OVERFLOW — buffer 20% estourou
function ScreenFreeformOverflow({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Buffer estourou" subtitle="#LV-FF8K2 · 14:48" />

      {/* Alert hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: 18, borderRadius: 18,
          background: "var(--warning-soft)",
          borderColor: "transparent",
        }}>
          <Stack direction="row" gap={14} align="flex-start">
            <div style={{
              width: 48, height: 48, borderRadius: 14,
              background: "var(--surface)", color: "var(--warning-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="info" size={22} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={5} style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--warning-soft-fg)", fontWeight: 600,
              }}>Preciso da sua autorização</div>
              <h2 style={{
                fontFamily: "var(--font-display)",
                fontSize: 20, fontWeight: 600,
                letterSpacing: "-0.02em", lineHeight: 1.15,
                margin: 0, color: "var(--fg)",
              }}>
                Estourei o buffer<br/>em <span style={{ color: "var(--danger)" }}>R$ 14,30</span>.
              </h2>
              <p style={{ fontSize: 12.5, color: "var(--warning-soft-fg)", margin: "4px 0 0", lineHeight: 1.45, fontWeight: 500 }}>
                O protetor solar subiu de preço. Joaquim mandou a foto, dá uma olhada.
              </p>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Receipt photo + items */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 10,
        }}>Comprovante do mercado</div>
        <Card style={{ padding: 14, borderRadius: 16 }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 14 }}>
            <PhotoSlot width={80} height={80} radius={12} tone="ocean" icon="sparkles" />
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Mercado Caiçara</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Cupom #C-72394 · 14:42
              </span>
              <Badge variant="warning" leftIcon="zap">Foto enviada</Badge>
            </Stack>
          </Stack>

          <div style={{ height: 1, background: "var(--border)", margin: "0 0 12px" }} />

          <Stack direction="column" gap={6}>
            {[
              { l: "2× Água com gás 500ml", v: "R$ 12,00" },
              { l: "1× Saco de gelo 3kg", v: "R$ 18,00" },
              { l: "1× Sundown FPS 50 200ml", v: "R$ 56,30", over: true },
            ].map((p, i) => (
              <Stack key={i} direction="row" justify="space-between">
                <span style={{ fontSize: 12, color: "var(--fg)", fontWeight: 500 }}>{p.l}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: p.over ? "var(--danger)" : "var(--fg)", fontVariantNumeric: "tabular-nums" }}>
                  {p.v}
                </span>
              </Stack>
            ))}
            <div style={{ height: 1, background: "var(--border)", margin: "4px 0" }} />
            <Stack direction="row" justify="space-between">
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)" }}>Total real</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700,
                color: "var(--fg)", letterSpacing: "-0.015em",
                fontVariantNumeric: "tabular-nums",
              }}>R$ 86,30</span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Adjusted summary */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "14px 16px",
          background: "var(--surface-2)",
          borderColor: "transparent",
          borderRadius: 14,
        }}>
          <Stack direction="row" justify="space-between" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>Pré-autorização inicial</span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 120,00</span>
          </Stack>
          <Stack direction="row" justify="space-between" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>Custo real das compras</span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 86,30</span>
          </Stack>
          <Stack direction="row" justify="space-between" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>Serviço Capitão</span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 18,00</span>
          </Stack>
          <Stack direction="row" justify="space-between" style={{ padding: "3px 0", color: "var(--danger)" }}>
            <span style={{ fontSize: 12.5, fontWeight: 700 }}>Cobrança extra</span>
            <span style={{ fontSize: 13, fontWeight: 800 }}>+ R$ 14,30</span>
          </Stack>
          <div style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />
          <Stack direction="row" justify="space-between" align="baseline">
            <span style={{
              fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
              letterSpacing: "-0.015em", color: "var(--fg)",
            }}>Novo total</span>
            <span style={{
              fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
              letterSpacing: "-0.025em", color: "var(--fg)",
              fontVariantNumeric: "tabular-nums",
            }}>R$ 118,60</span>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="primary" size="lg" block leftIcon="check" onClick={onContinue}>
          Autorizar · pagar R$ 14,30
        </Button>
        <Button variant="outline" size="lg" block leftIcon="message-circle">
          Conversar com o Capitão
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenFreeformOverflow };
