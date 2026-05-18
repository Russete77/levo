import React from 'react';
import { useState as useStatePartnerPlus } from 'react';
import { useState as useCatState2, useEffect as useCatEffect2 } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, Input, InputGroup, Textarea, PhoneFrame, ScreenHeader, Stack } from '../components/UI.jsx';
import { listMine, getEstablishment, setHours, pauseEstablishment, requestBoost, updateProduct } from '../lib/catalog-api.js';

// ============================================================
// LEVÔ · Screens · Parceiro extras
// PartnerLogin, PartnerProduct (editor), PartnerSettings
// ============================================================


// ============================================================
// PARTNER LOGIN
// ============================================================

function ScreenPartnerLogin({ onContinue, onBack }) {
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
          <Badge variant="accent" leftIcon="store">Parceiro</Badge>
        </Stack>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--accent)", fontWeight: 600, marginBottom: 12,
        }}>
          Painel do estabelecimento
        </div>

        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: 34, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Vendas no<br/>
          <em style={{ fontStyle: "italic", color: "var(--accent)" }}>seu ritmo</em>.
        </h1>

        <p style={{ fontSize: 14.5, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px" }}>
          Receba pedidos da ilha inteira, gerencie cardápio, acompanhe vendas.
        </p>

        <Stack direction="column" gap={16}>
          <InputGroup label="CNPJ ou email">
            <Input defaultValue="contato@pizzariadomar.com.br" placeholder="seu-email@dominio.com" />
          </InputGroup>
          <InputGroup label="Senha">
            <Input type="password" defaultValue="••••••••••" placeholder="Sua senha" />
          </InputGroup>
        </Stack>

        <Stack direction="row" justify="space-between" align="center" style={{ marginTop: 12, marginBottom: 22 }}>
          <Stack direction="row" gap={6} align="center">
            <div style={{
              width: 16, height: 16, borderRadius: 4,
              background: "var(--primary)", color: "white",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="check" size={11} strokeWidth={3} />
            </div>
            <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 600 }}>Manter conectado</span>
          </Stack>
          <span style={{ fontSize: 12.5, color: "var(--primary)", fontWeight: 700 }}>Esqueci a senha</span>
        </Stack>

        <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={onContinue}>
          Entrar no painel
        </Button>

        {/* Become partner CTA */}
        <Card style={{
          marginTop: 28, padding: 16,
          background: "var(--accent-soft)",
          borderColor: "transparent",
          borderRadius: 16,
        }}>
          <Stack direction="row" gap={14} align="center">
            <div style={{
              width: 48, height: 48, borderRadius: 14,
              background: "var(--surface)", color: "var(--accent)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="store" size={22} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Quero cadastrar minha loja</span>
              <span style={{ fontSize: 11.5, color: "var(--accent-soft-fg)", fontWeight: 600 }}>
                Comissão de 8% · sem mensalidade
              </span>
            </Stack>
            <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--accent-soft-fg)" }} />
          </Stack>
        </Card>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// PARTNER PRODUCT — menu item editor
// ============================================================

export function ScreenPartnerProduct({ onContinue, onBack }) {
  const [available, setAvailable] = useStatePartnerPlus(true);
  const [ppEstId, setPpEstId] = useCatState2(null);
  const [ppPid, setPpPid] = useCatState2(null);
  const [ppMsg, setPpMsg] = useCatState2('');
  useCatEffect2(() => {
    let alive = true;
    (async () => {
      try {
        const mine = await listMine();
        if (!alive || !mine[0]) return;
        const detail = await getEstablishment(mine[0].id);
        if (!alive) return;
        setPpEstId(mine[0].id);
        if (detail.products && detail.products[0]) setPpPid(detail.products[0].id);
      } catch { /* keep screen alive; static fallback */ }
    })();
    return () => { alive = false; };
  }, []);

  async function handleSaveProduct() {
    setPpMsg('');
    if (!ppEstId || !ppPid) { setPpMsg('Nenhum produto carregado'); return; }
    try {
      await updateProduct(ppEstId, ppPid, { active: true });
      onContinue();
    } catch (e) {
      setPpMsg(e && e.message ? e.message : 'Falha de conexão');
    }
  }

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader
        onBack={onBack}
        title="Editar produto"
        subtitle="Margherita · #PM-001"
        right={
          <Stack direction="row" gap={8}>
            <IconButton icon="more" />
          </Stack>
        }
      />

      {/* Cover photo with slot */}
      <div style={{ padding: "12px 22px 0" }}>
        <div style={{
          position: "relative", height: 180, borderRadius: 18,
          background: "linear-gradient(135deg, oklch(88% 0.06 50), oklch(75% 0.13 45))",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "var(--primary)", overflow: "hidden",
        }}>
          <Icon name="pizza" size={80} strokeWidth={1.2} style={{ opacity: 0.5 }} />
          <button style={{
            position: "absolute", bottom: 12, right: 12,
            padding: "8px 14px", borderRadius: 99,
            background: "oklch(100% 0 0 / 0.95)",
            backdropFilter: "blur(8px)",
            color: "var(--fg)",
            display: "flex", alignItems: "center", gap: 6,
            fontSize: 12, fontWeight: 700,
            boxShadow: "var(--shadow-sm)",
          }}>
            <Icon name="edit" size={14} strokeWidth={2} />
            Trocar foto
          </button>
          <div style={{
            position: "absolute", top: 12, left: 12,
            padding: "4px 10px", borderRadius: 99,
            background: "oklch(100% 0 0 / 0.95)",
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.12em", color: "var(--fg-muted)",
            fontWeight: 600,
          }}>800 × 600 · jpg</div>
        </div>
      </div>

      {/* Availability toggle */}
      <div style={{ padding: "16px 22px 0" }}>
        <Card style={{
          padding: "12px 14px", borderRadius: 14,
          background: available ? "var(--success-soft)" : "var(--surface-2)",
          borderColor: "transparent",
        }}>
          <Stack direction="row" justify="space-between" align="center">
            <Stack direction="row" gap={11} align="center">
              <div style={{
                width: 8, height: 8, borderRadius: 99,
                background: available ? "var(--success)" : "var(--fg-subtle)",
              }} />
              <Stack direction="column" gap={1}>
                <span style={{
                  fontSize: 13.5, fontWeight: 700,
                  color: available ? "var(--success-soft-fg)" : "var(--fg)",
                }}>
                  {available ? "Disponível no cardápio" : "Esgotado · oculto"}
                </span>
                <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                  124 vendidas este mês
                </span>
              </Stack>
            </Stack>
            <button onClick={() => setAvailable(!available)} style={{
              width: 44, height: 26,
              borderRadius: 99,
              background: available ? "var(--success)" : "var(--border-strong)",
              position: "relative",
              transition: "all 140ms",
            }}>
              <div style={{
                position: "absolute", top: 2,
                left: available ? 20 : 2,
                width: 22, height: 22, borderRadius: 99,
                background: "white",
                boxShadow: "var(--shadow-xs)",
                transition: "left 140ms",
              }} />
            </button>
          </Stack>
        </Card>
      </div>

      {/* Basic info */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Básico</div>

        <Stack direction="column" gap={14}>
          <InputGroup label="Nome">
            <Input defaultValue="Margherita" placeholder="Nome do produto" />
          </InputGroup>
          <InputGroup label="Descrição" hint="Conta a história. Apetite começa pela palavra.">
            <Textarea defaultValue="Molho de tomate fresco, mussarela de búfala, manjericão do quintal e azeite extra-virgem italiano. Massa fina assada em forno a lenha." />
          </InputGroup>

          <Stack direction="row" gap={10}>
            <InputGroup label="Preço base">
              <div style={{ position: "relative" }}>
                <span style={{
                  position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
                  fontSize: 14, fontWeight: 700, color: "var(--fg-subtle)",
                  fontFamily: "var(--font-mono)",
                }}>R$</span>
                <Input defaultValue="38,00" placeholder="0,00" style={{ paddingLeft: 42, fontWeight: 700 }} />
              </div>
            </InputGroup>
            <InputGroup label="Categoria">
              <Stack direction="row" gap={6} align="center" style={{
                padding: "13px 14px", borderRadius: 14,
                border: "1px solid var(--border)", background: "var(--surface)",
              }}>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: "var(--fg)" }}>
                  Pizzas tradicionais
                </span>
                <Icon name="chevron-down" size={14} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
              </Stack>
            </InputGroup>
          </Stack>
        </Stack>
      </div>

      {/* Tags */}
      <div style={{ padding: "20px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 10 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Tags</div>
          <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 600 }}>2 / 4 selecionadas</span>
        </Stack>
        <Stack direction="row" gap={6} style={{ flexWrap: "wrap" }}>
          {[
            { l: "Vegetariana", on: true,  i: "leaf" },
            { l: "+ Pedida",    on: true,  i: "flame" },
            { l: "Vegana",      on: false, i: "leaf" },
            { l: "Sem glúten",  on: false, i: "wind" },
            { l: "Picante",     on: false, i: "flame" },
            { l: "Especial",    on: false, i: "sparkles" },
          ].map(t => (
            <button key={t.l} style={{
              padding: "8px 12px", borderRadius: 99,
              border: `1px solid ${t.on ? "var(--primary)" : "var(--border)"}`,
              background: t.on ? "var(--primary-soft)" : "var(--surface)",
              color: t.on ? "var(--primary)" : "var(--fg-muted)",
              fontSize: 12.5, fontWeight: 600,
              display: "inline-flex", alignItems: "center", gap: 5,
              letterSpacing: "-0.005em",
            }}>
              <Icon name={t.i} size={12} strokeWidth={2} />
              {t.l}
            </button>
          ))}
        </Stack>
      </div>

      {/* Variations summary */}
      <div style={{ padding: "20px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Variações</div>
          <span style={{ fontSize: 11.5, color: "var(--primary)", fontWeight: 700 }}>+ Adicionar grupo</span>
        </Stack>

        <Card style={{ padding: 14, marginBottom: 10, borderRadius: 14 }}>
          <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 8 }}>
            <Stack direction="row" gap={8} align="center">
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Tamanho</span>
              <Badge variant="primary">Obrigatório</Badge>
            </Stack>
            <Icon name="edit" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
          <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
            3 opções · Pequena, Média, Grande
          </span>
        </Card>

        <Card style={{ padding: 14, borderRadius: 14 }}>
          <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 8 }}>
            <Stack direction="row" gap={8} align="center">
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>Adicionais</span>
              <Badge variant="neutral">Até 3</Badge>
            </Stack>
            <Icon name="edit" size={15} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
          </Stack>
          <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>
            3 opções · Mussarela, Borda, Azeitona
          </span>
        </Card>
      </div>

      {/* Save bar */}
      <div style={{ padding: "22px 22px 26px", display: "flex", gap: 10, flexDirection: "column" }}>
        {ppMsg ? <p data-testid="partner-product-msg" style={{ color: 'var(--danger)', fontSize: 13, margin: '8px 0 0' }}>{ppMsg}</p> : null}
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="outline" size="lg" style={{ flex: 1 }}>Descartar</Button>
          <Button variant="primary" size="lg" leftIcon="check" style={{ flex: 1.5 }} data-testid="partner-product-save" onClick={handleSaveProduct}>
            Salvar alterações
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// PARTNER SETTINGS — operating hours, payment, etc
// ============================================================

export function ScreenPartnerSettings({ onContinue, onBack }) {
  const [estId, setEstId] = useCatState2(null);
  const [stBusy, setStBusy] = useCatState2(false);
  const [stMsg, setStMsg] = useCatState2('');
  useCatEffect2(() => {
    listMine().then((m) => { if (m[0]) setEstId(m[0].id); }).catch(() => {});
  }, []);

  async function doPause(minutes) {
    setStBusy(true); setStMsg('');
    try { await pauseEstablishment(estId, minutes); setStMsg('Pausado por ' + minutes + ' min'); }
    catch (e) { setStMsg(e && e.message ? e.message : 'Falha de conexão'); }
    finally { setStBusy(false); }
  }
  async function doBoost(plan) {
    setStBusy(true); setStMsg('');
    try { await requestBoost(estId, plan); setStMsg('Boost ' + plan + ' solicitado'); }
    catch (e) { setStMsg(e && e.message ? e.message : 'Falha de conexão'); }
    finally { setStBusy(false); }
  }
  async function saveHours() {
    setStBusy(true); setStMsg('');
    try { await setHours(estId, { '1': [{ open: '08:00', close: '18:00' }] }); setStMsg('Horário salvo'); }
    catch (e) { setStMsg(e && e.message ? e.message : 'Falha de conexão'); }
    finally { setStBusy(false); }
  }

  const days = [
    { d: "Seg", open: "18:00", close: "23:30", on: true },
    { d: "Ter", open: "18:00", close: "23:30", on: true },
    { d: "Qua", open: "18:00", close: "23:30", on: true },
    { d: "Qui", open: "18:00", close: "23:30", on: true },
    { d: "Sex", open: "18:00", close: "00:00", on: true },
    { d: "Sáb", open: "12:00", close: "00:00", on: true },
    { d: "Dom", open: "12:00", close: "23:00", on: false },
  ];

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <ScreenHeader onBack={onBack} title="Configurações da loja" />

      {/* Store info card */}
      <div style={{ padding: "12px 22px 0" }}>
        <Card style={{ padding: 16, borderRadius: 18 }}>
          <Stack direction="row" gap={14} align="center" style={{ marginBottom: 14 }}>
            <div style={{
              width: 64, height: 64, borderRadius: 16,
              background: "linear-gradient(135deg, oklch(88% 0.06 50), oklch(75% 0.13 45))",
              color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="pizza" size={32} strokeWidth={1.4} />
            </div>
            <Stack direction="column" gap={3} style={{ flex: 1 }}>
              <Stack direction="row" gap={5} align="center">
                <span style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 17, fontWeight: 600,
                  letterSpacing: "-0.02em", color: "var(--fg)",
                }}>Pizzaria do Mar</span>
                <Icon name="badge-check" size={15} strokeWidth={2} style={{ color: "var(--success)" }} />
              </Stack>
              <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 500 }}>
                Italiana · Pizza · Rua Getúlio Vargas, 89
              </span>
              <Stack direction="row" gap={8} style={{ marginTop: 4 }}>
                <Badge variant="success" leftIcon="circle-dot">Aberto</Badge>
                <Badge variant="primary" leftIcon="flame">Popular</Badge>
              </Stack>
            </Stack>
          </Stack>
          <Button variant="outline" size="sm" block leftIcon="edit">
            Editar informações
          </Button>
        </Card>
      </div>

      {/* Operating hours */}
      <div style={{ padding: "22px 22px 0" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 12 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--fg-subtle)", fontWeight: 600,
          }}>Horário de funcionamento</div>
          <Icon name="copy" size={14} strokeWidth={2} style={{ color: "var(--fg-muted)" }} />
        </Stack>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {days.map((d, i, arr) => (
            <Stack key={d.d} direction="row" gap={12} align="center" style={{
              padding: "11px 16px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
              opacity: d.on ? 1 : 0.5,
            }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 11,
                fontWeight: 700, color: "var(--fg)", width: 30,
                letterSpacing: "0.06em",
              }}>{d.d.toUpperCase()}</span>
              <Stack direction="row" gap={6} align="center" style={{ flex: 1 }}>
                {d.on ? (
                  <>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 12,
                      fontWeight: 600, color: "var(--fg)",
                      fontVariantNumeric: "tabular-nums",
                    }}>{d.open}</span>
                    <span style={{ fontSize: 11, color: "var(--fg-subtle)" }}>→</span>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 12,
                      fontWeight: 600, color: "var(--fg)",
                      fontVariantNumeric: "tabular-nums",
                    }}>{d.close}</span>
                  </>
                ) : (
                  <span style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 500, fontStyle: "italic" }}>
                    Fechado
                  </span>
                )}
              </Stack>
              <div style={{
                width: 36, height: 22, borderRadius: 99,
                background: d.on ? "var(--success)" : "var(--surface-3)",
                position: "relative",
              }}>
                <div style={{
                  position: "absolute", top: 2,
                  left: d.on ? 16 : 2,
                  width: 18, height: 18, borderRadius: 99,
                  background: "white",
                  boxShadow: "var(--shadow-xs)",
                }} />
              </div>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Delivery settings */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Entrega</div>
        <Card style={{ padding: 0, borderRadius: 16 }}>
          {[
            { l: "Tempo médio de preparo", v: "22 min", i: "clock" },
            { l: "Frete sugerido",         v: "R$ 8,00", i: "bike", note: "Calculado por distância" },
            { l: "Pedido mínimo",          v: "R$ 25,00", i: "shopping-bag" },
            { l: "Frete grátis acima de",  v: "R$ 80,00", i: "ticket", note: "Sugerido pelo LEVÔ" },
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
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)" }}>{r.l}</span>
                {r.note && <span style={{ fontSize: 11, color: "var(--fg-subtle)", fontWeight: 500 }}>{r.note}</span>}
              </Stack>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
                fontVariantNumeric: "tabular-nums",
              }}>{r.v}</span>
            </Stack>
          ))}
        </Card>
      </div>

      {/* Payment / PIX */}
      <div style={{ padding: "22px 22px 0" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 12,
        }}>Recebimento</div>
        <Card style={{
          padding: 16,
          background: "var(--success-soft)",
          borderColor: "transparent",
          borderRadius: 16,
        }}>
          <Stack direction="row" gap={14} align="center">
            <div style={{
              width: 48, height: 48, borderRadius: 14,
              background: "var(--surface)", color: "var(--success-soft-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="logo-pix" size={24} strokeWidth={1.8} />
            </div>
            <Stack direction="column" gap={2} style={{ flex: 1 }}>
              <span style={{
                fontFamily: "var(--font-display)",
                fontSize: 14, fontWeight: 600,
                letterSpacing: "-0.015em", color: "var(--fg)",
              }}>PIX automático · diário</span>
              <span style={{ fontSize: 11.5, color: "var(--success-soft-fg)", fontWeight: 600, fontFamily: "var(--font-mono)" }}>
                CNPJ · 33.***.***/0001-89
              </span>
            </Stack>
            <Icon name="chevron-right" size={16} strokeWidth={2} style={{ color: "var(--success-soft-fg)" }} />
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        {stMsg ? <p data-testid="partner-settings-msg" style={{ fontSize: 13, color: 'var(--fg-muted)', margin: '0 0 10px' }}>{stMsg}</p> : null}
        <Button variant="primary" size="lg" block disabled={stBusy} onClick={saveHours}>
          {stBusy ? 'Salvando…' : 'Salvar configurações'}
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenPartnerLogin };
