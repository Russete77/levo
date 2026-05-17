import React from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Growth (P2)
// ScreenReferral, ScreenLoyalty, ScreenPushPermission,
// ScreenAchievements, ScreenDiscover, ScreenEmailPrefs
// ============================================================

// REFERRAL
function ScreenReferral({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Convide um amigo" right={<IconButton icon="share" />} />

      {/* Hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "26px 22px",
          background: "linear-gradient(135deg, var(--primary), oklch(48% 0.17 34))",
          color: "oklch(98% 0.005 75)",
          borderColor: "transparent", borderRadius: 22,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -50, right: -50,
            width: 220, height: 220, borderRadius: 99,
            background: "oklch(100% 0 0 / 0.1)",
          }} />
          <div style={{ position: "relative" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.2em", textTransform: "uppercase",
              opacity: 0.75, fontWeight: 600, marginBottom: 12,
            }}>Vocês dois ganham</div>
            <h2 style={{
              fontFamily: "var(--font-display)", fontSize: 36, fontWeight: 600,
              letterSpacing: "-0.04em", lineHeight: 1, margin: "0 0 8px",
              fontStyle: "italic",
            }}>R$ 20 + R$ 20</h2>
            <p style={{ fontSize: 13.5, opacity: 0.92, margin: 0, lineHeight: 1.5, fontWeight: 500, maxWidth: 280 }}>
              Amigo faz o primeiro pedido, vocês recebem R$ 20 cada. Vale pra ilha inteira.
            </p>
          </div>
        </Card>
      </div>

      {/* Code */}
      <div style={{ padding: "20px 22px 0" }}>
        <Card style={{
          padding: 18, borderRadius: 18, textAlign: "center",
          background: "var(--surface)",
        }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 10,
          }}>Seu código pessoal</div>
          <div style={{
            fontFamily: "var(--font-display)",
            fontSize: 34, fontWeight: 700,
            letterSpacing: "0.04em", color: "var(--primary)",
            marginBottom: 14, fontStyle: "italic",
          }}>MARI20</div>
          <Button variant="primary" size="md" block leftIcon="copy" onClick={onContinue}>
            Copiar e compartilhar
          </Button>
        </Card>
      </div>

      {/* Share options */}
      <div style={{ padding: "16px 22px 0" }}>
        <Stack direction="row" gap={8}>
          {[
            { i: "message-circle", l: "WhatsApp", c: "var(--success)" },
            { i: "mail", l: "Email", c: "var(--accent)" },
            { i: "share", l: "Mais", c: "var(--fg)" },
          ].map(s => (
            <Card key={s.l} interactive style={{
              flex: 1, padding: 14, borderRadius: 14, textAlign: "center",
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: 11,
                background: `oklch(from ${s.c} l c h / 0.12)`, color: s.c,
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                marginBottom: 6,
              }}>
                <Icon name={s.i} size={17} strokeWidth={1.8} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--fg)" }}>{s.l}</div>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Stats */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Sua jornada</div>
        <Card style={{ padding: 16, borderRadius: 16 }}>
          <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
            <Stack direction="column" gap={2}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Já ganhou</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--success-soft-fg)",
                fontVariantNumeric: "tabular-nums",
              }}>R$ 60</span>
            </Stack>
            <Stack direction="column" gap={2}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Convidados</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)",
                fontVariantNumeric: "tabular-nums",
              }}>3 / ∞</span>
            </Stack>
            <Stack direction="column" gap={2}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Pendentes</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--warning-soft-fg)",
                fontVariantNumeric: "tabular-nums",
              }}>2</span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* List */}
      <div style={{ padding: "16px 22px 26px" }}>
        <Stack direction="column" gap={8}>
          {[
            { n: "Pedro M.", s: "Resgatou · 2 pedidos", state: "done" },
            { n: "Ana L.",   s: "Resgatou · 1 pedido", state: "done" },
            { n: "Carlos R.", s: "Aguardando primeiro pedido", state: "pending" },
          ].map((p, i) => (
            <Stack key={i} direction="row" gap={11} align="center" style={{
              padding: "11px 14px", borderRadius: 12,
              background: "var(--surface)", border: "1px solid var(--border)",
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 99,
                background: "var(--surface-2)", color: "var(--fg-muted)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700,
              }}>{p.n.split(" ").map(s => s[0]).join("")}</div>
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{p.n}</span>
                <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{p.s}</span>
              </Stack>
              <Badge variant={p.state === "done" ? "success" : "warning"}>
                {p.state === "done" ? "+ R$ 20" : "Aguardando"}
              </Badge>
            </Stack>
          ))}
        </Stack>
      </div>
    </PhoneFrame>
  );
}

// LOYALTY — points/cashback
function ScreenLoyalty({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="LEVÔ Points" right={<IconButton icon="info" />} />

      {/* Balance hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "26px 22px",
          background: "var(--fg)", color: "var(--fg-on-primary)",
          borderColor: "transparent", borderRadius: 22,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -40, right: -40,
            width: 220, height: 220, borderRadius: 99,
            background: "radial-gradient(circle, oklch(72% 0.16 70 / 0.35), transparent 70%)",
          }} />
          <div style={{ position: "relative" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.2em", textTransform: "uppercase",
              opacity: 0.6, fontWeight: 600, marginBottom: 10,
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <Icon name="sparkles" size={11} strokeWidth={2} />
              Seu saldo de pontos
            </div>
            <Stack direction="row" gap={10} align="baseline" style={{ marginBottom: 14 }}>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 56, fontWeight: 600,
                letterSpacing: "-0.04em", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>1.240</span>
              <span style={{ fontSize: 14, opacity: 0.7, fontWeight: 500 }}>pts</span>
            </Stack>
            <p style={{ fontSize: 13, opacity: 0.85, margin: 0, lineHeight: 1.4, fontWeight: 500 }}>
              <strong style={{ fontWeight: 800 }}>≈ R$ 12,40</strong> em crédito · 1 ponto = R$ 0,01
            </p>
          </div>
        </Card>
      </div>

      {/* Progress to next tier */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{ padding: 16, borderRadius: 16 }}>
          <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 10 }}>
            <Stack direction="row" gap={8} align="center">
              <Badge variant="warning" leftIcon="trophy">Prata</Badge>
              <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 600 }}>seu nível</span>
            </Stack>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 11,
              color: "var(--fg-muted)", fontWeight: 700,
            }}>1.240 / 2.500</span>
          </Stack>
          <div style={{ height: 6, borderRadius: 99, background: "var(--surface-2)", overflow: "hidden" }}>
            <div style={{
              width: "50%", height: "100%",
              background: "linear-gradient(90deg, oklch(72% 0.16 70), oklch(60% 0.165 38))",
              borderRadius: 99,
            }} />
          </div>
          <p style={{ fontSize: 11.5, color: "var(--fg-muted)", margin: "8px 0 0", fontWeight: 500 }}>
            Faltam <strong style={{ color: "var(--fg)", fontWeight: 700 }}>1.260 pts</strong> para virar <strong style={{ color: "var(--fg)", fontWeight: 700 }}>Ouro</strong> e ganhar frete grátis ilimitado.
          </p>
        </Card>
      </div>

      {/* Earn ways */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Como acumular</div>

        <Stack direction="column" gap={8}>
          {[
            { i: "shopping-bag", l: "Cada pedido", s: "5% do valor pago em pontos", v: "+50 pts" },
            { i: "users",        l: "Indicação aceita", s: "Amigo fez 1º pedido", v: "+200 pts" },
            { i: "star-filled",  l: "Avaliar pedido", s: "Resposta com texto", v: "+20 pts" },
            { i: "trophy",       l: "Streak de 7 dias", s: "Pedidos consecutivos", v: "+100 pts" },
          ].map((e, i) => (
            <Card key={i} style={{ padding: 12, borderRadius: 13 }}>
              <Stack direction="row" gap={11} align="center">
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: "var(--primary-soft)", color: "var(--primary)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon name={e.i} size={16} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{e.l}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{e.s}</span>
                </Stack>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 11,
                  color: "var(--success-soft-fg)", fontWeight: 700,
                }}>{e.v}</span>
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="ticket" onClick={onContinue}>
          Usar no próximo pedido
        </Button>
      </div>
    </PhoneFrame>
  );
}

// PUSH PERMISSION
function ScreenPushPermission({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0" }}>
        <IconButton icon="x" onClick={onBack} />
      </div>

      <div style={{ padding: "20px 28px 24px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <div style={{
          width: 96, height: 96, borderRadius: 28,
          background: "linear-gradient(135deg, var(--primary), oklch(48% 0.17 34))",
          color: "white",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 22, position: "relative",
          boxShadow: "0 14px 32px oklch(60% 0.165 38 / 0.3)",
        }}>
          <Icon name="bell" size={42} strokeWidth={1.8} />
          {/* Badge */}
          <div style={{
            position: "absolute", top: -6, right: -6,
            minWidth: 26, height: 26, padding: "0 7px", borderRadius: 99,
            background: "oklch(72% 0.16 70)", color: "var(--fg)",
            fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 800,
            display: "flex", alignItems: "center", justifyContent: "center",
            border: "3px solid var(--surface)",
          }}>3</div>
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 10,
        }}>Notificações</div>

        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.1,
          margin: "0 0 12px", color: "var(--fg)", maxWidth: 300,
        }}>
          Quer saber quando<br/>
          <em style={{ fontStyle: "italic", color: "var(--primary)" }}>chegar à sua porta</em>?
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px", maxWidth: 320 }}>
          A gente avisa só do que importa. Sem spam, sem newsletter sem fim.
        </p>
      </div>

      {/* What you'll get */}
      <div style={{ padding: "0 22px 0" }}>
        <Stack direction="column" gap={10}>
          {[
            { i: "shopping-bag", l: "Pedido confirmado", on: true },
            { i: "navigation", l: "Capitão saiu para entrega", on: true },
            { i: "check", l: "Pedido entregue", on: true },
            { i: "ticket", l: "Cupons & promoções", on: false },
            { i: "info", l: "Novidades do produto", on: false },
          ].map(c => (
            <Stack key={c.l} direction="row" gap={12} align="center" style={{
              padding: "11px 14px", borderRadius: 12,
              background: c.on ? "var(--surface)" : "var(--surface-2)",
              border: "1px solid var(--border)",
              opacity: c.on ? 1 : 0.7,
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: 9,
                background: c.on ? "var(--primary-soft)" : "var(--surface)",
                color: c.on ? "var(--primary)" : "var(--fg-subtle)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon name={c.i} size={15} strokeWidth={1.8} />
              </div>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{c.l}</span>
              <div style={{
                width: 32, height: 20, borderRadius: 99,
                background: c.on ? "var(--success)" : "var(--surface-3)",
                position: "relative",
              }}>
                <div style={{
                  position: "absolute", top: 2, left: c.on ? 14 : 2,
                  width: 16, height: 16, borderRadius: 99,
                  background: "white", boxShadow: "var(--shadow-xs)",
                }} />
              </div>
            </Stack>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "24px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="primary" size="lg" block leftIcon="bell" onClick={onContinue}>
          Ativar notificações
        </Button>
        <Button variant="ghost" block style={{ color: "var(--fg-muted)" }}>
          Agora não
        </Button>
      </div>
    </PhoneFrame>
  );
}

// CAPTAIN ACHIEVEMENTS / Streaks
function ScreenAchievements({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Conquistas" subtitle="Capitão Joaquim" />

      {/* Active streak */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "22px 22px",
          background: "linear-gradient(135deg, oklch(60% 0.165 38), oklch(48% 0.17 34))",
          color: "oklch(98% 0.005 75)",
          borderColor: "transparent", borderRadius: 22,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -40, right: -40,
            width: 180, height: 180, borderRadius: 99,
            background: "oklch(100% 0 0 / 0.1)",
          }} />
          <div style={{ position: "relative" }}>
            <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 14 }}>
              <Stack direction="column" gap={3}>
                <div style={{
                  fontFamily: "var(--font-mono)", fontSize: 10,
                  letterSpacing: "0.2em", textTransform: "uppercase",
                  opacity: 0.75, fontWeight: 600,
                }}>Streak ativa</div>
                <Stack direction="row" gap={8} align="baseline">
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 48, fontWeight: 600,
                    letterSpacing: "-0.04em", lineHeight: 1,
                    fontVariantNumeric: "tabular-nums",
                  }}>14</span>
                  <span style={{ fontSize: 14, opacity: 0.7, fontWeight: 500 }}>dias seguidos</span>
                </Stack>
              </Stack>
              <Icon name="flame" size={50} strokeWidth={1.4} style={{ opacity: 0.7 }} />
            </Stack>
            <p style={{ fontSize: 12.5, opacity: 0.92, margin: 0, lineHeight: 1.45, fontWeight: 500 }}>
              <strong style={{ fontWeight: 800 }}>Faltam 16 dias</strong> pro bônus mensal de R$ 200. Vai!
            </p>
          </div>
        </Card>
      </div>

      {/* Weekly chart */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{ padding: 16, borderRadius: 16 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 14,
          }}>Última semana</div>
          <Stack direction="row" gap={6} justify="space-between">
            {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => {
              const done = i <= 6;
              return (
                <Stack key={i} direction="column" gap={6} align="center">
                  <div style={{
                    width: 38, height: 38, borderRadius: 12,
                    background: done ? "var(--primary)" : "var(--surface-3)",
                    color: done ? "white" : "var(--fg-subtle)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {done && <Icon name="check" size={16} strokeWidth={2.6} />}
                  </div>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 10.5,
                    color: "var(--fg)", fontWeight: 700,
                  }}>{d}</span>
                </Stack>
              );
            })}
          </Stack>
        </Card>
      </div>

      {/* Achievements grid */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Conquistas · 7 de 12</div>

        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10,
        }}>
          {[
            { l: "Primeiro pedido", i: "shopping-bag", done: true },
            { l: "100 entregas",    i: "trophy",       done: true },
            { l: "300 entregas",    i: "trophy",       done: true, gold: true },
            { l: "Top 10%",         i: "trophy",       done: true, gold: true },
            { l: "5★ por 30 dias", i: "star-filled",   done: true },
            { l: "Rapidão · ETA",   i: "zap",          done: true },
            { l: "30 dias streak",  i: "flame",        done: false, progress: 14 },
            { l: "500 entregas",    i: "trophy",       done: false, progress: 312 },
            { l: "Trovador",        i: "sparkles",     done: false, locked: true },
            { l: "Bicicross",       i: "wind",         done: false, locked: true },
            { l: "Capitão ouro",    i: "trophy",       done: false, locked: true },
            { l: "1.000 entregas",  i: "trophy",       done: false, locked: true },
          ].map((a, i) => {
            const palette = a.done
              ? { bg: a.gold ? "linear-gradient(135deg, oklch(85% 0.14 80), oklch(72% 0.16 70))" : "var(--primary)", fg: "white" }
              : a.locked
                ? { bg: "var(--surface-2)", fg: "var(--fg-subtle)" }
                : { bg: "var(--primary-soft)", fg: "var(--primary)" };
            return (
              <Card key={i} style={{
                padding: 11, borderRadius: 13,
                borderColor: "var(--border)",
                opacity: a.locked ? 0.6 : 1,
                textAlign: "center",
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 14,
                  background: palette.bg, color: palette.fg,
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  marginBottom: 6,
                  position: "relative",
                }}>
                  <Icon name={a.locked ? "lock" : a.i} size={20} strokeWidth={1.8} />
                </div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--fg)", lineHeight: 1.2 }}>{a.l}</div>
                {a.progress && (
                  <div style={{
                    fontFamily: "var(--font-mono)", fontSize: 9,
                    color: "var(--fg-muted)", fontWeight: 700,
                    marginTop: 2,
                  }}>{a.progress}/{a.l.includes("dias") ? 30 : 500}</div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="share" onClick={onContinue}>
          Compartilhar conquistas
        </Button>
      </div>
    </PhoneFrame>
  );
}

// DISCOVER — curated content
function ScreenDiscover({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Discover" subtitle="Curadoria da ilha" right={<IconButton icon="search" />} />

      {/* Hero feature */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card interactive onClick={onContinue} style={{
          padding: 0, borderRadius: 22, overflow: "hidden",
        }}>
          <div style={{
            height: 200,
            background: "linear-gradient(180deg, oklch(72% 0.16 42) 0%, oklch(54% 0.17 38) 100%)",
            color: "white",
            padding: 20,
            display: "flex", flexDirection: "column", justifyContent: "flex-end",
            position: "relative", overflow: "hidden",
          }}>
            <div style={{
              position: "absolute", top: -20, right: -20,
              opacity: 0.25,
            }}>
              <Icon name="pizza" size={180} strokeWidth={1} />
            </div>
            <Badge variant="solid" style={{
              background: "oklch(100% 0 0 / 0.95)", color: "var(--fg)",
              alignSelf: "flex-start", marginBottom: 8,
            }}>Esta semana</Badge>
            <div style={{
              fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 600,
              letterSpacing: "-0.025em", lineHeight: 1.1, marginBottom: 4,
              fontStyle: "italic",
            }}>O Top da Ilha Grande</div>
            <div style={{ fontSize: 12.5, opacity: 0.92, fontWeight: 500 }}>
              5 lugares que tão bombando · curadoria LEVÔ
            </div>
          </div>
        </Card>
      </div>

      {/* Collections */}
      <div style={{ padding: "20px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Coleções</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[
            { l: "Café da manhã na pousada", c: 8,  i: "coffee", tone: "warm" },
            { l: "Solzão de sábado",          c: 12, i: "fish",   tone: "ocean" },
            { l: "Pra dividir com a galera",  c: 6,  i: "pizza",  tone: "amber" },
            { l: "Saudável depois da trilha", c: 9,  i: "leaf",   tone: "sage" },
          ].map((c, i) => (
            <Card key={i} interactive style={{ padding: 14, borderRadius: 16 }}>
              <PhotoSlot width={48} height={48} radius={12} tone={c.tone} icon={c.i} />
              <div style={{
                fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                letterSpacing: "-0.02em", lineHeight: 1.2,
                color: "var(--fg)", marginTop: 10, marginBottom: 3,
              }}>{c.l}</div>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                color: "var(--fg-muted)", fontWeight: 600,
              }}>{c.c} lugares</div>
            </Card>
          ))}
        </div>
      </div>

      {/* What's new */}
      <div style={{ padding: "22px 22px 26px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Novos na ilha</div>
        <Stack direction="column" gap={8}>
          {[
            { n: "Maré · sushi caiçara", c: "Japonesa fusion · novo!", tone: "ocean", icon: "fish" },
            { n: "Padaria do Porto",     c: "Pães e doces · estreia hoje", tone: "amber", icon: "coffee" },
            { n: "Açaí da Trilha",       c: "Sorbet vegano natural", tone: "sage", icon: "ice-cream" },
          ].map((s, i) => (
            <Card key={i} interactive style={{ padding: 12, borderRadius: 13 }}>
              <Stack direction="row" gap={11} align="center">
                <PhotoSlot width={48} height={48} radius={12} tone={s.tone} icon={s.icon} />
                <Stack direction="column" gap={2} style={{ flex: 1 }}>
                  <Stack direction="row" gap={6} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                      letterSpacing: "-0.015em", color: "var(--fg)",
                    }}>{s.n}</span>
                    <Badge variant="primary">Novo</Badge>
                  </Stack>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{s.c}</span>
                </Stack>
                <Icon name="arrow-right" size={15} strokeWidth={2} style={{ color: "var(--primary)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>
    </PhoneFrame>
  );
}

// EMAIL PREFS — manage comms
function ScreenEmailPrefs({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Comunicação" subtitle="Email e WhatsApp" />

      {/* Channel toggle */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { i: "mail",            l: "Email",     s: "mariana@email.com", on: true },
            { i: "message-circle",  l: "WhatsApp",  s: "+55 21 9 ****-7842", on: true },
            { i: "phone",           l: "SMS",        s: "+55 21 9 ****-7842", on: false },
            { i: "bell",            l: "Push no app", s: "iPhone 15 Pro", on: true },
          ].map((c, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "14px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: c.on ? "var(--primary-soft)" : "var(--surface-2)",
                color: c.on ? "var(--primary)" : "var(--fg-subtle)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon name={c.i} size={17} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={1} style={{ flex: 1 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--fg)" }}>{c.l}</span>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 10.5,
                  color: "var(--fg-muted)", fontWeight: 600,
                }}>{c.s}</span>
              </Stack>
              <div style={{
                width: 36, height: 22, borderRadius: 99,
                background: c.on ? "var(--success)" : "var(--surface-3)",
                position: "relative",
              }}>
                <div style={{
                  position: "absolute", top: 2, left: c.on ? 16 : 2,
                  width: 18, height: 18, borderRadius: 99,
                  background: "white", boxShadow: "var(--shadow-xs)",
                }} />
              </div>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Topics */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Quais assuntos</div>

        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { l: "Status de pedidos", s: "Confirmação, ETA, entrega", on: true, locked: true },
            { l: "Reembolsos e cancelamentos", s: "Atualizações financeiras", on: true, locked: true },
            { l: "Cupons & promoções",        s: "Ofertas exclusivas semanais", on: true },
            { l: "Novos lugares na ilha",     s: "Restaurantes, mercados que abriram", on: true },
            { l: "Newsletter LEVÔ",            s: "Curadoria mensal, histórias", on: false },
            { l: "Pesquisas de produto",       s: "Ajude a melhorar o app", on: false },
          ].map((t, i, arr) => (
            <Stack key={i} direction="row" gap={12} align="center" style={{
              padding: "13px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <Stack direction="column" gap={1} style={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" gap={5} align="center">
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{t.l}</span>
                  {t.locked && <Icon name="lock" size={10} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />}
                </Stack>
                <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{t.s}</span>
              </Stack>
              <div style={{
                width: 36, height: 22, borderRadius: 99,
                background: t.on ? "var(--success)" : "var(--surface-3)",
                position: "relative", flexShrink: 0,
                opacity: t.locked ? 0.5 : 1,
              }}>
                <div style={{
                  position: "absolute", top: 2, left: t.on ? 16 : 2,
                  width: 18, height: 18, borderRadius: 99,
                  background: "white", boxShadow: "var(--shadow-xs)",
                }} />
              </div>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Unsubscribe nuclear */}
      <div style={{ padding: "22px 22px 26px" }}>
        <Card interactive style={{
          padding: 14, borderRadius: 14,
          background: "var(--surface-2)", borderColor: "transparent",
        }}>
          <Stack direction="row" gap={12} align="center" onClick={onContinue}>
            <Icon name="x" size={17} strokeWidth={2} style={{ color: "var(--danger)" }} />
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--danger)" }}>Cancelar todas as comunicações opcionais</span>
              <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>Mantém só notificações de pedido</span>
            </Stack>
            <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
        </Card>
      </div>
    </PhoneFrame>
  );
}

export { ScreenReferral, ScreenLoyalty, ScreenPushPermission, ScreenAchievements, ScreenDiscover, ScreenEmailPrefs };
