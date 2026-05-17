import React from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Trust & Safety B (P1)
// ScreenOrderRejected, ScreenCaptainCanceled, ScreenDeliveryProof,
// ScreenInvoice, ScreenPrivacyCenter
// ============================================================

// ORDER REJECTED — restaurante recusou
function ScreenOrderRejected({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Pedido recusado" />

      {/* Hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "24px 22px",
          background: "linear-gradient(135deg, var(--warning-soft), oklch(96% 0.04 80))",
          borderColor: "transparent", borderRadius: 22,
        }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 14 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 18,
              background: "var(--surface)", color: "var(--warning-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="x" size={28} strokeWidth={2.2} />
            </div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--warning-soft-fg)", fontWeight: 600,
              }}>Pizzaria do Mar recusou</div>
              <h2 style={{
                fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
                letterSpacing: "-0.025em", margin: 0, color: "var(--fg)", lineHeight: 1.1,
              }}>Não vai rolar dessa vez.</h2>
            </Stack>
          </Stack>
          <p style={{ fontSize: 12.5, color: "var(--fg-muted)", margin: "0 0 12px", lineHeight: 1.5, fontWeight: 500 }}>
            Motivo informado pela loja:
          </p>
          <Card style={{
            padding: "12px 14px",
            background: "var(--surface)", borderColor: "transparent",
            borderRadius: 12,
          }}>
            <p style={{
              fontSize: 13, color: "var(--fg)", margin: 0, fontStyle: "italic", lineHeight: 1.5, fontWeight: 500,
            }}>"Acabou a mussarela de búfala. Sem ingrediente principal, não conseguimos preparar a Margherita."</p>
          </Card>
        </Card>
      </div>

      {/* Refund auto */}
      <div style={{ padding: "20px 22px 0" }}>
        <Card style={{
          padding: 16,
          background: "var(--success-soft)", borderColor: "transparent",
          borderRadius: 16,
        }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: "var(--surface)", color: "var(--success-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="logo-pix" size={22} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>R$ 101,85 devolvidos</span>
              <span style={{ fontSize: 11.5, color: "var(--success-soft-fg)", fontWeight: 600 }}>
                PIX automático · cai em até 1h útil
              </span>
            </Stack>
            <Icon name="check" size={20} strokeWidth={2.4} style={{ color: "var(--success)" }} />
          </Stack>
        </Card>
      </div>

      {/* Alternatives */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Bora tentar outro lugar?</div>

        <Stack direction="column" gap={8}>
          {[
            { n: "Pizza da Vila",  c: "Italiana · 4,6 ★ · 28 min", icon: "pizza", tone: "warm" },
            { n: "Burger da Praia", c: "Hambúrguer · 4,9 ★ · 22 min", icon: "beef", tone: "amber", hot: true },
            { n: "Peixe da Ilha",   c: "Frutos do mar · 4,7 ★ · 35 min", icon: "fish", tone: "ocean" },
          ].map((s, i) => (
            <Card key={i} interactive style={{ padding: 12, borderRadius: 13 }}>
              <Stack direction="row" gap={11} align="center">
                <PhotoSlot width={48} height={48} radius={12} tone={s.tone} icon={s.icon} />
                <Stack direction="column" gap={2} style={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" gap={6} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{s.n}</span>
                    {s.hot && <Badge variant="primary" leftIcon="flame">Hot</Badge>}
                  </Stack>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{s.c}</span>
                </Stack>
                <Icon name="arrow-right" size={15} strokeWidth={2} style={{ color: "var(--primary)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="primary" size="lg" block onClick={onContinue}>
          Explorar opções
        </Button>
        <Button variant="ghost" block leftIcon="message-circle" style={{ color: "var(--fg-muted)" }}>
          Tem dúvida? Falar com suporte
        </Button>
      </div>
    </PhoneFrame>
  );
}

// CAPTAIN CANCELED — capitão cancelou meio do caminho
function ScreenCaptainCanceled({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Capitão cancelou" subtitle="#LV-A3X9K2 · 10:08" />

      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "20px 20px",
          background: "var(--surface-2)", borderColor: "transparent",
          borderRadius: 20,
        }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 14 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 99,
              background: "var(--surface)", color: "var(--fg-muted)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700,
              opacity: 0.7,
            }}>JR</div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--danger)", fontWeight: 600,
              }}>Joaquim cancelou</div>
              <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 500, lineHeight: 1.4 }}>
                "Pneu furado no caminho. Mil desculpas."
              </span>
            </Stack>
          </Stack>

          <div style={{
            padding: "10px 12px", borderRadius: 10,
            background: "var(--surface)",
            fontFamily: "var(--font-mono)", fontSize: 11,
            color: "var(--fg-muted)", fontWeight: 600,
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <span>Pedido seguro · sem custo extra</span>
            <Icon name="shield-check" size={14} strokeWidth={2.2} style={{ color: "var(--success)" }} />
          </div>
        </Card>
      </div>

      {/* Active reassignment */}
      <div style={{ padding: "20px 22px 0" }}>
        <Card style={{
          padding: "20px 20px",
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent", borderRadius: 20,
        }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 14 }}>
            {/* Pulsing icon */}
            <div style={{
              width: 60, height: 60, borderRadius: 99,
              background: "var(--surface)",
              color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              animation: "lvo-pulse 1.5s infinite",
              flexShrink: 0,
            }}>
              <Icon name="search" size={28} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={4} style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--primary-soft-fg)", fontWeight: 600,
              }}>Procurando novo Capitão</div>
              <h2 style={{
                fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 600,
                letterSpacing: "-0.02em", margin: 0, color: "var(--fg)", lineHeight: 1.15,
              }}>3 disponíveis na ilha agora</h2>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Estimativa: 4 min pra aceitar
              </span>
            </Stack>
          </Stack>

          <Card style={{
            padding: "10px 14px", borderRadius: 12,
            background: "var(--surface)", borderColor: "transparent",
          }}>
            <Stack direction="row" gap={11} align="center">
              <Icon name="info" size={15} strokeWidth={2} style={{ color: "var(--primary)" }} />
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", lineHeight: 1.4, fontWeight: 500 }}>
                A pizza tá guardada quentinha na Pizzaria do Mar.
              </span>
            </Stack>
          </Card>
        </Card>
      </div>

      {/* Compensation */}
      <div style={{ padding: "20px 22px 0" }}>
        <Card style={{
          padding: 14, borderRadius: 14,
        }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: "var(--success-soft)", color: "var(--success-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="ticket" size={20} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>R$ 15 de cortesia</span>
              <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>
                Aplicado automaticamente no próximo pedido
              </span>
            </Stack>
            <Icon name="check" size={16} strokeWidth={2.4} style={{ color: "var(--success)" }} />
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="outline" size="lg" block leftIcon="message-circle">
          Falar com suporte
        </Button>
        <Button variant="ghost" block onClick={onContinue} style={{ color: "var(--danger)" }}>
          Cancelar e devolver pagamento
        </Button>
      </div>
    </PhoneFrame>
  );
}

// DELIVERY PROOF — captain confirms delivery with photo
function ScreenDeliveryProof({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Comprovar entrega" subtitle="#LV-A3X9K2 · Qt 7" />

      {/* Customer */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{ padding: 12, borderRadius: 14 }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 42, height: 42, borderRadius: 99,
              background: "var(--surface-2)", color: "var(--fg-muted)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 700,
            }}>MR</div>
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Mariana Rodriguez</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Pousada do Mar · Qt 7
              </span>
            </Stack>
            <IconButton icon="phone" />
          </Stack>
        </Card>
      </div>

      {/* Option 1: Code */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 12,
        }}>Modo recomendado · 4 dígitos</div>

        <Card style={{
          padding: "20px 20px", borderRadius: 18,
          borderColor: "var(--primary)", background: "var(--primary-soft)",
        }}>
          <span style={{ fontSize: 12.5, color: "var(--fg-muted)", lineHeight: 1.4, fontWeight: 500, display: "block", marginBottom: 14 }}>
            Pede pra Mariana ler o código que tá na tela dela:
          </span>
          <Stack direction="row" gap={8} justify="center">
            {[" ", " ", " ", " "].map((d, i) => (
              <div key={i} style={{
                width: 50, height: 60,
                borderRadius: 12,
                border: `2px solid ${i === 0 ? "var(--primary)" : "var(--border)"}`,
                background: "var(--surface)",
                boxShadow: i === 0 ? "0 0 0 4px var(--primary-soft)" : "none",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "var(--font-display)",
                fontSize: 24, fontWeight: 600,
                color: "var(--fg)",
              }}>{d}</div>
            ))}
          </Stack>
          <p style={{
            textAlign: "center", fontSize: 11, color: "var(--fg-muted)", fontWeight: 500,
            marginTop: 12, marginBottom: 0,
          }}>Digite os 4 dígitos que ela falar</p>
        </Card>
      </div>

      {/* Option 2: Photo proof */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 10,
        }}>OU · cliente não tá disponível</div>

        <Card interactive style={{ padding: 14, borderRadius: 14 }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: "var(--surface-2)", color: "var(--fg-muted)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="plus" size={20} strokeWidth={2} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Foto da entrega na porta</span>
              <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>
                Comprovante alternativo · cliente precisa autorizar antes
              </span>
            </Stack>
            <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
        </Card>
      </div>

      {/* Tips */}
      <div style={{ padding: "16px 22px 0" }}>
        <Stack direction="column" gap={6}>
          {[
            "Cliente não atende? Deixa na recepção da pousada.",
            "Entregou pra outra pessoa? Anota o nome no campo extra.",
          ].map((t, i) => (
            <Stack key={i} direction="row" gap={8} align="flex-start">
              <Icon name="info" size={13} strokeWidth={2} style={{ color: "var(--fg-subtle)", flexShrink: 0, marginTop: 2 }} />
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", lineHeight: 1.4, fontWeight: 500 }}>{t}</span>
            </Stack>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="check" onClick={onContinue}>
          Confirmar entrega
        </Button>
      </div>
    </PhoneFrame>
  );
}

// INVOICE — NF-e management for partner
function ScreenInvoice({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Notas fiscais" subtitle="Pizzaria do Mar · maio" right={<IconButton icon="copy" />} />

      {/* Hero metric */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "20px 20px",
          background: "var(--fg)", color: "var(--fg-on-primary)",
          borderColor: "transparent", borderRadius: 20,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -30, right: -30,
            width: 180, height: 180, borderRadius: 99,
            background: "radial-gradient(circle, oklch(60% 0.165 38 / 0.35), transparent 70%)",
          }} />
          <div style={{ position: "relative" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.2em", textTransform: "uppercase",
              opacity: 0.6, fontWeight: 600, marginBottom: 8,
            }}>NF-es emitidas · maio</div>
            <Stack direction="row" gap={10} align="baseline" style={{ marginBottom: 14 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 38, fontWeight: 600,
                letterSpacing: "-0.04em", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>437</span>
              <span style={{ fontSize: 13, opacity: 0.7, fontWeight: 500 }}>
                · R$ 24.180,00 base
              </span>
            </Stack>
            <Stack direction="row" gap={14}>
              <Stack direction="column" gap={2}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, opacity: 0.55, letterSpacing: "0.14em", fontWeight: 600 }}>ISS retido</span>
                <span style={{ fontSize: 13.5, fontWeight: 700 }}>R$ 484</span>
              </Stack>
              <Stack direction="column" gap={2}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, opacity: 0.55, letterSpacing: "0.14em", fontWeight: 600 }}>Status SEFAZ</span>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: "oklch(80% 0.18 155)" }}>100% OK</span>
              </Stack>
            </Stack>
          </div>
        </Card>
      </div>

      {/* Filter */}
      <div style={{ padding: "16px 22px 0", display: "flex", gap: 8 }}>
        <Stack direction="row" gap={6} style={{ flex: 1, overflowX: "auto" }} className="u-hide-scroll">
          {["Todas", "Autorizadas", "Pendentes", "Canceladas"].map((t, i) => (
            <button key={t} style={{
              flexShrink: 0,
              padding: "7px 12px", borderRadius: 99,
              background: i === 0 ? "var(--fg)" : "var(--surface)",
              color: i === 0 ? "var(--fg-on-primary)" : "var(--fg-muted)",
              border: `1px solid ${i === 0 ? "var(--fg)" : "var(--border)"}`,
              fontSize: 12, fontWeight: 700,
              whiteSpace: "nowrap",
            }}>{t}</button>
          ))}
        </Stack>
      </div>

      {/* NF list */}
      <div style={{ padding: "16px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Últimas emitidas</div>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { num: "00437", id: "LV-A3X9K2", v: "R$ 101,85", date: "16 mai · 10:14", state: "ok" },
            { num: "00436", id: "LV-A3W7L1", v: "R$ 58,00",  date: "16 mai · 09:48", state: "ok" },
            { num: "00435", id: "LV-A3V2M8", v: "R$ 124,00", date: "15 mai · 21:08", state: "ok" },
            { num: "00434", id: "LV-A3T9N4", v: "R$ 67,00",  date: "15 mai · 19:42", state: "pending" },
          ].map((nf, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "13px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 11,
                background: nf.state === "ok" ? "var(--success-soft)" : "var(--warning-soft)",
                color: nf.state === "ok" ? "var(--success-soft-fg)" : "var(--warning-soft-fg)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <Icon name={nf.state === "ok" ? "badge-check" : "clock"} size={17} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={1} style={{ flex: 1, minWidth: 0 }}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 12,
                  color: "var(--fg)", fontWeight: 700,
                  letterSpacing: "0.04em",
                }}>NFe {nf.num}</span>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 10,
                  color: "var(--fg-subtle)", fontWeight: 600,
                }}>#{nf.id} · {nf.date}</span>
              </Stack>
              <Stack direction="column" gap={2} align="flex-end">
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                  fontVariantNumeric: "tabular-nums",
                }}>{nf.v}</span>
                <Icon name="copy" size={14} strokeWidth={2} style={{ color: "var(--primary)" }} />
              </Stack>
            </Stack>
          ))}
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="primary" size="lg" block leftIcon="copy" onClick={onContinue}>
          Baixar XML do mês
        </Button>
        <Button variant="outline" size="lg" block leftIcon="mail">
          Enviar pro contador
        </Button>
      </div>
    </PhoneFrame>
  );
}

// PRIVACY CENTER — LGPD
function ScreenPrivacyCenter({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Privacidade" subtitle="Centro LGPD · controle total" />

      {/* Hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: 18, borderRadius: 18,
          background: "linear-gradient(135deg, var(--accent-soft), oklch(96% 0.015 195))",
          borderColor: "transparent",
        }}>
          <Stack direction="row" gap={14} align="center">
            <div style={{
              width: 52, height: 52, borderRadius: 16,
              background: "var(--surface)", color: "var(--accent-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="shield" size={26} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--accent-soft-fg)", fontWeight: 600,
              }}>Seus dados, suas regras</div>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 600,
                letterSpacing: "-0.02em", color: "var(--fg)", lineHeight: 1.2,
              }}>Em conformidade com LGPD</span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Consents */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Consentimentos ativos</div>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { l: "Pedidos e entrega",  s: "Obrigatório pra funcionar", on: true, locked: true },
            { l: "Localização precisa", s: "Pra mostrar lugares perto", on: true },
            { l: "Notificações push", s: "Pedidos, promos, capitão", on: true },
            { l: "Analytics anônimos", s: "Melhorar o app", on: true },
            { l: "Marketing personalizado", s: "Recomendações + ofertas", on: false },
            { l: "Compartilhar com pousada", s: "Histórico anônimo agregado", on: true },
          ].map((c, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "13px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <Stack direction="column" gap={1} style={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" gap={5} align="center">
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{c.l}</span>
                  {c.locked && <Icon name="lock" size={10} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />}
                </Stack>
                <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{c.s}</span>
              </Stack>
              <div style={{
                width: 36, height: 22, borderRadius: 99,
                background: c.on ? "var(--success)" : "var(--surface-3)",
                position: "relative", flexShrink: 0,
                opacity: c.locked ? 0.5 : 1,
              }}>
                <div style={{
                  position: "absolute", top: 2,
                  left: c.on ? 16 : 2,
                  width: 18, height: 18, borderRadius: 99,
                  background: "white", boxShadow: "var(--shadow-xs)",
                }} />
              </div>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Data rights */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Seus direitos · LGPD Art. 18</div>

        <Stack direction="column" gap={8}>
          {[
            { i: "copy", l: "Exportar todos os meus dados", s: "Receba um ZIP em até 15 dias" },
            { i: "edit", l: "Corrigir informações",         s: "Nome, email, endereços" },
            { i: "info", l: "Saber com quem compartilhamos", s: "Lista de processadores" },
            { i: "x",    l: "Apagar minha conta",            s: "Anonimização em até 30 dias", danger: true },
          ].map(a => (
            <Card key={a.l} interactive style={{ padding: 13, borderRadius: 13 }}>
              <Stack direction="row" gap={12} align="center">
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: a.danger ? "var(--danger-soft)" : "var(--surface-2)",
                  color: a.danger ? "var(--danger)" : "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon name={a.i} size={16} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{
                    fontSize: 13, fontWeight: 600,
                    color: a.danger ? "var(--danger)" : "var(--fg)",
                  }}>{a.l}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{a.s}</span>
                </Stack>
                <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      {/* DPO contact */}
      <div style={{ padding: "22px 22px 26px" }}>
        <Card style={{
          padding: 14, borderRadius: 14,
          background: "var(--surface-2)", borderColor: "transparent",
        }}>
          <Stack direction="row" gap={11} align="center">
            <Icon name="mail" size={17} strokeWidth={2} style={{ color: "var(--fg-muted)" }} />
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-muted)", fontWeight: 600,
              }}>Encarregado de dados (DPO)</span>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 12,
                color: "var(--fg)", fontWeight: 600,
              }}>dpo@levo.app</span>
            </Stack>
            <button onClick={onContinue} style={{
              padding: "6px 11px", borderRadius: 8,
              background: "var(--fg)", color: "var(--fg-on-primary)",
              fontFamily: "var(--font-mono)", fontSize: 9.5,
              fontWeight: 700, letterSpacing: "0.06em",
            }}>CONTATAR</button>
          </Stack>
        </Card>
      </div>
    </PhoneFrame>
  );
}

export { ScreenOrderRejected, ScreenCaptainCanceled, ScreenDeliveryProof, ScreenInvoice, ScreenPrivacyCenter };
