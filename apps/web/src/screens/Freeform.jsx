import React from 'react';
import { useState as useStateFreeform } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, Input, InputGroup, Textarea, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Freeform
// FreeformOrder, AwaitingCaptain, ChatCaptain
// ============================================================


// ============================================================
// FREEFORM — pedido livre
// ============================================================

function ScreenFreeform({ onContinue, onBack }) {
  const [photos, setPhotos] = useStateFreeform([true, false, false]);
  const [value, setValue] = useStateFreeform("85");

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader
        onBack={onBack}
        title="Pedido livre"
        subtitle="Capitão compra pra você"
        right={<IconButton icon="info" />}
      />

      {/* Intro card */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: 16,
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent",
          borderRadius: 18,
        }}>
          <Stack direction="row" gap={14} align="center">
            <div style={{
              width: 56, height: 56, borderRadius: 16,
              background: "var(--surface)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="sparkles" size={26} strokeWidth={1.6} />
            </div>
            <Stack direction="column" gap={3}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 15.5, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)",
              }}>Precisa de algo específico?</span>
              <span style={{ fontSize: 12, color: "var(--fg-muted)", lineHeight: 1.4, fontWeight: 500 }}>
                Um Capitão sai, compra, e traz pra você. Bom pra mercado, farmácia, peça que faltou.
              </span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* What you need */}
      <div style={{ padding: "22px 22px 0" }}>
        <InputGroup label="O que você precisa">
          <Textarea
            placeholder="Ex: 2 águas com gás, 1 protetor solar fator 50, 1 saco de gelo grande..."
            defaultValue="2 águas com gás, protetor solar Sundown fator 50 e 1 saco de gelo. Mercado Caiçara fica perto."
          />
        </InputGroup>
      </div>

      {/* Photos */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.16em", textTransform: "uppercase",
          color: "var(--fg-muted)", fontWeight: 500, marginBottom: 10,
          display: "flex", justifyContent: "space-between",
        }}>
          <span>Fotos · opcional</span>
          <span style={{ color: "var(--fg-subtle)" }}>até 3</span>
        </div>
        <Stack direction="row" gap={10}>
          {photos.map((filled, i) => (
            <button key={i} style={{
              flex: 1, aspectRatio: "1 / 1",
              borderRadius: 14,
              background: filled ? "linear-gradient(135deg, oklch(94% 0.04 55), oklch(88% 0.07 50))" : "var(--surface)",
              border: filled ? "1px solid transparent" : "1px dashed var(--border-strong)",
              color: filled ? "var(--primary)" : "var(--fg-muted)",
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: 4,
            }}>
              {filled ? (
                <Icon name="pizza" size={32} strokeWidth={1.4} style={{ opacity: 0.5 }} />
              ) : (
                <>
                  <Icon name="plus" size={20} strokeWidth={2} style={{ color: "var(--primary)" }} />
                  <span style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: "0.08em", fontWeight: 600 }}>FOTO</span>
                </>
              )}
            </button>
          ))}
        </Stack>
      </div>

      {/* Estimated value */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 10 }}>
          <span style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.16em", textTransform: "uppercase",
            color: "var(--fg-muted)", fontWeight: 500,
          }}>Valor estimado das compras</span>
          <Icon name="info" size={14} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
        </Stack>
        <Stack direction="row" gap={8} align="center">
          <span style={{
            padding: "14px 16px", borderRadius: 14,
            background: "var(--surface-2)",
            fontFamily: "var(--font-mono)", fontSize: 15, fontWeight: 700,
            color: "var(--fg)", flexShrink: 0,
          }}>R$</span>
          <Input value={value} onChange={e => setValue(e.target.value)} style={{
            flex: 1, fontSize: 22, fontWeight: 700,
            fontFamily: "var(--font-display)",
            letterSpacing: "-0.02em",
            fontVariantNumeric: "tabular-nums",
          }} />
        </Stack>
        <p style={{ fontSize: 11.5, color: "var(--fg-muted)", margin: "8px 0 0", fontWeight: 500, lineHeight: 1.45 }}>
          Buffer de 20% pra cobrir variações de preço. Se sobrar, volta pro seu cartão.
        </p>
      </div>

      {/* Where to pickup */}
      <div style={{ padding: "20px 22px 0" }}>
        <InputGroup label="Onde comprar · sugestão">
          <Stack direction="row" gap={10} align="center" style={{
            padding: "12px 14px", borderRadius: 14,
            border: "1px solid var(--border)",
            background: "var(--surface)",
          }}>
            <Icon name="map-pin" size={18} strokeWidth={2} style={{ color: "var(--primary)" }} />
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--fg)" }}>Mercado Caiçara</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>Rua Getúlio Vargas · 350m</span>
            </Stack>
            <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
        </InputGroup>
      </div>

      {/* Summary */}
      <div style={{ padding: "22px 22px 0" }}>
        <Card style={{
          padding: "14px 16px",
          background: "var(--surface-2)",
          borderColor: "transparent",
          borderRadius: 14,
        }}>
          <Stack direction="row" justify="space-between" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>Valor estimado</span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 85,00</span>
          </Stack>
          <Stack direction="row" justify="space-between" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>Buffer 20%</span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 17,00</span>
          </Stack>
          <Stack direction="row" justify="space-between" style={{ padding: "3px 0" }}>
            <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>Serviço do Capitão</span>
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 700 }}>R$ 18,00</span>
          </Stack>
          <div style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />
          <Stack direction="row" justify="space-between" align="baseline">
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 14, fontWeight: 600,
              letterSpacing: "-0.015em", color: "var(--fg)",
            }}>Pré-autorização</span>
            <span style={{
              fontFamily: "var(--font-display)",
              fontSize: 22, fontWeight: 600,
              letterSpacing: "-0.025em", color: "var(--fg)",
              fontVariantNumeric: "tabular-nums",
            }}>R$ 120,00</span>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "16px 22px 26px" }}>
        <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={onContinue}>
          Publicar pedido
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// AWAITING CAPTAIN
// ============================================================

function ScreenAwaiting({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Procurando Capitão" subtitle="Pedido #LV-FF8K2" />

      <div style={{ padding: "20px 22px 0" }}>
        <Card style={{
          padding: "32px 22px",
          background: "linear-gradient(180deg, var(--surface-2), var(--surface))",
          borderColor: "transparent",
          borderRadius: 22,
          textAlign: "center",
        }}>
          {/* Pulsing circles */}
          <div style={{
            position: "relative",
            width: 120, height: 120, margin: "0 auto 20px",
          }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                position: "absolute", inset: 0,
                borderRadius: 99,
                border: "2px solid var(--primary)",
                opacity: 0.15 - i * 0.04,
                transform: `scale(${1 + i * 0.18})`,
              }} />
            ))}
            <div style={{
              position: "absolute", inset: 16,
              borderRadius: 99,
              background: "var(--primary-soft)",
              color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="users" size={36} strokeWidth={1.6} />
            </div>
          </div>

          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            color: "var(--primary)", fontWeight: 600, marginBottom: 10,
          }}>
            Aguardando aceitação
          </div>

          <h2 style={{
            fontFamily: "var(--font-display)",
            fontSize: 26, fontWeight: 600,
            letterSpacing: "-0.025em", lineHeight: 1.1,
            margin: "0 0 8px", color: "var(--fg)",
          }}>
            <em style={{ fontStyle: "italic", color: "var(--primary)" }}>4 Capitãos</em><br/>foram notificados.
          </h2>

          <p style={{ fontSize: 13.5, color: "var(--fg-muted)", margin: 0, lineHeight: 1.5 }}>
            Geralmente alguém aceita em até 5 minutos. Você pode editar ou cancelar a qualquer momento.
          </p>
        </Card>
      </div>

      {/* Order summary card */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Seu pedido</div>

        <Card style={{ padding: 16, borderRadius: 16 }}>
          <p style={{ fontSize: 13.5, color: "var(--fg)", margin: "0 0 12px", lineHeight: 1.5, fontWeight: 500 }}>
            2 águas com gás, protetor solar Sundown fator 50 e 1 saco de gelo. Mercado Caiçara fica perto.
          </p>

          <Stack direction="row" gap={8} style={{ marginBottom: 12 }}>
            <PhotoSlot width={56} height={56} radius={11} tone="warm" icon="pizza" />
            <div style={{
              width: 56, height: 56, borderRadius: 11,
              border: "1px dashed var(--border-strong)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "var(--fg-subtle)",
            }}>
              <Icon name="plus" size={20} strokeWidth={1.8} />
            </div>
          </Stack>

          <div style={{ height: 1, background: "var(--border)", margin: "0 0 12px" }} />

          <Stack direction="row" justify="space-between" align="center">
            <Stack direction="column" gap={2}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Pré-autorização</span>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 18, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)",
                fontVariantNumeric: "tabular-nums",
              }}>R$ 120,00</span>
            </Stack>
            <Badge variant="primary" leftIcon="ticket">Mercado Caiçara</Badge>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="outline" size="lg" block leftIcon="edit">
          Editar pedido
        </Button>
        <Button variant="ghost" block onClick={onContinue} style={{ color: "var(--danger)" }}>
          Cancelar pedido
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CHAT — captain conversation
// ============================================================

function ScreenChat({ onContinue, onBack }) {
  const msgs = [
    { from: "captain", text: "Boa tarde Mariana! Acabei de chegar no mercado. Quer que eu pegue o gelo grande ou o pequeno?", time: "14:32" },
    { from: "me",      text: "Oi! O grande mesmo, pra balde 🙏", time: "14:33" },
    { from: "captain", text: "Fechou. Achei o Sundown fator 50, R$ 38. Pode?", time: "14:34" },
    { from: "captain", type: "photo", time: "14:34" },
    { from: "me",      text: "Pode sim, valeu!", time: "14:35" },
    { from: "captain", text: "Saindo do mercado. Tô em 7 min aí 🚲", time: "14:42" },
  ];

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      {/* Chat header */}
      <div style={{
        padding: "12px 18px 14px", background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
      }}>
        <Stack direction="row" gap={12} align="center">
          <IconButton icon="arrow-left" onClick={onBack} />
          <div style={{
            width: 42, height: 42, borderRadius: 99,
            background: "linear-gradient(135deg, oklch(85% 0.06 50), oklch(72% 0.16 42))",
            color: "white",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "var(--font-display)",
            fontSize: 15, fontWeight: 700,
          }}>JR</div>
          <Stack direction="column" gap={1} style={{ flex: 1 }}>
            <Stack direction="row" gap={5} align="center">
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 15, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)",
              }}>Capitão Joaquim</span>
              <Icon name="badge-check" size={13} strokeWidth={2} style={{ color: "var(--success)" }} />
            </Stack>
            <Stack direction="row" gap={5} align="center">
              <span style={{ width: 7, height: 7, borderRadius: 99, background: "var(--success)" }} />
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 600 }}>No mercado · ETA 7 min</span>
            </Stack>
          </Stack>
          <IconButton icon="phone" />
        </Stack>
      </div>

      {/* Order pill */}
      <div style={{ padding: "12px 18px 0" }}>
        <Card interactive style={{
          padding: "10px 14px",
          background: "var(--surface-2)",
          borderColor: "transparent",
          borderRadius: 12,
        }}>
          <Stack direction="row" gap={10} align="center">
            <div style={{
              width: 32, height: 32, borderRadius: 9,
              background: "var(--primary-soft)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="shopping-bag" size={16} strokeWidth={2} />
            </div>
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Pedido freeform</span>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--fg)" }}>
                #LV-FF8K2 · R$ 120,00
              </span>
            </Stack>
            <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
        </Card>
      </div>

      {/* Messages */}
      <div style={{ padding: "16px 18px", display: "flex", flexDirection: "column", gap: 8 }}>
        {msgs.map((m, i) => {
          const isMe = m.from === "me";
          if (m.type === "photo") {
            return (
              <div key={i} style={{ display: "flex", justifyContent: isMe ? "flex-end" : "flex-start" }}>
                <div style={{
                  maxWidth: "70%",
                  borderRadius: 18,
                  overflow: "hidden",
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                }}>
                  <div style={{
                    height: 140, width: 180,
                    background: "linear-gradient(135deg, oklch(88% 0.06 50), oklch(75% 0.13 45))",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "var(--primary)",
                  }}>
                    <Icon name="sparkles" size={28} strokeWidth={1.4} style={{ opacity: 0.6 }} />
                  </div>
                  <div style={{ padding: "6px 10px", fontSize: 10, color: "var(--fg-muted)", fontFamily: "var(--font-mono)" }}>
                    {m.time}
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div key={i} style={{
              display: "flex", justifyContent: isMe ? "flex-end" : "flex-start",
            }}>
              <div style={{
                maxWidth: "78%",
                padding: "10px 14px",
                borderRadius: 18,
                background: isMe ? "var(--primary)" : "var(--surface-2)",
                color: isMe ? "var(--fg-on-primary)" : "var(--fg)",
                fontSize: 13.5, lineHeight: 1.45, fontWeight: 500,
                borderBottomRightRadius: isMe ? 6 : 18,
                borderBottomLeftRadius: isMe ? 18 : 6,
              }}>
                {m.text}
                <div style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 9.5, marginTop: 4,
                  opacity: 0.6, fontWeight: 500,
                  textAlign: "right",
                }}>{m.time}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick replies */}
      <div style={{ padding: "0 18px 12px", display: "flex", gap: 6, overflowX: "auto" }} className="u-hide-scroll">
        {["👍 Beleza", "Pode trocar", "Cancela esse", "Tô na recepção"].map(q => (
          <button key={q} style={{
            flexShrink: 0,
            padding: "8px 13px", borderRadius: 99,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            fontSize: 12.5, fontWeight: 600,
            color: "var(--fg)",
            whiteSpace: "nowrap",
          }}>
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <div style={{
        padding: "10px 18px 22px",
        borderTop: "1px solid var(--border)",
        background: "var(--surface)",
      }}>
        <Stack direction="row" gap={8} align="center">
          <IconButton icon="plus" />
          <div style={{ flex: 1, position: "relative" }}>
            <Input placeholder="Mensagem…" style={{ paddingRight: 44 }} />
          </div>
          <button onClick={onContinue} style={{
            width: 44, height: 44, borderRadius: 99,
            background: "var(--primary)", color: "white",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 10px oklch(40% 0.14 38 / 0.3)",
          }}>
            <Icon name="arrow-up" size={18} strokeWidth={2.4} />
          </button>
        </Stack>
      </div>
    </PhoneFrame>
  );
}

export { ScreenFreeform, ScreenAwaiting, ScreenChat };
