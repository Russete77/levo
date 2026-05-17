import React from 'react';
import { useState as useStateCaptainPlus } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, Input, InputGroup, PhoneFrame, ScreenHeader, Stack } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Capitão extras
// CaptainLogin, CaptainProfile, CaptainCashout
// ============================================================


// ============================================================
// CAPTAIN LOGIN
// ============================================================

function ScreenCaptainLogin({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
      </div>

      <div style={{ padding: "28px 28px 12px" }}>
        <Stack direction="row" gap={12} align="center" style={{ marginBottom: 28 }}>
          <div style={{
            fontFamily: "var(--font-display)",
            fontSize: 32, fontWeight: 700,
            letterSpacing: "-0.04em", lineHeight: 1,
            color: "var(--fg)",
          }}>
            LEV<em style={{ fontStyle: "normal", color: "var(--primary)" }}>Ô</em>
          </div>
          <Badge variant="primary" leftIcon="navigation">Capitão</Badge>
        </Stack>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 12,
        }}>
          Painel do Capitão
        </div>

        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: 34, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Boa rodada,<br/>
          <em style={{ fontStyle: "italic", color: "var(--primary)" }}>Capitão</em>.
        </h1>

        <p style={{ fontSize: 14.5, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px" }}>
          Entrega na ilha, recebe via PIX, define seu horário.
        </p>

        <Stack direction="column" gap={16}>
          <InputGroup label="CPF">
            <Input defaultValue="123.456.789-00" placeholder="000.000.000-00" />
          </InputGroup>
          <InputGroup label="Senha">
            <Input type="password" defaultValue="••••••••" placeholder="Sua senha" />
          </InputGroup>
        </Stack>

        <Stack direction="row" justify="flex-end" style={{ marginTop: 12, marginBottom: 22 }}>
          <span style={{ fontSize: 12.5, color: "var(--primary)", fontWeight: 700 }}>Esqueci a senha</span>
        </Stack>

        <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={onContinue}>
          Entrar
        </Button>

        {/* Become a captain CTA */}
        <Card style={{
          marginTop: 28, padding: 16,
          background: "linear-gradient(135deg, var(--surface-2), var(--surface))",
          borderRadius: 16,
        }}>
          <Stack direction="row" gap={14} align="center">
            <div style={{
              width: 48, height: 48, borderRadius: 14,
              background: "var(--primary-soft)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="sparkles" size={22} strokeWidth={1.6} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Quero ser Capitão</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Cadastro em 5 minutos · pago por entrega
              </span>
            </Stack>
            <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
        </Card>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CAPTAIN PROFILE — verification + badges
// ============================================================

function ScreenCaptainProfile({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Meu perfil" right={<IconButton icon="more" />} />

      {/* Hero */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "22px 20px",
          background: "linear-gradient(135deg, oklch(85% 0.06 50), oklch(72% 0.16 42))",
          color: "oklch(98% 0.005 75)",
          borderColor: "transparent",
          borderRadius: 22,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -40, right: -40,
            width: 180, height: 180, borderRadius: 99,
            background: "oklch(100% 0 0 / 0.1)",
          }} />
          <Stack direction="row" gap={16} align="center" style={{ position: "relative" }}>
            <div style={{
              width: 76, height: 76, borderRadius: 99,
              background: "oklch(100% 0 0)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)",
              fontSize: 28, fontWeight: 700,
              boxShadow: "0 8px 20px oklch(20% 0.02 60 / 0.2)",
            }}>JR</div>
            <Stack direction="column" gap={4}>
              <Stack direction="row" gap={6} align="center">
                <h2 style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 22, fontWeight: 600,
                  letterSpacing: "-0.025em", margin: 0,
                  lineHeight: 1,
                }}>Joaquim R.</h2>
                <Icon name="badge-check" size={18} strokeWidth={2} style={{ color: "oklch(98% 0.005 75)" }} />
              </Stack>
              <span style={{ fontSize: 11.5, opacity: 0.85, fontWeight: 500 }}>
                Capitão LEVÔ desde mar/2024
              </span>
              <Stack direction="row" gap={10} style={{ marginTop: 6 }}>
                <Stack direction="row" gap={3} align="center">
                  <Icon name="star-filled" size={13} style={{ color: "oklch(96% 0.06 80)" }} />
                  <span style={{ fontSize: 13, fontWeight: 700 }}>4,93</span>
                </Stack>
                <span style={{ opacity: 0.7 }}>·</span>
                <span style={{ fontSize: 13, fontWeight: 600, opacity: 0.92 }}>312 entregas</span>
              </Stack>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Badges */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Conquistas</div>
        <Stack direction="row" gap={8}>
          {[
            { icon: "trophy",  label: "Top 10%",    tone: "primary" },
            { icon: "zap",     label: "Rapidão",    tone: "success" },
            { icon: "shield",  label: "Confiável",  tone: "accent" },
          ].map(b => {
            const palette = {
              primary: { bg: "var(--primary-soft)", fg: "var(--primary-soft-fg)" },
              success: { bg: "var(--success-soft)", fg: "var(--success-soft-fg)" },
              accent:  { bg: "var(--accent-soft)",  fg: "var(--accent-soft-fg)" },
            }[b.tone];
            return (
              <Card key={b.label} style={{
                flex: 1, padding: "14px 10px",
                background: palette.bg,
                borderColor: "transparent",
                borderRadius: 14,
                textAlign: "center",
              }}>
                <Icon name={b.icon} size={22} strokeWidth={1.8} style={{ color: palette.fg, marginBottom: 6 }} />
                <div style={{
                  fontFamily: "var(--font-mono)", fontSize: 10,
                  letterSpacing: "0.08em",
                  color: palette.fg, fontWeight: 700,
                }}>{b.label}</div>
              </Card>
            );
          })}
        </Stack>
      </div>

      {/* Verification status */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Verificação</div>
          <Badge variant="success" leftIcon="check">Completa</Badge>
        </Stack>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { i: "user",       l: "Selfie de identificação",  s: "Atualizada · 03/2024" },
            { i: "credit-card",l: "CNH ou RG",                s: "Validado · 03/2024" },
            { i: "logo-pix",   l: "Chave PIX",                s: "CPF · 123.***.***-00" },
            { i: "wind",       l: "Veículo registrado",       s: "Bicicleta elétrica" },
          ].map((r, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "14px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: "var(--surface-2)", color: "var(--fg-muted)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <Icon name={r.i} size={17} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
                <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{r.s}</span>
              </Stack>
              <Icon name="badge-check" size={18} strokeWidth={2} style={{ color: "var(--success)" }} />
            </Stack>
          ))}
        </Card>
      </div>

      {/* Settings list */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Configurações</div>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { i: "bell",   l: "Notificações",     s: "Push, SMS, WhatsApp" },
            { i: "map",    l: "Zona de operação", s: "Vila do Abraão · 2km" },
            { i: "info",   l: "Ajuda e suporte",  s: "Central LEVÔ" },
            { i: "key",    l: "Sair",             s: "Encerrar sessão", danger: true },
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
                flexShrink: 0,
              }}>
                <Icon name={r.i} size={16} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <span style={{
                  fontSize: 13.5, fontWeight: 600,
                  color: r.danger ? "var(--danger)" : "var(--fg)",
                }}>{r.l}</span>
                <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{r.s}</span>
              </Stack>
              <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
            </Stack>
          ))}
        </Card>
      </div>

      <div style={{ height: 28 }} />
    </PhoneFrame>
  );
}

// ============================================================
// CAPTAIN CASHOUT — PIX success
// ============================================================

function ScreenCaptainCashout({ onContinue, onBack }) {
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
          background: "radial-gradient(500px 250px at 20% 10%, oklch(100% 0 0 / 0.1), transparent 60%)",
        }} />
        <div style={{ position: "relative", textAlign: "center" }}>
          <div style={{
            width: 80, height: 80, borderRadius: 22,
            background: "oklch(100% 0 0 / 0.18)",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 22px",
          }}>
            <Icon name="logo-pix" size={42} strokeWidth={1.8} />
          </div>

          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            opacity: 0.8, fontWeight: 600, marginBottom: 10,
          }}>
            PIX enviado · 14:23
          </div>

          <h1 style={{
            fontFamily: "var(--font-display)",
            fontSize: 36, fontWeight: 600,
            letterSpacing: "-0.035em", lineHeight: 1,
            margin: "0 0 10px",
            fontStyle: "italic",
          }}>
            Tá na sua conta.
          </h1>

          <p style={{ fontSize: 14, opacity: 0.9, margin: 0, lineHeight: 1.5, fontWeight: 500 }}>
            Confirmação instantânea via Asaas
          </p>
        </div>
      </div>

      {/* Big amount */}
      <div style={{
        margin: "-26px 18px 0",
        background: "var(--surface)",
        borderRadius: 20,
        padding: 20,
        boxShadow: "var(--shadow-lg)",
        position: "relative", zIndex: 5,
      }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.16em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 6,
        }}>Você sacou</div>
        <Stack direction="row" gap={6} align="baseline">
          <span style={{
            fontFamily: "var(--font-display)",
            fontSize: 44, fontWeight: 600,
            letterSpacing: "-0.04em", color: "var(--fg)",
            lineHeight: 1, fontVariantNumeric: "tabular-nums",
          }}>R$ 184,00</span>
        </Stack>
        <div style={{ height: 1, background: "var(--border)", margin: "16px 0" }} />
        <Stack direction="row" justify="space-between" align="center">
          <Stack direction="row" gap={10} align="center">
            <div style={{
              width: 36, height: 36, borderRadius: 99,
              background: "var(--primary-soft)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)",
              fontSize: 13, fontWeight: 700,
            }}>JR</div>
            <Stack direction="column" gap={1}>
              <span style={{ fontSize: 12.5, color: "var(--fg)", fontWeight: 700 }}>Joaquim Rodrigues</span>
              <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500, fontFamily: "var(--font-mono)" }}>CPF · 123.***.***-00</span>
            </Stack>
          </Stack>
          <Badge variant="success" leftIcon="check">Instantâneo</Badge>
        </Stack>
      </div>

      {/* Receipt info */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Comprovante</div>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { l: "ID da transação", v: "TXN-7K3M9P2X", mono: true },
            { l: "Banco destino",   v: "Nubank · Conta corrente" },
            { l: "Data e hora",     v: "16 mai 2026 · 14:23:08" },
            { l: "Taxa",            v: "R$ 0,00", success: true },
          ].map((r, i, arr) => (
            <Stack key={i} direction="row" justify="space-between" align="center" style={{
              padding: "12px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>{r.l}</span>
              <span style={{
                fontSize: 13, color: r.success ? "var(--success-soft-fg)" : "var(--fg)", fontWeight: 700,
                fontFamily: r.mono ? "var(--font-mono)" : "inherit",
                letterSpacing: r.mono ? "0.04em" : "0",
              }}>{r.v}</span>
            </Stack>
          ))}
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="outline" size="lg" block leftIcon="share">
          Compartilhar comprovante
        </Button>
        <Button variant="primary" size="lg" block onClick={onContinue}>
          Voltar aos pedidos
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenCaptainLogin, ScreenCaptainProfile, ScreenCaptainCashout };
