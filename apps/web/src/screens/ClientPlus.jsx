import React from 'react';
import { useState as useStateClient } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Cliente extras
// ScreenClientProfile, ScreenAddresses, ScreenPayments,
// ScreenOrderHistory, ScreenSupport
// ============================================================


// CLIENT PROFILE
function ScreenClientProfile({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Conta" right={<IconButton icon="more" />} />

      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: 20, borderRadius: 22,
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent",
        }}>
          <Stack direction="row" gap={16} align="center">
            <div style={{
              width: 64, height: 64, borderRadius: 99,
              background: "var(--surface)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700,
              boxShadow: "var(--shadow-sm)",
            }}>MR</div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <h2 style={{
                fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 600,
                letterSpacing: "-0.025em", margin: 0, color: "var(--fg)",
              }}>Mariana Rodriguez</h2>
              <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 600 }}>mariana@email.com</span>
              <Stack direction="row" gap={6} style={{ marginTop: 4 }}>
                <Badge variant="success" leftIcon="building">Hóspede</Badge>
                <Badge variant="neutral">Pousada do Mar</Badge>
              </Stack>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Stats */}
      <div style={{ padding: "16px 22px 0" }}>
        <Stack direction="row" gap={8}>
          {[
            { l: "Pedidos", v: "12" },
            { l: "Economizou", v: "R$ 86", tone: "success" },
            { l: "Avaliação dada", v: "4,9" },
          ].map((s, i) => (
            <Card key={i} style={{ flex: 1, padding: 12, borderRadius: 14 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 4,
              }}>{s.l}</div>
              <div style={{
                fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 600,
                letterSpacing: "-0.025em", color: s.tone === "success" ? "var(--success-soft-fg)" : "var(--fg)",
                fontVariantNumeric: "tabular-nums",
              }}>{s.v}</div>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Menu list */}
      <div style={{ padding: "22px 22px 0" }}>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { i: "map-pin",     l: "Endereços salvos",  s: "2 endereços" },
            { i: "credit-card", l: "Métodos de pagamento", s: "PIX · cartão Visa final 4727" },
            { i: "ticket",      l: "Meus cupons",       s: "3 ativos" },
            { i: "heart",       l: "Favoritos",         s: "5 lugares" },
            { i: "bell",        l: "Notificações",      s: "Push, email" },
          ].map((r, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "14px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
              cursor: "pointer",
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: "var(--surface-2)", color: "var(--fg-muted)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <Icon name={r.i} size={17} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={1} style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
                <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{r.s}</span>
              </Stack>
              <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
            </Stack>
          ))}
        </Card>
      </div>

      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { i: "info", l: "Ajuda e suporte", s: "Central LEVÔ" },
            { i: "shield", l: "Privacidade",  s: "Dados, exclusão" },
            { i: "languages", l: "Idioma",    s: "Português · BR" },
            { i: "key", l: "Sair", s: "Encerrar sessão", danger: true },
          ].map((r, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "14px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: 9,
                background: r.danger ? "var(--danger-soft)" : "var(--surface-2)",
                color: r.danger ? "var(--danger)" : "var(--fg-muted)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon name={r.i} size={16} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: r.danger ? "var(--danger)" : "var(--fg)" }}>{r.l}</span>
                <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{r.s}</span>
              </Stack>
              <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
            </Stack>
          ))}
        </Card>
      </div>

      <div style={{ padding: "20px 22px 26px", textAlign: "center" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.16em", color: "var(--fg-subtle)", fontWeight: 500,
        }}>LEVÔ v1.2.0 · build 218</div>
      </div>
    </PhoneFrame>
  );
}

// ADDRESSES
function ScreenAddresses({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Endereços" right={<span style={{ fontSize: 12, color: "var(--primary)", fontWeight: 700 }}>+ Novo</span>} />

      <div style={{ padding: "12px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 12,
        }}>Atual · modo hóspede</div>

        <Card style={{
          padding: 16, borderRadius: 18,
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent",
          marginBottom: 16,
        }}>
          <Stack direction="row" gap={14} align="flex-start">
            <div style={{
              width: 48, height: 48, borderRadius: 14,
              background: "var(--surface)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="building" size={22} strokeWidth={1.6} />
            </div>
            <Stack direction="column" gap={4} style={{ flex: 1 }}>
              <Stack direction="row" gap={6} align="center">
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 600,
                  letterSpacing: "-0.02em", color: "var(--fg)",
                }}>Pousada do Mar · Qt 7</span>
                <Badge variant="solid">Padrão</Badge>
              </Stack>
              <span style={{ fontSize: 12.5, color: "var(--fg-muted)", lineHeight: 1.45, fontWeight: 500 }}>
                Rua da Praia, 145 · Vila do Abraão<br/>
                Ilha Grande, RJ · 23968-000
              </span>
              <span style={{ fontSize: 11, color: "var(--fg-subtle)", fontStyle: "italic", fontWeight: 500, marginTop: 4 }}>
                "Entrega na recepção pra Mariana"
              </span>
            </Stack>
            <IconButton icon="edit" />
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "0 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Outros endereços</div>

        <Stack direction="column" gap={10}>
          {[
            { l: "Casa", a: "Rua Voluntários, 220 · Botafogo, RJ", i: "home" },
            { l: "Trabalho", a: "Av. Atlântica, 1500 · 12º andar", i: "store" },
          ].map((ad, i) => (
            <Card key={i} interactive style={{ padding: 14, borderRadius: 14 }}>
              <Stack direction="row" gap={12} align="center">
                <div style={{
                  width: 40, height: 40, borderRadius: 11,
                  background: "var(--surface-2)", color: "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name={ad.i} size={18} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={2} style={{ flex: 1, minWidth: 0 }}>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{ad.l}</span>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500, lineHeight: 1.4 }}>{ad.a}</span>
                </Stack>
                <Icon name="more" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Add new */}
      <div style={{ padding: "20px 22px 26px" }}>
        <button style={{
          width: "100%", padding: 16, borderRadius: 14,
          background: "var(--surface)",
          border: "1px dashed var(--primary)",
          color: "var(--primary)",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          fontSize: 13.5, fontWeight: 700,
        }} onClick={onContinue}>
          <Icon name="plus" size={17} strokeWidth={2.2} />
          Adicionar novo endereço
        </button>
      </div>
    </PhoneFrame>
  );
}

// PAYMENTS
function ScreenPayments({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Pagamento" subtitle="Métodos salvos" />

      <div style={{ padding: "12px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Cartões salvos</div>

        {/* Stylized card */}
        <Card style={{
          padding: "20px 20px 18px",
          background: "linear-gradient(135deg, oklch(28% 0.05 280), oklch(20% 0.04 270))",
          color: "oklch(96% 0.01 75)",
          borderColor: "transparent",
          borderRadius: 18,
          position: "relative", overflow: "hidden",
          marginBottom: 10,
        }}>
          <div style={{
            position: "absolute", top: -30, right: -30,
            width: 180, height: 180, borderRadius: 99,
            background: "radial-gradient(circle, oklch(60% 0.165 38 / 0.4), transparent 70%)",
          }} />
          <div style={{ position: "relative" }}>
            <Stack direction="row" justify="space-between" align="flex-start" style={{ marginBottom: 28 }}>
              <Icon name="credit-card" size={22} strokeWidth={1.8} />
              <Badge variant="brand">Padrão</Badge>
            </Stack>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 17,
              letterSpacing: "0.18em", fontWeight: 600,
              marginBottom: 16,
            }}>•••• •••• •••• 4727</div>
            <Stack direction="row" justify="space-between">
              <Stack direction="column" gap={2}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9,
                  opacity: 0.55, letterSpacing: "0.16em", fontWeight: 600,
                  textTransform: "uppercase",
                }}>Titular</span>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Mariana Rodriguez</span>
              </Stack>
              <Stack direction="column" gap={2} align="flex-end">
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9,
                  opacity: 0.55, letterSpacing: "0.16em", fontWeight: 600,
                  textTransform: "uppercase",
                }}>Validade</span>
                <span style={{ fontSize: 13, fontWeight: 600, fontFamily: "var(--font-mono)" }}>09/27</span>
              </Stack>
            </Stack>
          </div>
        </Card>

        <Card style={{ padding: 14, borderRadius: 14 }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 40, height: 40, borderRadius: 11,
              background: "var(--surface-2)", color: "var(--fg-muted)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="credit-card" size={18} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Mastercard ••• 1234</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500, fontFamily: "var(--font-mono)" }}>03/26</span>
            </Stack>
            <Icon name="more" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Outros métodos</div>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { i: "logo-pix", l: "PIX", s: "Confirmação instantânea", tone: "success" },
            { i: "smartphone", l: "Apple Pay", s: "Touch ID · iPhone 15 Pro", tone: "dark" },
            { i: "wallet", l: "PayPal", s: "mariana@email.com" },
          ].map((r, i, arr) => {
            const toneBg = r.tone === "success" ? "var(--success-soft)" : r.tone === "dark" ? "var(--fg)" : "var(--surface-2)";
            const toneFg = r.tone === "success" ? "var(--success-soft-fg)" : r.tone === "dark" ? "var(--fg-on-primary)" : "var(--fg-muted)";
            return (
              <Stack key={i} direction="row" gap={12} align="center" style={{
                padding: "14px 16px",
                borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 11,
                  background: toneBg, color: toneFg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon name={r.i} size={18} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{r.l}</span>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{r.s}</span>
                </Stack>
                <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            );
          })}
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="outline" size="lg" block leftIcon="plus" onClick={onContinue}>
          Adicionar cartão
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ORDER HISTORY
function ScreenOrderHistory({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Pedidos" subtitle="12 pedidos · R$ 1.342 gastos" />

      <div style={{ padding: "0 22px", background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
        <Stack direction="row" gap={20}>
          {[
            { l: "Em andamento", c: 1, active: true },
            { l: "Concluídos", c: 10 },
            { l: "Cancelados", c: 1 },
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
                minWidth: 16, height: 16, padding: "0 5px", borderRadius: 99,
                background: t.active ? "var(--fg)" : "var(--surface-2)",
                color: t.active ? "var(--fg-on-primary)" : "var(--fg-muted)",
                fontSize: 9.5, fontWeight: 700,
                display: "inline-flex", alignItems: "center", justifyContent: "center",
              }}>{t.c}</span>
            </button>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "16px 22px 4px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 12,
          display: "flex", alignItems: "center", gap: 6,
        }}>
          <span style={{ width: 7, height: 7, borderRadius: 99, background: "var(--primary)", animation: "lvo-pulse 1.5s infinite" }} />
          Em andamento
        </div>
      </div>

      <div style={{ padding: "0 22px 4px" }}>
        <Card interactive onClick={onContinue} style={{
          padding: 14, borderRadius: 16,
          borderColor: "var(--primary)",
          background: "var(--primary-soft)",
        }}>
          <Stack direction="row" gap={12} align="center">
            <PhotoSlot width={48} height={48} radius={12} tone="warm" icon="pizza" />
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <Stack direction="row" gap={6} align="center">
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                }}>Pizzaria do Mar</span>
                <Badge variant="brand">Em rota · 8min</Badge>
              </Stack>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                #LV-A3X9K2 · 2 itens · R$ 101,85
              </span>
            </Stack>
            <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--primary)" }} />
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "20px 22px 4px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Concluídos</div>
      </div>

      <div style={{ padding: "0 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        {[
          { m: "Burger da Praia", d: "ontem · 19:42", t: "R$ 58,00", icon: "beef", tone: "amber", rated: 5 },
          { m: "Peixe da Ilha",   d: "13 mai · 13:08", t: "R$ 134,00", icon: "fish", tone: "ocean", rated: 4 },
          { m: "Mercado Caiçara · freeform", d: "11 mai · 16:20", t: "R$ 87,40", icon: "shopping-bag", tone: "warm", rated: 5 },
          { m: "Pizzaria do Mar", d: "08 mai · 20:15", t: "R$ 78,00", icon: "pizza", tone: "warm", rated: 5 },
        ].map((o, i) => (
          <Card key={i} interactive style={{ padding: 14, borderRadius: 14 }}>
            <Stack direction="row" gap={12} align="center">
              <PhotoSlot width={44} height={44} radius={11} tone={o.tone} icon={o.icon} />
              <Stack direction="column" gap={3} style={{ flex: 1, minWidth: 0 }}>
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                }}>{o.m}</span>
                <Stack direction="row" gap={8} align="center">
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{o.d}</span>
                  <Stack direction="row" gap={1}>
                    {[1,2,3,4,5].map(n => (
                      <Icon key={n} name="star-filled" size={9} style={{ color: n <= o.rated ? "oklch(72% 0.16 70)" : "oklch(90% 0.012 65)" }} />
                    ))}
                  </Stack>
                </Stack>
              </Stack>
              <Stack direction="column" gap={3} align="flex-end">
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                  fontVariantNumeric: "tabular-nums",
                }}>{o.t}</span>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9.5,
                  color: "var(--primary)", fontWeight: 700,
                  letterSpacing: "0.06em",
                }}>PEDIR DE NOVO</span>
              </Stack>
            </Stack>
          </Card>
        ))}
      </div>
    </PhoneFrame>
  );
}

// SUPPORT
function ScreenSupport({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Ajuda" subtitle="Central LEVÔ" />

      {/* Hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "20px 20px",
          background: "linear-gradient(135deg, var(--primary-soft), oklch(96% 0.025 60))",
          borderColor: "transparent", borderRadius: 20,
        }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            color: "var(--primary-soft-fg)", fontWeight: 600, marginBottom: 10,
          }}>Tô precisando de ajuda</div>
          <h2 style={{
            fontFamily: "var(--font-display)",
            fontSize: 26, fontWeight: 600,
            letterSpacing: "-0.025em", lineHeight: 1.1,
            margin: "0 0 16px", color: "var(--fg)",
          }}>
            <em style={{ fontStyle: "italic", color: "var(--primary)" }}>Tamo aqui</em><br/>
            pra resolver.
          </h2>
          <Button variant="primary" size="md" leftIcon="message-circle" onClick={onContinue}>
            Chat com suporte · 24/7
          </Button>
        </Card>
      </div>

      {/* Quick categories */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Sobre o que é?</div>
        <Stack direction="column" gap={8}>
          {[
            { i: "shopping-bag", l: "Problema com pedido em andamento", c: "Pedidos · agora" },
            { i: "credit-card",  l: "Cobrança ou pagamento",            c: "Financeiro" },
            { i: "navigation",   l: "Capitão e entrega",                c: "Operação" },
            { i: "ticket",       l: "Cupom ou promoção",                c: "Promoções" },
            { i: "shield",       l: "Privacidade e conta",              c: "Conta" },
          ].map((r, i) => (
            <Card key={i} interactive style={{ padding: 13, borderRadius: 13 }}>
              <Stack direction="row" gap={12} align="center">
                <div style={{
                  width: 38, height: 38, borderRadius: 11,
                  background: "var(--surface-2)", color: "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name={r.i} size={17} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9.5,
                    letterSpacing: "0.14em", textTransform: "uppercase",
                    color: "var(--fg-subtle)", fontWeight: 600,
                  }}>{r.c}</span>
                </Stack>
                <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      {/* FAQ */}
      <div style={{ padding: "22px 22px 26px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Perguntas frequentes</div>
        <Card style={{ padding: 0, borderRadius: 14 }}>
          {[
            "Como funciona o buffer de 20% do pedido livre?",
            "Quando recebo a devolução de cancelamento?",
            "Posso pedir de fora da Ilha Grande?",
            "Como aplicar um cupom?",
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

export { ScreenClientProfile, ScreenAddresses, ScreenPayments, ScreenOrderHistory, ScreenSupport };
