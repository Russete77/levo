import React from 'react';
import { useState as useStateB2BPlus } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, Input, InputGroup, PhoneFrame, ScreenHeader, Stack } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Pousada B2B extras
// B2BLogin, B2BReport
// ============================================================


// ============================================================
// B2B LOGIN
// ============================================================

function ScreenB2BLogin({ onContinue, onBack }) {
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
          <Badge variant="success" leftIcon="building">Pousadas</Badge>
        </Stack>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--success)", fontWeight: 600, marginBottom: 12,
        }}>
          Programa de parceria B2B
        </div>

        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: 34, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Seus hóspedes,<br/>
          <em style={{ fontStyle: "italic", color: "var(--success)" }}>sua receita</em>.
        </h1>

        <p style={{ fontSize: 14.5, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px" }}>
          QR Code no quarto, hóspede pede direto no app, você ganha 3% de tudo.
        </p>

        <Stack direction="column" gap={16}>
          <InputGroup label="Email da pousada">
            <Input defaultValue="reservas@pousadadomar.com.br" placeholder="seu-email@dominio.com" />
          </InputGroup>
          <InputGroup label="Senha">
            <Input type="password" defaultValue="••••••••••" placeholder="Sua senha" />
          </InputGroup>
        </Stack>

        <div style={{ marginTop: 18, marginBottom: 22 }}>
          <span style={{ fontSize: 12.5, color: "var(--primary)", fontWeight: 700 }}>Esqueci a senha</span>
        </div>

        <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={onContinue}>
          Acessar painel
        </Button>

        {/* How it works */}
        <div style={{ marginTop: 32 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
            marginBottom: 14,
          }}>Como funciona</div>

          <Stack direction="column" gap={10}>
            {[
              { n: "01", i: "qr-code",  l: "Você imprime o QR LEVÔ e cola nos quartos." },
              { n: "02", i: "smartphone", l: "Hóspede escaneia, abre o app no modo hóspede." },
              { n: "03", i: "shopping-bag", l: "Pede comida, mercado, farmácia, qualquer coisa." },
              { n: "04", i: "logo-pix", l: "Você recebe 3% do bruto, todo mês via PIX." },
            ].map(step => (
              <Stack key={step.n} direction="row" gap={12} align="center">
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 11,
                  fontWeight: 700, color: "var(--success-soft-fg)",
                  width: 20,
                  letterSpacing: "0.06em",
                }}>{step.n}</span>
                <div style={{
                  width: 32, height: 32, borderRadius: 9,
                  background: "var(--success-soft)", color: "var(--success-soft-fg)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name={step.i} size={16} strokeWidth={1.8} />
                </div>
                <span style={{ flex: 1, fontSize: 13, color: "var(--fg-muted)", lineHeight: 1.4, fontWeight: 500 }}>
                  {step.l}
                </span>
              </Stack>
            ))}
          </Stack>
        </div>

        <Card style={{
          marginTop: 24, padding: 14,
          background: "var(--success-soft)",
          borderColor: "transparent",
          borderRadius: 14,
        }}>
          <Stack direction="row" gap={12} align="center">
            <Icon name="sparkles" size={20} strokeWidth={1.8} style={{ color: "var(--success-soft-fg)", flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 12.5, color: "var(--success-soft-fg)", lineHeight: 1.4, fontWeight: 600 }}>
              <strong style={{ fontWeight: 800, color: "var(--fg)" }}>É grátis.</strong> Sem mensalidade, sem fidelidade.
            </span>
          </Stack>
        </Card>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// B2B REPORT — financial / guest analytics
// ============================================================

function ScreenB2BReport({ onContinue, onBack }) {
  const [period, setPeriod] = useStateB2BPlus("mes");

  // Line chart data: daily commission for 16 days
  const data = [12, 18, 22, 15, 28, 35, 42, 38, 45, 52, 48, 41, 58, 62, 68, 72];
  const max = Math.max(...data);
  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * 300,
    y: 100 - (v / max) * 100,
  }));
  const path = points.map((p, i) => (i === 0 ? `M ${p.x},${p.y}` : `L ${p.x},${p.y}`)).join(" ");
  const areaPath = `${path} L 300,100 L 0,100 Z`;

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Relatório" subtitle="Pousada do Mar · Maio 2026" right={<IconButton icon="copy" />} />

      {/* Period selector */}
      <div style={{ padding: "12px 22px 0" }}>
        <Stack direction="row" gap={0} style={{
          padding: 4, background: "var(--surface-2)", borderRadius: 12,
        }}>
          {[
            { id: "semana", l: "Semana" },
            { id: "mes",    l: "Mês" },
            { id: "ano",    l: "Ano" },
          ].map(t => {
            const isA = period === t.id;
            return (
              <button key={t.id} onClick={() => setPeriod(t.id)} style={{
                flex: 1, padding: "10px",
                fontSize: 13, fontWeight: 600,
                borderRadius: 9,
                background: isA ? "var(--surface)" : "transparent",
                color: isA ? "var(--fg)" : "var(--fg-muted)",
                boxShadow: isA ? "var(--shadow-xs)" : "none",
              }}>{t.l}</button>
            );
          })}
        </Stack>
      </div>

      {/* Big revenue card */}
      <div style={{ padding: "20px 22px 0" }}>
        <Card style={{
          padding: "22px 22px",
          background: "var(--fg)",
          color: "var(--fg-on-primary)",
          borderColor: "transparent",
          borderRadius: 20,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -30, right: -30,
            width: 180, height: 180, borderRadius: 99,
            background: "radial-gradient(circle, oklch(54% 0.135 155 / 0.4), transparent 70%)",
          }} />
          <div style={{ position: "relative" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.2em", textTransform: "uppercase",
              opacity: 0.6, fontWeight: 600, marginBottom: 10,
            }}>Sua comissão · 3% bruto</div>
            <Stack direction="row" gap={10} align="baseline" style={{ marginBottom: 16 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 48, fontWeight: 600,
                letterSpacing: "-0.04em", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>R$ 312</span>
              <Badge variant="success" leftIcon="arrow-up">+ 42%</Badge>
            </Stack>

            {/* Mini chart */}
            <svg width="100%" height="80" viewBox="0 0 300 100" preserveAspectRatio="none" style={{ marginBottom: 14 }}>
              <defs>
                <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="oklch(60% 0.165 38)" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="oklch(60% 0.165 38)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={areaPath} fill="url(#area)" />
              <path d={path} fill="none" stroke="oklch(80% 0.165 38)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={points[points.length - 1].x} cy={points[points.length - 1].y} r="4" fill="oklch(80% 0.165 38)" />
              <circle cx={points[points.length - 1].x} cy={points[points.length - 1].y} r="8" fill="oklch(80% 0.165 38)" opacity="0.2" />
            </svg>

            <Stack direction="row" gap={14}>
              <Stack direction="column" gap={2}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9,
                  letterSpacing: "0.14em", textTransform: "uppercase",
                  opacity: 0.6, fontWeight: 600,
                }}>Vol. bruto</span>
                <span style={{
                  fontSize: 16, fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                }}>R$ 10.4k</span>
              </Stack>
              <Stack direction="column" gap={2}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9,
                  letterSpacing: "0.14em", textTransform: "uppercase",
                  opacity: 0.6, fontWeight: 600,
                }}>Pedidos</span>
                <span style={{
                  fontSize: 16, fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                }}>186</span>
              </Stack>
              <Stack direction="column" gap={2}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9,
                  letterSpacing: "0.14em", textTransform: "uppercase",
                  opacity: 0.6, fontWeight: 600,
                }}>Hóspedes únicos</span>
                <span style={{
                  fontSize: 16, fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                }}>28</span>
              </Stack>
            </Stack>
          </div>
        </Card>
      </div>

      {/* Top guests */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Top hóspedes do mês</div>
          <span style={{ fontSize: 11, color: "var(--primary)", fontWeight: 700 }}>Exportar →</span>
        </Stack>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { rank: 1, name: "Família Lima", room: "Qt 10", orders: 12, total: "R$ 1.842,00", share: 100, initials: "FL" },
            { rank: 2, name: "Mariana R.",   room: "Qt 7",  orders: 8,  total: "R$ 1.124,00", share: 61, initials: "MR" },
            { rank: 3, name: "Pedro & Ana",  room: "Qt 3",  orders: 5,  total: "R$ 678,00",   share: 37, initials: "PA" },
            { rank: 4, name: "Carlos S.",    room: "Qt 5",  orders: 4,  total: "R$ 412,00",   share: 22, initials: "CS" },
          ].map((g, i, arr) => (
            <div key={g.rank} style={{
              padding: "12px 14px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <Stack direction="row" gap={12} align="center" style={{ marginBottom: 8 }}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 11,
                  fontWeight: 700, color: "var(--fg-subtle)",
                  width: 16,
                }}>#{g.rank}</span>
                <div style={{
                  width: 36, height: 36, borderRadius: 99,
                  background: "var(--surface-2)", color: "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "var(--font-display)",
                  fontSize: 12, fontWeight: 700,
                  flexShrink: 0,
                }}>{g.initials}</div>
                <Stack direction="column" gap={1} style={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" gap={5} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 13.5, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{g.name}</span>
                    <Badge variant="neutral">{g.room}</Badge>
                  </Stack>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>
                    {g.orders} pedidos
                  </span>
                </Stack>
                <span style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 14, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                  fontVariantNumeric: "tabular-nums",
                }}>{g.total}</span>
              </Stack>
              <div style={{
                height: 3, borderRadius: 99,
                background: "var(--surface-2)", overflow: "hidden",
                marginLeft: 64,
              }}>
                <div style={{
                  width: `${g.share}%`, height: "100%",
                  background: "var(--primary)", borderRadius: 99,
                }} />
              </div>
            </div>
          ))}
        </Card>
      </div>

      {/* Category breakdown */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>O que pediram</div>

        <Card style={{ padding: 16, borderRadius: 16 }}>
          <Stack direction="column" gap={11}>
            {[
              { l: "Comida",      v: 58, tone: "primary" },
              { l: "Mercado",     v: 22, tone: "ocean" },
              { l: "Bebidas",     v: 12, tone: "amber" },
              { l: "Farmácia",    v: 5,  tone: "success" },
              { l: "Outros",      v: 3,  tone: "neutral" },
            ].map(r => {
              const toneColors = {
                primary: "var(--primary)",
                ocean: "var(--accent)",
                amber: "oklch(66% 0.15 75)",
                success: "var(--success)",
                neutral: "var(--fg-subtle)",
              };
              return (
                <Stack key={r.l} direction="column" gap={5}>
                  <Stack direction="row" justify="space-between">
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
                    <Stack direction="row" gap={6} align="baseline">
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--fg)", fontVariantNumeric: "tabular-nums" }}>{r.v}%</span>
                    </Stack>
                  </Stack>
                  <div style={{ height: 6, borderRadius: 99, background: "var(--surface-2)", overflow: "hidden" }}>
                    <div style={{ width: `${r.v}%`, height: "100%", background: toneColors[r.tone], borderRadius: 99 }} />
                  </div>
                </Stack>
              );
            })}
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="primary" size="lg" block leftIcon="copy" onClick={onContinue}>
          Baixar PDF do relatório
        </Button>
        <Button variant="outline" size="lg" block leftIcon="mail">
          Enviar por email
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenB2BLogin, ScreenB2BReport };
