import React from 'react';
import { useState as useStateTrust } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Card, InputGroup, Textarea, PhoneFrame, ScreenHeader, Stack } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · Trust & Safety A (P1)
// ScreenReportIssue, ScreenRefundRequest, ScreenAccountSuspended,
// ScreenDocsExpired, ScreenReportUser
// ============================================================


// REPORT ISSUE — comida errada / item faltando
function ScreenReportIssue({ onContinue, onBack }) {
  const [issue, setIssue] = useStateTrust("missing");

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Reportar problema" subtitle="Pedido #LV-A3X9K2 · há 8 min" />

      {/* Reassurance */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "14px 16px",
          background: "var(--primary-soft)", borderColor: "transparent",
          borderRadius: 14,
        }}>
          <Stack direction="row" gap={12} align="center">
            <Icon name="shield-check" size={20} strokeWidth={2} style={{ color: "var(--primary)", flexShrink: 0 }} />
            <span style={{ fontSize: 12.5, color: "var(--primary-soft-fg)", lineHeight: 1.45, fontWeight: 600 }}>
              <strong style={{ fontWeight: 800, color: "var(--fg)" }}>Tamo aqui pra resolver.</strong> Reembolso até 24h se procede.
            </span>
          </Stack>
        </Card>
      </div>

      {/* Issue type */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>O que aconteceu?</div>

        <Stack direction="column" gap={8}>
          {[
            { id: "missing",  l: "Item faltou no pedido",    s: "Calabresa não veio", i: "shopping-bag" },
            { id: "wrong",    l: "Veio o item errado",        s: "Pedi Margherita, veio Portuguesa", i: "x" },
            { id: "quality",  l: "Qualidade ruim",            s: "Comida fria, mal preparada, embalagem ruim", i: "info" },
            { id: "late",     l: "Muito atrasado",            s: "Chegou bem depois do prazo", i: "clock" },
            { id: "captain",  l: "Problema com o Capitão",   s: "Comportamento, atraso, sumiço", i: "user" },
            { id: "other",    l: "Outro motivo",              s: "Conta pra gente", i: "more" },
          ].map(o => {
            const isS = issue === o.id;
            return (
              <button key={o.id} onClick={() => setIssue(o.id)} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "13px 14px", borderRadius: 14,
                border: `1px solid ${isS ? "var(--primary)" : "var(--border)"}`,
                background: isS ? "var(--primary-soft)" : "var(--surface)",
                textAlign: "left", width: "100%",
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: isS ? "var(--primary)" : "var(--surface-2)",
                  color: isS ? "var(--fg-on-primary)" : "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name={o.i} size={16} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--fg)" }}>{o.l}</span>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{o.s}</span>
                </Stack>
                <div style={{
                  width: 20, height: 20, borderRadius: 99,
                  border: `2px solid ${isS ? "var(--primary)" : "var(--border-strong)"}`,
                  background: isS ? "var(--primary)" : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  {isS && <span style={{ width: 7, height: 7, background: "white", borderRadius: 99 }} />}
                </div>
              </button>
            );
          })}
        </Stack>
      </div>

      {/* Description + photos */}
      <div style={{ padding: "22px 22px 0" }}>
        <InputGroup label="Conta o que rolou" hint="Quanto mais detalhe, mais rápido resolvemos">
          <Textarea placeholder="Ex: O pedido veio sem a calabresa. A Margherita tava certa, mas a outra pizza simplesmente não estava na embalagem..." />
        </InputGroup>
      </div>

      <div style={{ padding: "16px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.16em", textTransform: "uppercase",
          color: "var(--fg-muted)", fontWeight: 500, marginBottom: 10,
        }}>Fotos · obrigatório pra reembolso</div>
        <Stack direction="row" gap={8}>
          {[true, false, false].map((filled, i) => (
            <button key={i} style={{
              flex: 1, aspectRatio: "1/1",
              borderRadius: 14,
              background: filled ? "linear-gradient(135deg, oklch(94% 0.04 55), oklch(88% 0.07 50))" : "var(--surface)",
              border: filled ? "1px solid transparent" : "1px dashed var(--border-strong)",
              color: filled ? "var(--primary)" : "var(--fg-muted)",
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: 4,
            }}>
              {filled ? (
                <Icon name="pizza" size={28} strokeWidth={1.4} style={{ opacity: 0.5 }} />
              ) : (
                <>
                  <Icon name="plus" size={18} strokeWidth={2} style={{ color: "var(--primary)" }} />
                  <span style={{ fontSize: 9.5, fontFamily: "var(--font-mono)", letterSpacing: "0.08em", fontWeight: 700 }}>FOTO</span>
                </>
              )}
            </button>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="primary" size="lg" block leftIcon="shield" onClick={onContinue}>
          Enviar reporte
        </Button>
        <Button variant="ghost" block leftIcon="message-circle" style={{ color: "var(--fg-muted)" }}>
          Falar com humano agora
        </Button>
      </div>
    </PhoneFrame>
  );
}

// REFUND REQUEST — status tracker
function ScreenRefundRequest({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Reembolso" subtitle="#R-K9P2X3 · em análise" />

      {/* Status hero */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "22px 20px",
          background: "linear-gradient(135deg, var(--warning-soft), oklch(96% 0.04 80))",
          borderColor: "transparent", borderRadius: 20,
        }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 14 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 18,
              background: "var(--surface)", color: "var(--warning-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="clock" size={26} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--warning-soft-fg)", fontWeight: 600,
              }}>Solicitação em análise</div>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>R$ 42,00</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Resposta em até 24h · normalmente 4h
              </span>
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Timeline */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 14,
        }}>Acompanhe</div>
        <div style={{ position: "relative", paddingLeft: 14 }}>
          <div style={{
            position: "absolute", left: 9, top: 14, bottom: 14,
            width: 2, background: "var(--border)",
          }} />
          {[
            { state: "done",   title: "Reporte recebido",      sub: "10:38 · você enviou 1 foto" },
            { state: "done",   title: "Triagem automática",     sub: "Anti-fraude OK · histórico OK" },
            { state: "active", title: "Análise humana",         sub: "Time de Trust & Safety olhando agora" },
            { state: "todo",   title: "Decisão",                sub: "Estimativa: hoje até 14:30" },
            { state: "todo",   title: "Reembolso na conta",     sub: "PIX em 1h útil após aprovado" },
          ].map((t, i) => {
            const bg = t.state === "done" ? "var(--success)" : t.state === "active" ? "var(--primary)" : "var(--surface-3)";
            return (
              <Stack key={i} direction="row" gap={14} align="flex-start" style={{ padding: "10px 0", position: "relative" }}>
                <div style={{
                  width: 20, height: 20, borderRadius: 99,
                  background: bg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "white",
                  position: "absolute", left: -1, marginTop: 0,
                  border: "3px solid var(--surface)",
                  boxShadow: t.state === "active" ? "0 0 0 4px var(--primary-soft)" : "none",
                  flexShrink: 0, zIndex: 1,
                }}>
                  {t.state === "done" && <Icon name="check" size={11} strokeWidth={3} />}
                  {t.state === "active" && <span style={{ width: 6, height: 6, background: "white", borderRadius: 99 }} />}
                </div>
                <Stack direction="column" gap={2} style={{ paddingLeft: 22, flex: 1 }}>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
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

      {/* What was reported */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Resumo do reporte</div>
        <Card style={{ padding: 14, borderRadius: 14 }}>
          <Stack direction="column" gap={8}>
            <Stack direction="row" justify="space-between">
              <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 600 }}>Pedido</span>
              <span style={{ fontSize: 12.5, color: "var(--fg)", fontWeight: 700, fontFamily: "var(--font-mono)" }}>#LV-A3X9K2</span>
            </Stack>
            <Stack direction="row" justify="space-between">
              <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 600 }}>Motivo</span>
              <span style={{ fontSize: 12.5, color: "var(--fg)", fontWeight: 700 }}>Item faltou</span>
            </Stack>
            <Stack direction="row" justify="space-between">
              <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 600 }}>Valor solicitado</span>
              <span style={{ fontSize: 12.5, color: "var(--fg)", fontWeight: 700 }}>R$ 42,00</span>
            </Stack>
            <Stack direction="row" justify="space-between">
              <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 600 }}>Reembolsará via</span>
              <span style={{ fontSize: 12.5, color: "var(--fg)", fontWeight: 700 }}>PIX · CPF cadastrado</span>
            </Stack>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="outline" size="lg" block leftIcon="message-circle" onClick={onContinue}>
          Falar com analista
        </Button>
        <Button variant="ghost" block style={{ color: "var(--fg-muted)" }}>
          Adicionar mais informação
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ACCOUNT SUSPENDED
function ScreenAccountSuspended({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0" }}>
        <IconButton icon="more" />
      </div>

      <div style={{ padding: "32px 28px 24px" }}>
        <div style={{
          width: 72, height: 72, borderRadius: 22,
          background: "var(--danger-soft)", color: "var(--danger)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 24,
        }}>
          <Icon name="shield" size={34} strokeWidth={1.8} />
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--danger)", fontWeight: 600, marginBottom: 12,
        }}>Conta suspensa temporariamente</div>

        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.1,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Vamos pausar por aqui.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 24px" }}>
          Detectamos atividade incomum no seu pedido #LV-A3X9K2. Por segurança, sua conta tá pausada enquanto a gente confirma alguns detalhes.
        </p>

        {/* Reason card */}
        <Card style={{
          padding: 16, borderRadius: 16,
          background: "var(--surface-2)", borderColor: "transparent",
          marginBottom: 18,
        }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 9.5,
            letterSpacing: "0.16em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 8,
          }}>Motivo · ID #SUSP-K9P2X</div>
          <p style={{ fontSize: 13, color: "var(--fg)", lineHeight: 1.5, margin: 0, fontWeight: 500 }}>
            <strong style={{ fontWeight: 700 }}>3 reembolsos no mesmo dia</strong> com fotos idênticas. Pode ser fraude, pode ser engano nosso. Precisamos verificar.
          </p>
        </Card>

        {/* Steps */}
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>O que dá pra fazer</div>

        <Stack direction="column" gap={10}>
          {[
            { i: "shield-check", l: "Confirmar identidade",        s: "Selfie + RG/CNH em 5 minutos" },
            { i: "message-circle", l: "Falar com Trust & Safety",   s: "Equipe humana · resposta em 2h" },
            { i: "info",         l: "Ler nossa política",           s: "Termos sobre reembolsos" },
          ].map(a => (
            <Card key={a.l} interactive style={{ padding: 13, borderRadius: 13 }}>
              <Stack direction="row" gap={12} align="center">
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: "var(--surface-2)", color: "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon name={a.i} size={17} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{a.l}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{a.s}</span>
                </Stack>
                <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "26px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="shield-check" onClick={onContinue}>
          Verificar identidade agora
        </Button>
      </div>
    </PhoneFrame>
  );
}

// DOCS EXPIRED — captain
function ScreenDocsExpired({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Documentos" subtitle="Atualização necessária" />

      {/* Alert */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "20px 20px",
          background: "linear-gradient(135deg, var(--warning-soft), oklch(96% 0.04 80))",
          borderColor: "transparent", borderRadius: 18,
        }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 12 }}>
            <div style={{
              width: 50, height: 50, borderRadius: 14,
              background: "var(--surface)", color: "var(--warning-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="info" size={24} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                color: "var(--warning-soft-fg)", fontWeight: 600,
              }}>Sua CNH vence em</div>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)", lineHeight: 1,
              }}>14 dias</span>
            </Stack>
          </Stack>
          <p style={{ fontSize: 12.5, color: "var(--warning-soft-fg)", margin: 0, lineHeight: 1.45, fontWeight: 500 }}>
            Atualize antes do dia <strong style={{ color: "var(--fg)", fontWeight: 700 }}>31/05/2026</strong> pra continuar rodando sem interrupção. Se vencer, conta pausa automaticamente.
          </p>
        </Card>
      </div>

      {/* Docs status */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Status dos documentos</div>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { i: "user", l: "Selfie de identificação", date: "03/2024", state: "ok" },
            { i: "credit-card", l: "CNH", date: "Vence 31/05/2026", state: "warn" },
            { i: "home", l: "Comprovante de residência", date: "03/2024", state: "ok" },
            { i: "wind", l: "Foto do veículo", date: "03/2024", state: "ok" },
            { i: "shield", l: "Apólice de seguro", date: "Sem registro", state: "missing" },
          ].map((d, i, arr) => {
            const palette = {
              ok: { bg: "var(--success-soft)", fg: "var(--success)", label: "OK", icon: "badge-check" },
              warn: { bg: "var(--warning-soft)", fg: "var(--warning-soft-fg)", label: "VENCE", icon: "info" },
              missing: { bg: "var(--surface-2)", fg: "var(--fg-subtle)", label: "FALTA", icon: "plus" },
            }[d.state];
            return (
              <Stack key={i} direction="row" gap={12} align="center" style={{
                padding: "13px 16px",
                borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: "var(--surface-2)", color: "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon name={d.i} size={16} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{d.l}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{d.date}</span>
                </Stack>
                <Stack direction="row" gap={4} align="center" style={{
                  padding: "5px 10px", borderRadius: 99,
                  background: palette.bg, color: palette.fg,
                }}>
                  <Icon name={palette.icon} size={11} strokeWidth={2.2} />
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 9.5,
                    letterSpacing: "0.08em", fontWeight: 700,
                  }}>{palette.label}</span>
                </Stack>
              </Stack>
            );
          })}
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="credit-card" onClick={onContinue}>
          Atualizar CNH agora
        </Button>
      </div>
    </PhoneFrame>
  );
}

// REPORT USER — denunciar capitão ou cliente
function ScreenReportUser({ onContinue, onBack }) {
  const [cat, setCat] = useStateTrust("behavior");

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Denunciar" subtitle="Capitão Joaquim · #LV-A3X9K2" />

      {/* Reassurance */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: "12px 14px",
          background: "var(--surface-2)", borderColor: "transparent",
          borderRadius: 12,
        }}>
          <Stack direction="row" gap={11} align="flex-start">
            <Icon name="shield" size={17} strokeWidth={2} style={{ color: "var(--fg-muted)", flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 12, color: "var(--fg-muted)", lineHeight: 1.45, fontWeight: 500 }}>
              Sua denúncia é <strong style={{ color: "var(--fg)", fontWeight: 700 }}>anônima</strong>. O Capitão não sabe que você reportou.
            </span>
          </Stack>
        </Card>
      </div>

      {/* Category */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Categoria</div>

        <Stack direction="column" gap={8}>
          {[
            { id: "behavior",     l: "Comportamento inadequado",    s: "Agressivo, ofensivo, desrespeitoso", tone: "danger" },
            { id: "harassment",   l: "Assédio",                      s: "Verbal, sexual, intimidação", tone: "danger" },
            { id: "delivery",     l: "Não entregou ou abandonou",    s: "Sumiu com o pedido", tone: "warning" },
            { id: "drunk",        l: "Suspeita de embriaguez",       s: "Pediu pra esperar, fala enrolada", tone: "warning" },
            { id: "discrimination", l: "Discriminação",              s: "Racismo, homofobia, capacitismo", tone: "danger" },
            { id: "other",        l: "Outra coisa",                  s: "Conta o que rolou", tone: "neutral" },
          ].map(o => {
            const isS = cat === o.id;
            const dangerTone = o.tone === "danger";
            return (
              <button key={o.id} onClick={() => setCat(o.id)} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "13px 14px", borderRadius: 14,
                border: `1px solid ${isS ? (dangerTone ? "var(--danger)" : "var(--primary)") : "var(--border)"}`,
                background: isS ? (dangerTone ? "var(--danger-soft)" : "var(--primary-soft)") : "var(--surface)",
                textAlign: "left", width: "100%",
              }}>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--fg)" }}>{o.l}</span>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{o.s}</span>
                </Stack>
                <div style={{
                  width: 20, height: 20, borderRadius: 99,
                  border: `2px solid ${isS ? (dangerTone ? "var(--danger)" : "var(--primary)") : "var(--border-strong)"}`,
                  background: isS ? (dangerTone ? "var(--danger)" : "var(--primary)") : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  {isS && <span style={{ width: 7, height: 7, background: "white", borderRadius: 99 }} />}
                </div>
              </button>
            );
          })}
        </Stack>
      </div>

      <div style={{ padding: "22px 22px 0" }}>
        <InputGroup label="Detalhe · obrigatório" hint="Quanto mais contexto, melhor a investigação">
          <Textarea placeholder="Ex: Ao chegar, o Capitão usou tom agressivo quando pedi pra deixar na recepção..." />
        </InputGroup>
      </div>

      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "12px 14px",
          background: "var(--danger-soft)", borderColor: "transparent",
          borderRadius: 12,
        }}>
          <Stack direction="row" gap={11} align="flex-start">
            <Icon name="info" size={17} strokeWidth={2} style={{ color: "var(--danger)", flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 11.5, color: "var(--danger-soft-fg)", lineHeight: 1.45, fontWeight: 500 }}>
              <strong style={{ color: "var(--fg)", fontWeight: 700 }}>Em risco imediato?</strong> Acione 190. Compartilhamos sua localização com a polícia se autorizar.
            </span>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="shield" onClick={onContinue} style={{
          background: "var(--danger)", boxShadow: "0 8px 24px oklch(54% 0.19 28 / 0.3)",
        }}>
          Enviar denúncia
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenReportIssue, ScreenRefundRequest, ScreenAccountSuspended, ScreenDocsExpired, ScreenReportUser };
