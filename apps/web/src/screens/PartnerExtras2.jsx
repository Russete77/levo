import React from 'react';
import { useState as useStatePartPlus2 } from 'react';
import { useState as useCatState, useEffect as useCatEffect } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, Input, InputGroup, Textarea, PhoneFrame, ScreenHeader, Stack, PhotoSlot } from '../components/UI.jsx';
import { createEstablishment, submitEstablishment, listMine, getEstablishment, addProduct } from '../lib/catalog-api.js';

// ============================================================
// LEVÔ · Screens · Parceiro extras 2
// ScreenPartnerOnboarding, ScreenPartnerMenu, ScreenPartnerNewProduct,
// ScreenPartnerReviews, ScreenPartnerSales, ScreenPartnerSupport
// ============================================================


// PARTNER ONBOARDING — setup inicial loja
export function ScreenPartnerOnboarding({ onContinue, onBack }) {
  const [name, setName] = useCatState('Pizzaria do Mar');
  const [cnpj, setCnpj] = useCatState('');
  const [pixKey, setPixKey] = useCatState('');
  const [busy, setBusy] = useCatState(false);
  const [error, setError] = useCatState('');

  async function handleSubmit() {
    setBusy(true); setError('');
    try {
      const est = await createEstablishment({ name, cnpj, pixKey });
      await submitEstablishment(est.id);
      onContinue();
    } catch (e) {
      setError(e && e.message ? e.message : 'Falha de conexão');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
        <Stack direction="row" gap={3}>
          <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--success)" }} />
          <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--success)" }} />
          <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--primary)" }} />
          <span style={{ width: 18, height: 3, borderRadius: 99, background: "var(--surface-3)" }} />
        </Stack>
      </div>

      <div style={{ padding: "24px 28px 16px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--accent)", fontWeight: 600, marginBottom: 12,
        }}>03 / 04 · Vitrine</div>

        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Como sua loja<br/>vai aparecer.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 24px" }}>
          Capa, logo, descrição e categorias. Tudo pode mudar depois.
        </p>

        {/* Cover upload */}
        <div style={{ marginBottom: 14 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.16em", textTransform: "uppercase",
            color: "var(--fg-muted)", fontWeight: 500, marginBottom: 8,
          }}>Capa · 1200×600</div>
          <button style={{
            width: "100%", height: 130, borderRadius: 14,
            background: "linear-gradient(135deg, oklch(88% 0.06 50), oklch(75% 0.13 45))",
            color: "var(--primary)",
            border: "1px dashed oklch(60% 0.165 38 / 0.5)",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", gap: 6,
          }}>
            <Icon name="plus" size={28} strokeWidth={1.8} />
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 11,
              fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase",
            }}>Subir capa</span>
          </button>
        </div>

        <Stack direction="column" gap={14}>
          <InputGroup label="Nome da loja">
            <Input defaultValue="Pizzaria do Mar" placeholder="Como vai aparecer pros clientes" />
          </InputGroup>

          <Stack direction="row" gap={10}>
            <InputGroup label="Cozinha">
              <Stack direction="row" gap={6} align="center" style={{
                padding: "13px 14px", borderRadius: 14,
                border: "1px solid var(--border)", background: "var(--surface)",
              }}>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: "var(--fg)" }}>Italiana</span>
                <Icon name="chevron-down" size={14} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            </InputGroup>
            <InputGroup label="Faixa de preço">
              <Stack direction="row" gap={2} align="center" style={{
                padding: "13px 14px", borderRadius: 14,
                border: "1px solid var(--border)", background: "var(--surface)",
              }}>
                <span style={{ color: "var(--fg)", fontWeight: 700, fontSize: 15 }}>R$</span>
                <span style={{ color: "var(--fg)", fontWeight: 700, fontSize: 15 }}>R$</span>
                <span style={{ color: "var(--fg-subtle)", fontWeight: 700, fontSize: 15 }}>R$</span>
                <Icon name="chevron-down" size={14} strokeWidth={2} style={{ color: "var(--fg-subtle)", marginLeft: "auto" }} />
              </Stack>
            </InputGroup>
          </Stack>

          <InputGroup label="Descrição curta" hint="Aparece no card. Máximo 60 caracteres.">
            <Input defaultValue="Italiana · Pizza · Massa artesanal" />
          </InputGroup>
        </Stack>
      </div>

      <div style={{ padding: "12px 22px 26px" }}>
        {error ? (
          <p data-testid="partner-onboarding-error" style={{ color: 'var(--danger)', fontSize: 13, margin: '0 0 12px' }}>
            {error}
          </p>
        ) : null}
        <Button variant="primary" size="lg" block rightIcon="arrow-right" data-testid="partner-onboarding-submit" disabled={busy} onClick={handleSubmit}>
          {busy ? 'Enviando…' : 'Continuar'}
        </Button>
      </div>
    </PhoneFrame>
  );
}

// PARTNER MENU — manage categories + products list
export function ScreenPartnerMenu({ onContinue, onBack }) {
  const [items, setItems] = useCatState([]);
  const [loadErr, setLoadErr] = useCatState('');
  useCatEffect(() => {
    let alive = true;
    (async () => {
      try {
        const mine = await listMine();
        if (!alive || !mine[0]) return;
        const detail = await getEstablishment(mine[0].id);
        if (alive) setItems(detail.products || []);
      } catch (e) {
        if (alive) setLoadErr(e && e.message ? e.message : 'Falha de conexão');
      }
    })();
    return () => { alive = false; };
  }, []);

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Cardápio" subtitle="5 categorias · 23 produtos" right={<span style={{ fontSize: 12, color: "var(--primary)", fontWeight: 700 }}>+ Novo</span>} />

      {/* Categories tabs */}
      <div style={{ padding: "0 22px 0", overflowX: "auto" }} className="u-hide-scroll">
        <Stack direction="row" gap={8} style={{ paddingBottom: 12 }}>
          {[
            { l: "Em alta", c: 3, active: true },
            { l: "Tradicionais", c: 8 },
            { l: "Especiais", c: 6 },
            { l: "Bebidas", c: 4 },
            { l: "Sobremesas", c: 2 },
          ].map(t => (
            <button key={t.l} style={{
              flexShrink: 0,
              padding: "8px 13px", borderRadius: 99,
              background: t.active ? "var(--fg)" : "var(--surface)",
              color: t.active ? "var(--fg-on-primary)" : "var(--fg)",
              border: `1px solid ${t.active ? "var(--fg)" : "var(--border)"}`,
              fontSize: 12.5, fontWeight: 600,
              whiteSpace: "nowrap",
              display: "inline-flex", alignItems: "center", gap: 5,
              letterSpacing: "-0.005em",
            }}>
              {t.l}
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                opacity: 0.6, fontWeight: 700,
              }}>{t.c}</span>
            </button>
          ))}
        </Stack>
      </div>

      {/* Section header */}
      <div style={{ padding: "8px 22px 4px" }}>
        <Stack direction="row" justify="space-between" align="center">
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Tradicionais · 8 produtos</div>
          <Stack direction="row" gap={4} align="center" style={{ color: "var(--fg-muted)" }}>
            <Icon name="sliders" size={13} strokeWidth={2} />
            <span style={{ fontSize: 11.5, fontWeight: 600 }}>Reordenar</span>
          </Stack>
        </Stack>
      </div>

      {/* Products list with drag handles */}
      <div style={{ padding: "12px 22px 26px", display: "flex", flexDirection: "column", gap: 8 }}>
        {loadErr ? <p data-testid="partner-menu-error">{loadErr}</p> : null}
        {(items.length > 0 ? items.map((item, i) => ({
          n: item.name,
          p: item.priceCents != null ? `R$ ${(item.priceCents / 100).toFixed(2).replace('.', ',')}` : '',
          sold: 0, on: true, icon: "pizza", tone: "warm",
        })) : [
          { n: "Margherita", p: "R$ 38,00", sold: 124, on: true, icon: "pizza", tone: "warm", tag: "+ Pedida" },
          { n: "Calabresa Artesanal", p: "R$ 42,00", sold: 89, on: true, icon: "pizza", tone: "amber" },
          { n: "Frutos do Mar", p: "R$ 62,00", sold: 62, on: true, icon: "fish", tone: "ocean", tag: "Da casa" },
          { n: "Quatro Queijos", p: "R$ 48,00", sold: 41, on: true, icon: "pizza", tone: "rose" },
          { n: "Portuguesa", p: "R$ 44,00", sold: 0, on: false, icon: "pizza", tone: "warm" },
        ]).map((p, i) => (
          <Card key={i} interactive onClick={p.n === "Margherita" ? onContinue : undefined} style={{
            padding: 12, borderRadius: 13,
            opacity: p.on ? 1 : 0.6,
          }}>
            <Stack direction="row" gap={10} align="center">
              <div style={{ color: "var(--fg-subtle)", display: "flex" }}>
                <Icon name="menu" size={16} strokeWidth={1.8} />
              </div>
              <PhotoSlot width={48} height={48} radius={11} tone={p.tone} icon={p.icon} />
              <Stack direction="column" gap={3} style={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" gap={5} align="center">
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{p.n}</span>
                  {p.tag && <Badge variant={p.tag === "Da casa" ? "success" : "primary"}>{p.tag}</Badge>}
                </Stack>
                <Stack direction="row" gap={8} align="center">
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--fg)" }}>{p.p}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>· {p.sold} vendidos · mês</span>
                </Stack>
              </Stack>
              <div style={{
                width: 36, height: 22, borderRadius: 99,
                background: p.on ? "var(--success)" : "var(--surface-3)",
                position: "relative", flexShrink: 0,
              }}>
                <div style={{
                  position: "absolute", top: 2,
                  left: p.on ? 16 : 2,
                  width: 18, height: 18, borderRadius: 99,
                  background: "white", boxShadow: "var(--shadow-xs)",
                }} />
              </div>
            </Stack>
          </Card>
        ))}

        <button style={{
          marginTop: 8,
          padding: 14, borderRadius: 14,
          background: "var(--surface)",
          border: "1px dashed var(--primary)",
          color: "var(--primary)",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          fontSize: 13, fontWeight: 700,
        }}>
          <Icon name="plus" size={16} strokeWidth={2.2} />
          Adicionar produto em Tradicionais
        </button>
      </div>
    </PhoneFrame>
  );
}

// PARTNER NEW PRODUCT — minimal create flow
export function ScreenPartnerNewProduct({ onContinue, onBack }) {
  const [pName, setPName] = useCatState('');
  const [priceReais, setPriceReais] = useCatState('');
  const [estId, setEstId] = useCatState(null);
  const [npBusy, setNpBusy] = useCatState(false);
  const [npErr, setNpErr] = useCatState('');
  useCatEffect(() => {
    listMine().then((m) => { if (m[0]) setEstId(m[0].id); }).catch(() => {});
  }, []);

  async function handleCreateProduct() {
    setNpBusy(true); setNpErr('');
    try {
      if (!estId) throw new Error('Cadastre o estabelecimento primeiro');
      await addProduct(estId, { name: pName, priceCents: Math.round(Number(priceReais) * 100) });
      onContinue();
    } catch (e) {
      setNpErr(e && e.message ? e.message : 'Falha de conexão');
    } finally {
      setNpBusy(false);
    }
  }

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Novo produto" subtitle="Comece pelo básico" />

      <div style={{ padding: "12px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 10,
        }}>Passo 1 de 3</div>

        <h2 style={{
          fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 600,
          letterSpacing: "-0.025em", lineHeight: 1.1,
          margin: "0 0 8px", color: "var(--fg)",
        }}>
          O que tu tá colocando<br/>no cardápio?
        </h2>
        <p style={{ fontSize: 13.5, color: "var(--fg-muted)", margin: "0 0 24px", lineHeight: 1.5 }}>
          Você pode adicionar variações e adicionais nos próximos passos.
        </p>

        <Stack direction="column" gap={14}>
          {/* Photo */}
          <div>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.16em", textTransform: "uppercase",
              color: "var(--fg-muted)", fontWeight: 500, marginBottom: 8,
            }}>Foto</div>
            <button style={{
              width: "100%", height: 160, borderRadius: 16,
              background: "var(--surface)",
              border: "1px dashed var(--border-strong)",
              color: "var(--fg-muted)",
              display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: 8,
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: 14,
                background: "var(--primary-soft)", color: "var(--primary)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon name="plus" size={22} strokeWidth={2} />
              </div>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--fg)" }}>Subir foto</span>
              <span style={{ fontSize: 11, color: "var(--fg-subtle)", fontWeight: 500 }}>
                JPG/PNG até 5MB · pelo menos 800×600
              </span>
            </button>
          </div>

          <InputGroup label="Nome do produto">
            <Input placeholder="Ex: Pizza Margherita" value={pName} onChange={(e) => setPName(e.target.value)} />
          </InputGroup>

          <InputGroup label="Descrição" hint="Conte ingredientes, preparo, diferenciais.">
            <Textarea placeholder="Ex: Molho de tomate fresco, mussarela de búfala..." />
          </InputGroup>

          <Stack direction="row" gap={10}>
            <InputGroup label="Preço base">
              <div style={{ position: "relative" }}>
                <span style={{
                  position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
                  fontSize: 14, fontWeight: 700, color: "var(--fg-subtle)",
                  fontFamily: "var(--font-mono)",
                }}>R$</span>
                <Input placeholder="0,00" style={{ paddingLeft: 42, fontWeight: 700, fontSize: 18, fontFamily: "var(--font-display)" }} value={priceReais} onChange={(e) => setPriceReais(e.target.value)} />
              </div>
            </InputGroup>
            <InputGroup label="Categoria">
              <Stack direction="row" gap={6} align="center" style={{
                padding: "13px 14px", borderRadius: 14,
                border: "1px solid var(--border)", background: "var(--surface)",
              }}>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: "var(--fg-subtle)" }}>Selecione</span>
                <Icon name="chevron-down" size={14} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            </InputGroup>
          </Stack>
        </Stack>
      </div>

      <div style={{ padding: "22px 22px 26px", display: "flex", gap: 10 }}>
        <Button variant="outline" size="lg" style={{ flex: 1 }} onClick={onBack}>Cancelar</Button>
        {npErr ? <p data-testid="partner-newproduct-error" style={{ color: 'var(--danger)', fontSize: 13, margin: '0 0 8px' }}>{npErr}</p> : null}
        <Button variant="primary" size="lg" rightIcon="arrow-right" style={{ flex: 1.4 }} data-testid="partner-newproduct-save" disabled={npBusy} onClick={handleCreateProduct}>
          {npBusy ? 'Salvando…' : 'Próximo · variações'}
        </Button>
      </div>
    </PhoneFrame>
  );
}

// PARTNER REVIEWS — store reviews
function ScreenPartnerReviews({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Avaliações" subtitle="Pizzaria do Mar · 120 avaliações" />

      {/* Summary */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{ padding: 20, borderRadius: 18 }}>
          <Stack direction="row" gap={20} align="center">
            <Stack direction="column" gap={2} align="flex-start">
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 48, fontWeight: 600,
                letterSpacing: "-0.04em", lineHeight: 1,
                color: "var(--fg)", fontVariantNumeric: "tabular-nums",
              }}>4,8</span>
              <Stack direction="row" gap={2}>
                {[1,2,3,4,5].map(n => (
                  <Icon key={n} name="star-filled" size={12} style={{ color: n <= 4 ? "oklch(72% 0.16 70)" : "oklch(72% 0.16 70 / 0.45)" }} />
                ))}
              </Stack>
              <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500, marginTop: 2 }}>
                + 8 este mês
              </span>
            </Stack>
            <Stack direction="column" gap={6} style={{ flex: 1 }}>
              {[
                { s: 5, p: 78 }, { s: 4, p: 15 }, { s: 3, p: 4 }, { s: 2, p: 2 }, { s: 1, p: 1 },
              ].map(r => (
                <Stack key={r.s} direction="row" gap={6} align="center">
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--fg-muted)", width: 8 }}>{r.s}</span>
                  <Icon name="star-filled" size={9} style={{ color: "oklch(72% 0.16 70)" }} />
                  <div style={{ flex: 1, height: 5, borderRadius: 99, background: "var(--surface-2)" }}>
                    <div style={{ width: `${r.p}%`, height: "100%", background: "oklch(72% 0.16 70)", borderRadius: 99 }} />
                  </div>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 10,
                    color: "var(--fg-muted)", width: 24, textAlign: "right",
                    fontWeight: 600,
                  }}>{r.p}%</span>
                </Stack>
              ))}
            </Stack>
          </Stack>
        </Card>
      </div>

      {/* Filter chips */}
      <div style={{ padding: "16px 22px 0", overflowX: "auto" }} className="u-hide-scroll">
        <Stack direction="row" gap={6}>
          {[
            { l: "Todas", on: true },
            { l: "Com foto", on: false },
            { l: "5 estrelas", on: false },
            { l: "Sem resposta", on: false },
          ].map(c => (
            <button key={c.l} style={{
              flexShrink: 0,
              padding: "7px 12px", borderRadius: 99,
              background: c.on ? "var(--fg)" : "var(--surface)",
              color: c.on ? "var(--fg-on-primary)" : "var(--fg-muted)",
              border: `1px solid ${c.on ? "var(--fg)" : "var(--border)"}`,
              fontSize: 12, fontWeight: 700,
              whiteSpace: "nowrap",
            }}>{c.l}</button>
          ))}
        </Stack>
      </div>

      {/* List */}
      <div style={{ padding: "16px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        {[
          { name: "Mariana R.", time: "agora", stars: 5, text: "A massa é maravilhosa! Margherita autêntica, manjericão fresquinho. Chegou quentinha. Recomendo demais.", reply: null },
          { name: "Pedro M.", time: "ontem", stars: 5, text: "Frutos do mar excepcional. Camarão fresco, generoso, ervas perfeitas. Premium mesmo.", reply: "Obrigado Pedro! Voltamos sempre 🐟" },
          { name: "Camila S.", time: "3 dias", stars: 4, text: "Boa pizza, mas chegou um pouco mais tarde que o estimado. Sabor ótimo.", reply: null },
        ].map((r, i) => (
          <Card key={i} style={{ padding: 14, borderRadius: 16 }}>
            <Stack direction="row" justify="space-between" align="flex-start" style={{ marginBottom: 8 }}>
              <Stack direction="row" gap={10} align="center">
                <div style={{
                  width: 34, height: 34, borderRadius: 99,
                  background: "var(--surface-2)", color: "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "var(--font-display)", fontSize: 12, fontWeight: 700,
                }}>{r.name.split(" ").map(s => s[0]).join("")}</div>
                <Stack direction="column" gap={1}>
                  <span style={{
                    fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 600,
                    letterSpacing: "-0.015em", color: "var(--fg)",
                  }}>{r.name}</span>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 10,
                    color: "var(--fg-subtle)", fontWeight: 500,
                  }}>{r.time}</span>
                </Stack>
              </Stack>
              <Stack direction="row" gap={1}>
                {[1,2,3,4,5].map(n => (
                  <Icon key={n} name="star-filled" size={11} style={{ color: n <= r.stars ? "oklch(72% 0.16 70)" : "oklch(90% 0.012 65)" }} />
                ))}
              </Stack>
            </Stack>
            <p style={{ fontSize: 12.5, color: "var(--fg)", lineHeight: 1.5, margin: "0 0 10px", fontWeight: 500 }}>
              {r.text}
            </p>
            {r.reply ? (
              <div style={{
                marginLeft: 16, paddingLeft: 14,
                borderLeft: "2px solid var(--primary)",
              }}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 9.5,
                  letterSpacing: "0.16em", textTransform: "uppercase",
                  color: "var(--primary)", fontWeight: 700,
                }}>Sua resposta</span>
                <p style={{ fontSize: 12, color: "var(--fg-muted)", lineHeight: 1.45, margin: "4px 0 0", fontStyle: "italic", fontWeight: 500 }}>
                  "{r.reply}"
                </p>
              </div>
            ) : (
              <Button variant="outline" size="sm" leftIcon="message-circle">
                Responder
              </Button>
            )}
          </Card>
        ))}
      </div>
    </PhoneFrame>
  );
}

// PARTNER SALES — detailed sales report
function ScreenPartnerSales({ onContinue, onBack }) {
  const bars = [124, 156, 98, 187, 234, 198, 312, 287, 198, 245, 267, 184, 308, 359];
  const max = Math.max(...bars);

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Vendas" subtitle="Pizzaria do Mar · 1–16 mai" right={<IconButton icon="copy" />} />

      {/* Period */}
      <div style={{ padding: "12px 22px 0" }}>
        <Stack direction="row" gap={0} style={{
          padding: 4, background: "var(--surface-2)", borderRadius: 12,
        }}>
          {[
            { l: "Hoje" }, { l: "Semana" }, { l: "Mês", active: true }, { l: "Ano" },
          ].map((t, i) => (
            <button key={i} style={{
              flex: 1, padding: "9px",
              fontSize: 12.5, fontWeight: 600,
              borderRadius: 9,
              background: t.active ? "var(--surface)" : "transparent",
              color: t.active ? "var(--fg)" : "var(--fg-muted)",
              boxShadow: t.active ? "var(--shadow-xs)" : "none",
            }}>{t.l}</button>
          ))}
        </Stack>
      </div>

      {/* Big numbers */}
      <div style={{ padding: "20px 22px 0" }}>
        <Card style={{
          padding: "22px",
          background: "var(--fg)",
          color: "var(--fg-on-primary)",
          borderColor: "transparent", borderRadius: 20,
          position: "relative", overflow: "hidden",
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
                fontFamily: "var(--font-display)", fontSize: 46, fontWeight: 600,
                letterSpacing: "-0.04em", lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}>R$ 24.180</span>
              <Badge variant="success" leftIcon="arrow-up">+ 24%</Badge>
            </Stack>

            {/* Bar chart */}
            <Stack direction="row" gap={3} align="flex-end" style={{ height: 80, marginBottom: 8 }}>
              {bars.map((b, i) => {
                const h = (b / max) * 100;
                const isToday = i === bars.length - 1;
                return (
                  <div key={i} style={{
                    flex: 1,
                    height: `${h}%`,
                    minHeight: 8,
                    borderRadius: 4,
                    background: isToday ? "oklch(80% 0.165 38)" : "oklch(100% 0 0 / 0.3)",
                  }} />
                );
              })}
            </Stack>
            <Stack direction="row" justify="space-between">
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, opacity: 0.55 }}>01 mai</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, opacity: 0.55 }}>16 mai</span>
            </Stack>
          </div>
        </Card>
      </div>

      {/* KPI cards */}
      <div style={{ padding: "16px 22px 0" }}>
        <Stack direction="row" gap={8}>
          {[
            { l: "Pedidos", v: "437", t: "+ 18%" },
            { l: "Ticket médio", v: "R$ 55", t: "+ 6%" },
            { l: "Cancelados", v: "8", t: "1,8%", neg: true },
          ].map((k, i) => (
            <Card key={i} style={{ flex: 1, padding: 12, borderRadius: 14 }}>
              <div style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 4,
              }}>{k.l}</div>
              <div style={{
                fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 600,
                letterSpacing: "-0.025em", color: "var(--fg)", lineHeight: 1.1,
                fontVariantNumeric: "tabular-nums",
              }}>{k.v}</div>
              <div style={{
                fontSize: 10.5, color: k.neg ? "var(--fg-muted)" : "var(--success-soft-fg)",
                fontWeight: 700, marginTop: 3,
              }}>{k.t}</div>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Hourly heatmap */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Horários quentes</div>
        <Card style={{ padding: 14, borderRadius: 14 }}>
          <Stack direction="row" gap={3} style={{ marginBottom: 8 }}>
            {[8, 12, 6, 18, 38, 92, 124, 156, 142, 87, 42, 18].map((v, i) => {
              const intensity = v / 156;
              return (
                <Stack key={i} direction="column" gap={4} style={{ flex: 1 }} align="center">
                  <div style={{
                    width: "100%", aspectRatio: "1/1.6",
                    borderRadius: 5,
                    background: `oklch(60% 0.165 38 / ${0.1 + intensity * 0.85})`,
                  }} />
                </Stack>
              );
            })}
          </Stack>
          <Stack direction="row" gap={3} justify="space-between">
            {["12h", "14h", "16h", "18h", "20h", "22h", "00h"].map(h => (
              <span key={h} style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>{h}</span>
            ))}
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block leftIcon="copy" onClick={onContinue}>
          Baixar relatório PDF
        </Button>
      </div>
    </PhoneFrame>
  );
}

// PARTNER SUPPORT — partner help center
function ScreenPartnerSupport({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Suporte" subtitle="Time LEVÔ Parceiros" />

      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{
          padding: 20, borderRadius: 20,
          background: "linear-gradient(135deg, var(--accent-soft), oklch(96% 0.015 195))",
          borderColor: "transparent",
        }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.2em", textTransform: "uppercase",
            color: "var(--accent-soft-fg)", fontWeight: 600, marginBottom: 10,
          }}>Atendimento dedicado</div>
          <h2 style={{
            fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 600,
            letterSpacing: "-0.025em", lineHeight: 1.1,
            margin: "0 0 14px", color: "var(--fg)",
          }}>Vamos resolver junto.</h2>
          <Stack direction="row" gap={8}>
            <Button variant="secondary" size="md" leftIcon="message-circle" onClick={onContinue}>
              Chat priority
            </Button>
            <Button variant="outline" size="md" leftIcon="phone">
              0800
            </Button>
          </Stack>
        </Card>
      </div>

      {/* Categories */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600, marginBottom: 12,
        }}>Categorias</div>

        <Stack direction="column" gap={8}>
          {[
            { i: "logo-pix", l: "Recebimento e PIX", s: "Comissão, atrasos, chave PIX" },
            { i: "shopping-bag", l: "Pedidos e operação", s: "Cancelamentos, recusas" },
            { i: "store", l: "Cardápio", s: "Adicionar produtos, fotos" },
            { i: "ticket", l: "Promoções e cupons", s: "Como criar, performance" },
            { i: "info", l: "Conta e dados",       s: "CNPJ, endereço, equipe" },
          ].map(r => (
            <Card key={r.l} interactive style={{ padding: 13, borderRadius: 13 }}>
              <Stack direction="row" gap={12} align="center">
                <div style={{
                  width: 38, height: 38, borderRadius: 11,
                  background: "var(--surface-2)", color: "var(--fg-muted)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon name={r.i} size={17} strokeWidth={1.8} />
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
                  <span style={{ fontSize: 11, color: "var(--fg-muted)", fontWeight: 500 }}>{r.s}</span>
                </Stack>
                <Icon name="chevron-right" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            </Card>
          ))}
        </Stack>
      </div>

      {/* Account manager */}
      <div style={{ padding: "22px 22px 26px" }}>
        <Card style={{
          padding: 16, borderRadius: 16,
          background: "var(--surface-2)", borderColor: "transparent",
        }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 48, height: 48, borderRadius: 99,
              background: "linear-gradient(135deg, oklch(85% 0.06 50), oklch(72% 0.16 42))",
              color: "white",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700,
            }}>BA</div>
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9.5,
                letterSpacing: "0.16em", textTransform: "uppercase",
                color: "var(--fg-subtle)", fontWeight: 600,
              }}>Seu gerente</span>
              <span style={{
                fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Bruno Andrade</span>
              <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                Responde até 4h em horário comercial
              </span>
            </Stack>
            <IconButton icon="message-circle" variant="solid" />
          </Stack>
        </Card>
      </div>
    </PhoneFrame>
  );
}

export {
  ScreenPartnerReviews, ScreenPartnerSales, ScreenPartnerSupport,
};
