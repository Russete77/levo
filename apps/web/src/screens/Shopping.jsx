import React from 'react';
import { useState as useStateShopping } from 'react';
import { useState as useShopCat, useEffect as useShopEffect } from 'react';
import { Icon } from '../components/Icon.jsx';
import { IconButton, Badge, Card, Input, Textarea, PhoneFrame, Stack, Divider, PhotoSlot } from '../components/UI.jsx';
import { listCatalog, getEstablishment, getProduct } from '../lib/catalog-api.js';

// ============================================================
// LEVÔ · Screens · Shopping
// Home, Merchant, Product
// ============================================================


// ============================================================
// HOME — list of merchants in "Comida"
// ============================================================

export function ScreenHome({ onContinue, onBack }) {
  const [activeChip, setActiveChip] = useStateShopping("all");

  const [remote, setRemote] = useShopCat(null); // null = not loaded yet
  useShopEffect(() => {
    let alive = true;
    listCatalog({ category: activeChip === 'all' ? undefined : activeChip })
      .then((list) => { if (alive) setRemote(list); })
      .catch(() => { if (alive) setRemote([]); }); // [] -> keep static fallback
    return () => { alive = false; };
  }, [activeChip]);

  const chips = [
    { id: "all",   label: "Tudo" },
    { id: "pizza", label: "Pizza", icon: "pizza" },
    { id: "burger",label: "Hambúrguer", icon: "beef" },
    { id: "sea",   label: "Frutos do mar", icon: "fish" },
    { id: "br",    label: "Brasileiro", icon: "soup" },
  ];

  const merchants = [
    {
      id: "p1",
      name: "Pizzaria do Mar",
      cuisine: "Italiana · Pizza",
      price: "R$ 25–75",
      rating: "4,8",
      reviews: "120",
      time: "25–35",
      fee: "R$ 8",
      dist: "400m",
      tone: "warm",
      icon: "pizza",
      tags: ["verified", "popular"],
      featured: true,
    },
    {
      id: "p2",
      name: "Burger da Praia",
      cuisine: "Hambúrguer · Lanches",
      price: "R$ 22–48",
      rating: "4,9",
      reviews: "98",
      time: "20–30",
      fee: "R$ 6",
      dist: "250m",
      tone: "amber",
      icon: "beef",
      tags: ["verified", "top"],
    },
    {
      id: "p3",
      name: "Peixe da Ilha",
      cuisine: "Frutos do mar · Captura fresca",
      price: "R$ 35–90",
      rating: "4,7",
      reviews: "64",
      time: "30–45",
      fee: "R$ 10",
      dist: "650m",
      tone: "ocean",
      icon: "fish",
      tags: ["verified"],
    },
  ];

  const shown = remote && remote.length > 0
    ? remote.map((e) => ({
        id: e.id, name: e.name, cuisine: e.category || '',
        tags: e.boostPlan ? ['verified'] : [], _open: e.open,
        tone: 'warm', icon: 'pizza',
        rating: '', reviews: '', time: '', fee: '', dist: '', price: '',
      }))
    : merchants; // existing hardcoded array = offline fallback

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      {/* Header */}
      <div style={{ padding: "12px 22px 14px", background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
        <Stack direction="row" gap={10} align="center" style={{ marginBottom: 16 }}>
          <IconButton icon="arrow-left" onClick={onBack} />
          <Stack direction="column" gap={1} align="flex-start" style={{ flex: 1, paddingLeft: 4 }}>
            <Stack direction="row" gap={5} align="center">
              <Icon name="map-pin" size={13} strokeWidth={2} style={{ color: "var(--primary)" }} />
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--fg-muted)", fontWeight: 600,
              }}>
                Pousada do Mar · Qt 7
              </span>
            </Stack>
            <div style={{
              fontFamily: "var(--font-display)",
              fontSize: 22, fontWeight: 600,
              letterSpacing: "-0.025em", lineHeight: 1,
              color: "var(--fg)",
            }}>
              Comida
            </div>
          </Stack>
          <IconButton icon="sliders" dot />
        </Stack>

        {/* Search */}
        <div style={{ position: "relative" }}>
          <Icon name="search" size={17} strokeWidth={2} style={{
            position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
            color: "var(--fg-subtle)",
          }} />
          <Input placeholder="Buscar lugares, pratos, marcas…" style={{ paddingLeft: 42 }} />
        </div>
      </div>

      {/* Filter chips */}
      <div style={{ padding: "14px 0 6px", overflowX: "auto" }} className="u-hide-scroll">
        <Stack direction="row" gap={8} style={{ padding: "0 22px" }}>
          {chips.map(c => {
            const isActive = activeChip === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setActiveChip(c.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "8px 14px", borderRadius: 99,
                  fontSize: 13, fontWeight: 600,
                  letterSpacing: "-0.005em",
                  whiteSpace: "nowrap",
                  background: isActive ? "var(--fg)" : "var(--surface)",
                  color: isActive ? "var(--fg-on-primary)" : "var(--fg)",
                  border: `1px solid ${isActive ? "var(--fg)" : "var(--border)"}`,
                  transition: "all 140ms",
                  flexShrink: 0,
                }}
              >
                {c.icon && <Icon name={c.icon} size={14} strokeWidth={1.8} />}
                {c.label}
              </button>
            );
          })}
        </Stack>
      </div>

      {/* Featured row — large card */}
      <div style={{ padding: "14px 22px 8px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.18em", textTransform: "uppercase",
          color: "var(--fg-subtle)", fontWeight: 600,
          marginBottom: 10,
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <span>Em destaque na ilha</span>
          <Stack direction="row" gap={4} align="center" style={{ color: "var(--fg-muted)" }}>
            <Icon name="arrows-up-down" size={12} strokeWidth={2} />
            <span style={{ fontSize: 10, letterSpacing: "0.1em" }}>Recomendados</span>
          </Stack>
        </div>
      </div>

      {/* Hero merchant — Pizzaria do Mar */}
      <div style={{ padding: "0 22px 14px" }}>
        <Card interactive onClick={() => { window.__levoEstId = merchants[0].id; onContinue(merchants[0].id); }} style={{ borderRadius: 18 }}>
          {/* Cover */}
          <div style={{
            position: "relative", height: 160,
            background: "linear-gradient(135deg, oklch(88% 0.06 50), oklch(78% 0.12 45))",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "oklch(38% 0.13 38)",
          }}>
            <Icon name="pizza" size={72} strokeWidth={1.2} style={{ opacity: 0.4 }} />

            {/* Top-left tags */}
            <Stack direction="row" gap={6} style={{ position: "absolute", top: 14, left: 14 }}>
              <Badge variant="solid" leftIcon="badge-check" style={{
                background: "oklch(100% 0 0)", color: "var(--success-soft-fg)",
              }}>Verificado</Badge>
              <Badge variant="brand" leftIcon="flame">Popular</Badge>
            </Stack>

            {/* Top-right fav */}
            <button style={{
              position: "absolute", top: 14, right: 14,
              width: 36, height: 36, borderRadius: 99,
              background: "oklch(100% 0 0 / 0.95)",
              backdropFilter: "blur(8px)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "var(--fg)",
            }}>
              <Icon name="heart" size={17} />
            </button>
          </div>

          {/* Info */}
          <div style={{ padding: "16px 18px 18px" }}>
            <Stack direction="row" align="flex-start" gap={10} style={{ marginBottom: 6 }}>
              <Stack direction="column" gap={3} style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 19, fontWeight: 600,
                  letterSpacing: "-0.02em",
                  color: "var(--fg)",
                  display: "flex", alignItems: "center", gap: 6,
                }}>
                  Pizzaria do Mar
                  <Icon name="badge-check" size={16} strokeWidth={2} style={{ color: "var(--success)" }} />
                </div>
                <div style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                  Italiana · Pizza · Massa artesanal
                </div>
              </Stack>
              <Stack direction="row" gap={4} align="center" style={{
                padding: "4px 8px", borderRadius: 8,
                background: "var(--surface-2)",
              }}>
                <Icon name="star-filled" size={13} style={{ color: "oklch(72% 0.16 70)" }} />
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)" }}>4,8</span>
              </Stack>
            </Stack>

            <Stack direction="row" gap={14} style={{
              marginTop: 12, paddingTop: 12,
              borderTop: "1px solid var(--border)",
            }}>
              <Stack direction="column" gap={2}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--fg-subtle)", fontWeight: 600 }}>
                  Entrega
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--success-soft-fg)" }}>25–35 min</div>
              </Stack>
              <Stack direction="column" gap={2}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--fg-subtle)", fontWeight: 600 }}>
                  Frete
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)" }}>R$ 8,00</div>
              </Stack>
              <Stack direction="column" gap={2}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--fg-subtle)", fontWeight: 600 }}>
                  Distância
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--fg)" }}>400 m</div>
              </Stack>
            </Stack>
          </div>
        </Card>
      </div>

      {/* Other merchants */}
      {remote !== null && (
        <div data-testid="home-loaded" style={{ padding: "0 22px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
          {shown.map(m => (
            <Card key={m.id} interactive onClick={() => { window.__levoEstId = m.id; onContinue(m.id); }} style={{
              padding: 12, borderRadius: 16,
            }}>
              <Stack direction="row" gap={12} align="center">
                <PhotoSlot width={72} height={72} radius={12} tone={m.tone} icon={m.icon} />
                <Stack direction="column" gap={4} style={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" gap={6} align="center">
                    <span style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 15.5, fontWeight: 600,
                      letterSpacing: "-0.02em",
                      color: "var(--fg)",
                    }}>{m.name}</span>
                    <Icon name="badge-check" size={14} strokeWidth={2} style={{ color: "var(--success)" }} />
                  </Stack>
                  <div style={{ fontSize: 12, color: "var(--fg-muted)", fontWeight: 500 }}>{m.cuisine}</div>
                  <Stack direction="row" gap={10} style={{ marginTop: 2 }}>
                    <Stack direction="row" gap={3} align="center">
                      <Icon name="star-filled" size={11} style={{ color: "oklch(72% 0.16 70)" }} />
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--fg)" }}>{m.rating}</span>
                    </Stack>
                    <Stack direction="row" gap={3} align="center" style={{ color: "var(--fg-muted)" }}>
                      <Icon name="clock" size={11} strokeWidth={2} />
                      <span style={{ fontSize: 11.5, fontWeight: 600 }}>{m.time} min</span>
                    </Stack>
                    <Stack direction="row" gap={3} align="center" style={{ color: "var(--fg-muted)" }}>
                      <Icon name="footprints" size={11} strokeWidth={2} />
                      <span style={{ fontSize: 11.5, fontWeight: 600 }}>{m.dist}</span>
                    </Stack>
                  </Stack>
                </Stack>
              </Stack>
            </Card>
          ))}
        </div>
      )}

      <div style={{ height: 24 }} />
    </PhoneFrame>
  );
}

// ============================================================
// MERCHANT — Pizzaria do Mar detail
// ============================================================

export function ScreenMerchant({ onContinue, onBack }) {
  const [tab, setTab] = useStateShopping("hot");

  const [detail, setDetail] = useShopCat(null);
  const [merr, setMerr] = useShopCat('');
  useShopEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoEstId) || null;
    if (!id) { return; }
    getEstablishment(id)
      .then((d) => { if (alive) setDetail(d); })
      .catch((e) => { if (alive) setMerr(e && e.message ? e.message : 'Falha de conexão'); });
    return () => { alive = false; };
  }, []);

  const tabs = [
    { id: "hot",  label: "Em alta" },
    { id: "trad", label: "Tradicionais" },
    { id: "spec", label: "Especiais" },
    { id: "drink",label: "Bebidas" },
    { id: "sweet",label: "Sobremesas" },
  ];

  const products = [
    { id: "marg", name: "Margherita", desc: "Molho de tomate fresco, mussarela de búfala, manjericão do quintal e azeite extra-virgem.", price: "R$ 38,00", tag: "+ pedida", icon: "pizza", tone: "warm" },
    { id: "cala", name: "Calabresa Artesanal", desc: "Calabresa fatiada, cebola roxa caramelizada, mussarela e azeitona preta.", price: "R$ 42,00", icon: "pizza", tone: "amber", qty: 1 },
    { id: "fmar", name: "Frutos do Mar", desc: "Camarão, lula, mexilhão da ilha, mussarela e ervas frescas. Receita exclusiva.", price: "R$ 62,00", tag: "da casa", icon: "fish", tone: "ocean" },
  ];

  return (
    <PhoneFrame statusBarTone="light" scrollable>
      {/* Cover */}
      <div style={{
        position: "relative",
        height: 230,
        marginTop: -50,
        background: "linear-gradient(135deg, oklch(85% 0.08 50), oklch(72% 0.16 42))",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "oklch(98% 0.005 75)",
      }}>
        <Icon name="pizza" size={110} strokeWidth={1.2} style={{ opacity: 0.5 }} />
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(180deg, oklch(20% 0.02 60 / 0.5) 0%, transparent 40%, transparent 70%, oklch(20% 0.02 60 / 0.15) 100%)",
        }} />

        <Stack direction="row" justify="space-between" align="center" style={{
          position: "absolute", top: 70, left: 0, right: 0,
          padding: "0 20px", zIndex: 5,
        }}>
          <IconButton icon="arrow-left" variant="glass" onClick={onBack} />
          <Stack direction="row" gap={8}>
            <IconButton icon="heart" variant="glass" />
            <IconButton icon="share" variant="glass" />
          </Stack>
        </Stack>
      </div>

      {/* Info card floating */}
      <div style={{
        margin: "-32px 18px 0",
        background: "var(--surface)",
        borderRadius: 22,
        padding: "20px 20px 18px",
        boxShadow: "var(--shadow-lg)",
        position: "relative",
        zIndex: 5,
      }}>
        <Stack direction="row" gap={10} align="center" style={{ marginBottom: 6 }}>
          <h2 style={{
            fontFamily: "var(--font-display)",
            fontSize: 26, fontWeight: 600,
            letterSpacing: "-0.025em", lineHeight: 1.05,
            margin: 0, color: "var(--fg)",
            flex: 1,
          }}>
            {detail ? detail.establishment.name : 'Pizzaria do Mar'}
          </h2>
          <Icon name="badge-check" size={20} strokeWidth={2} style={{ color: "var(--success)" }} />
        </Stack>
        <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: "0 0 16px", fontWeight: 500 }}>
          Italiana · Pizza · Massa artesanal · Vila do Abraão
        </p>
        {merr && <p data-testid="merchant-error">{merr}</p>}

        <Stack direction="row" gap={14} style={{
          paddingTop: 14, borderTop: "1px solid var(--border)",
        }}>
          <Stack direction="column" gap={3} style={{ flex: 1 }}>
            <Stack direction="row" gap={4} align="center">
              <Icon name="star-filled" size={13} style={{ color: "oklch(72% 0.16 70)" }} />
              <span style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>4,8</span>
              <span style={{ fontSize: 11, color: "var(--fg-subtle)", fontWeight: 500 }}>(120)</span>
            </Stack>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--fg-subtle)", fontWeight: 600 }}>
              Avaliação
            </div>
          </Stack>
          <Stack direction="column" gap={3} style={{ flex: 1 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--success-soft-fg)" }}>25–35 min</span>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--fg-subtle)", fontWeight: 600 }}>
              Entrega
            </div>
          </Stack>
          <Stack direction="column" gap={3} style={{ flex: 1 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>R$ 8,00</span>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--fg-subtle)", fontWeight: 600 }}>
              Frete
            </div>
          </Stack>
        </Stack>

        <Stack direction="row" gap={6} style={{ marginTop: 14 }}>
          <Badge variant="success" leftIcon="circle-dot">Aberto agora</Badge>
          <Badge variant="primary" leftIcon="flame">Popular</Badge>
        </Stack>
      </div>

      {/* Menu nav */}
      <div style={{
        background: "var(--surface)",
        padding: "20px 0 0",
        marginTop: 18,
        borderBottom: "1px solid var(--border)",
      }}>
        <div style={{ overflowX: "auto" }} className="u-hide-scroll">
          <Stack direction="row" gap={6} style={{ padding: "0 22px 14px" }}>
            {tabs.map(t => {
              const isA = tab === t.id;
              return (
                <button key={t.id} onClick={() => setTab(t.id)} style={{
                  padding: "9px 14px", borderRadius: 99,
                  fontSize: 13, fontWeight: 600,
                  whiteSpace: "nowrap", flexShrink: 0,
                  background: isA ? "var(--fg)" : "transparent",
                  color: isA ? "var(--fg-on-primary)" : "var(--fg-muted)",
                  letterSpacing: "-0.005em",
                  transition: "all 140ms",
                }}>
                  {t.label}
                </button>
              );
            })}
          </Stack>
        </div>
      </div>

      {/* Section */}
      <div style={{ padding: "20px 22px 8px" }}>
        <h3 style={{
          fontFamily: "var(--font-display)",
          fontSize: 19, fontWeight: 600,
          letterSpacing: "-0.02em", margin: "0 0 4px",
          color: "var(--fg)",
        }}>
          Em alta
        </h3>
        <p style={{ fontSize: 12.5, color: "var(--fg-muted)", margin: 0, fontWeight: 500 }}>
          Os mais pedidos da semana
        </p>
      </div>

      {/* Products */}
      <div style={{ padding: "8px 22px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
        {(detail ? detail.products.map((p) => ({ id: p.id || p.name, name: p.name, desc: p.description || '', price: `R$ ${(p.priceCents / 100).toFixed(2)}`, tag: null, icon: 'pizza', tone: 'warm' })) : products).map(p => (
          <Card key={p.id} interactive onClick={() => { window.__levoProductId = p.id; onContinue(p.id); }} style={{
            padding: 14, borderRadius: 14,
          }}>
            <Stack direction="row" gap={14} align="flex-start">
              <Stack direction="column" gap={6} style={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" gap={6} align="center" style={{ flexWrap: "wrap" }}>
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 15.5, fontWeight: 600,
                    letterSpacing: "-0.02em",
                    color: "var(--fg)",
                  }}>{p.name}</span>
                  {p.tag && <Badge variant={p.tag === "da casa" ? "success" : "primary"}>{p.tag}</Badge>}
                </Stack>
                <p style={{
                  fontSize: 12, color: "var(--fg-muted)",
                  lineHeight: 1.5, margin: 0,
                  fontWeight: 500,
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}>{p.desc}</p>
                <div style={{
                  fontSize: 14, fontWeight: 700,
                  color: "var(--fg)",
                  letterSpacing: "-0.01em",
                  marginTop: 2,
                }}>{p.price}</div>
              </Stack>
              <div style={{ position: "relative", flexShrink: 0 }}>
                <PhotoSlot width={84} height={84} radius={12} tone={p.tone} icon={p.icon} />
                {p.qty ? (
                  <div style={{
                    position: "absolute", bottom: -10, right: -10,
                    minWidth: 32, height: 32, padding: "0 10px",
                    borderRadius: 99,
                    background: "var(--primary)",
                    color: "var(--fg-on-primary)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontWeight: 700, fontSize: 14,
                    boxShadow: "var(--shadow-md)",
                  }}>{p.qty}</div>
                ) : (
                  <button style={{
                    position: "absolute", bottom: -8, right: -8,
                    width: 32, height: 32, borderRadius: 99,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    color: "var(--primary)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    boxShadow: "var(--shadow-sm)",
                  }}>
                    <Icon name="plus" size={16} strokeWidth={2.4} />
                  </button>
                )}
              </div>
            </Stack>
          </Card>
        ))}
      </div>

      {/* Cart floating */}
      <div style={{
        position: "sticky", bottom: 18,
        margin: "16px 18px 22px",
      }}>
        <button onClick={onContinue} style={{
          width: "100%",
          padding: "14px 18px",
          background: "var(--fg)",
          color: "var(--fg-on-primary)",
          borderRadius: 18,
          display: "flex", alignItems: "center", gap: 14,
          boxShadow: "0 14px 36px oklch(20% 0.02 60 / 0.3)",
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: 11,
            background: "oklch(100% 0 0 / 0.15)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Icon name="shopping-bag" size={18} strokeWidth={2} />
          </div>
          <Stack direction="column" gap={2} style={{ flex: 1, textAlign: "left" }}>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 9.5,
              letterSpacing: "0.16em", textTransform: "uppercase",
              opacity: 0.65, fontWeight: 600,
            }}>1 item</span>
            <span style={{ fontSize: 14, fontWeight: 600, letterSpacing: "-0.01em" }}>
              Ver carrinho · R$ 42,00
            </span>
          </Stack>
          <Icon name="arrow-right" size={20} />
        </button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// PRODUCT — Margherita with variations
// ============================================================

export function ScreenProduct({ onContinue, onBack }) {
  const [size, setSize] = useStateShopping("M");

  const [prod, setProd] = useShopCat(null);
  useShopEffect(() => {
    let alive = true;
    const pid = (typeof window !== 'undefined' && window.__levoProductId) || null;
    if (!pid) return;
    getProduct(pid).then((p) => { if (alive) setProd(p); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const [extras, setExtras] = useStateShopping({ mussa: true, borda: false, azeit: false });
  const [qty, setQty] = useStateShopping(1);

  const sizes = [
    { id: "P", label: "Pequena · 4 fatias", desc: "25cm", price: "R$ 32,00" },
    { id: "M", label: "Média · 6 fatias", desc: "30cm", price: "R$ 38,00" },
    { id: "G", label: "Grande · 8 fatias", desc: "35cm", price: "R$ 52,00" },
  ];

  const extrasList = [
    { id: "mussa", label: "Mussarela extra", price: "+ R$ 6,00" },
    { id: "borda", label: "Borda recheada de catupiry", price: "+ R$ 8,00" },
    { id: "azeit", label: "Azeitona preta", price: "+ R$ 3,00" },
  ];

  const sizePrice = sizes.find(s => s.id === size).price;
  const extrasTotal = (extras.mussa ? 6 : 0) + (extras.borda ? 8 : 0) + (extras.azeit ? 3 : 0);
  const base = size === "P" ? 32 : size === "M" ? 38 : 52;
  const total = (base + extrasTotal) * qty;

  return (
    <PhoneFrame statusBarTone="light" scrollable>
      {/* Cover */}
      <div style={{
        position: "relative",
        height: 280,
        marginTop: -50,
        background: "linear-gradient(135deg, oklch(85% 0.08 50), oklch(72% 0.16 42))",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "oklch(98% 0.005 75)",
      }}>
        <Icon name="pizza" size={130} strokeWidth={1.1} style={{ opacity: 0.5 }} />
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(180deg, oklch(20% 0.02 60 / 0.4) 0%, transparent 50%)",
        }} />
        <Stack direction="row" justify="space-between" align="center" style={{
          position: "absolute", top: 70, left: 0, right: 0,
          padding: "0 20px", zIndex: 5,
        }}>
          <IconButton icon="arrow-left" variant="glass" onClick={onBack} />
          <IconButton icon="heart" variant="glass" />
        </Stack>
      </div>

      {/* Header */}
      <div style={{ padding: "22px 22px 16px" }}>
        <Stack direction="row" gap={6} style={{ marginBottom: 12, flexWrap: "wrap" }}>
          <Badge variant="brand" leftIcon="flame">+ Pedida</Badge>
          <Badge variant="success" leftIcon="leaf">Vegetariana</Badge>
        </Stack>
        <h2 style={{
          fontFamily: "var(--font-display)",
          fontSize: 30, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          {prod ? prod.name : 'Margherita'}
        </h2>
        <p style={{
          fontSize: 14, color: "var(--fg-muted)",
          lineHeight: 1.55, margin: 0, fontWeight: 500,
        }}>
          {prod ? prod.description : 'Molho de tomate fresco, mussarela de búfala, manjericão do quintal e azeite extra-virgem. Massa fina assada em forno a lenha.'}
        </p>
        {prod && (
          <div style={{ marginTop: 8, fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>
            R$ {(prod.priceCents / 100).toFixed(2)}
          </div>
        )}
      </div>

      <Divider />

      {/* Size — required */}
      <div style={{ padding: "20px 22px 4px" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 4 }}>
          <h3 style={{
            fontFamily: "var(--font-display)",
            fontSize: 17, fontWeight: 600,
            letterSpacing: "-0.02em", margin: 0,
            color: "var(--fg)",
          }}>Tamanho</h3>
          <Badge variant="primary">Obrigatório</Badge>
        </Stack>
        <p style={{ fontSize: 12, color: "var(--fg-muted)", margin: "4px 0 12px", fontWeight: 500 }}>
          Escolha 1 opção
        </p>
        <Stack direction="column" gap={8}>
          {sizes.map(s => {
            const isS = size === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSize(s.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "13px 14px", borderRadius: 14,
                  border: `1px solid ${isS ? "var(--primary)" : "var(--border)"}`,
                  background: isS ? "var(--primary-soft)" : "var(--surface)",
                  textAlign: "left", width: "100%",
                  transition: "all 140ms",
                }}
              >
                <div style={{
                  width: 22, height: 22, borderRadius: 99,
                  border: `2px solid ${isS ? "var(--primary)" : "var(--border-strong)"}`,
                  background: isS ? "var(--primary)" : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  {isS && <span style={{ width: 8, height: 8, background: "white", borderRadius: 99 }} />}
                </div>
                <Stack direction="column" gap={1} style={{ flex: 1 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: "var(--fg)" }}>{s.label}</span>
                  <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{s.desc}</span>
                </Stack>
                <span style={{
                  fontSize: 13.5, fontWeight: 700,
                  color: isS ? "var(--primary)" : "var(--fg)",
                }}>{s.price}</span>
              </button>
            );
          })}
        </Stack>
      </div>

      {/* Extras */}
      <div style={{ padding: "20px 22px 4px" }}>
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 4 }}>
          <h3 style={{
            fontFamily: "var(--font-display)",
            fontSize: 17, fontWeight: 600,
            letterSpacing: "-0.02em", margin: 0,
            color: "var(--fg)",
          }}>Adicionais</h3>
          <span style={{ fontSize: 11.5, color: "var(--fg-subtle)", fontWeight: 600 }}>Até 3 opções</span>
        </Stack>
        <p style={{ fontSize: 12, color: "var(--fg-muted)", margin: "4px 0 12px", fontWeight: 500 }}>
          Turbina sua Margherita
        </p>
        <Stack direction="column" gap={8}>
          {extrasList.map(e => {
            const isS = extras[e.id];
            return (
              <button
                key={e.id}
                onClick={() => setExtras({...extras, [e.id]: !isS})}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "13px 14px", borderRadius: 14,
                  border: `1px solid ${isS ? "var(--primary)" : "var(--border)"}`,
                  background: isS ? "var(--primary-soft)" : "var(--surface)",
                  textAlign: "left", width: "100%",
                  transition: "all 140ms",
                }}
              >
                <div style={{
                  width: 22, height: 22, borderRadius: 6,
                  border: `2px solid ${isS ? "var(--primary)" : "var(--border-strong)"}`,
                  background: isS ? "var(--primary)" : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                  color: "white",
                }}>
                  {isS && <Icon name="check" size={13} strokeWidth={3} />}
                </div>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: "var(--fg)" }}>
                  {e.label}
                </span>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--success)" }}>
                  {e.price}
                </span>
              </button>
            );
          })}
        </Stack>
      </div>

      {/* Note */}
      <div style={{ padding: "20px 22px 16px" }}>
        <h3 style={{
          fontFamily: "var(--font-display)",
          fontSize: 17, fontWeight: 600,
          letterSpacing: "-0.02em", margin: "0 0 4px",
          color: "var(--fg)",
        }}>Observação</h3>
        <p style={{ fontSize: 12, color: "var(--fg-muted)", margin: "0 0 12px", fontWeight: 500 }}>
          Alguma instrução especial pro chef? Opcional.
        </p>
        <Textarea placeholder="Ex: sem cebola, bem assada, embale separado…" />
      </div>

      {/* Checkout bar */}
      <div style={{
        background: "var(--surface)",
        borderTop: "1px solid var(--border)",
        padding: "14px 20px 22px",
        display: "flex", alignItems: "center", gap: 12,
      }}>
        <Stack direction="row" gap={0} align="center" style={{
          padding: 4, borderRadius: 14, background: "var(--surface-2)",
        }}>
          <button onClick={() => setQty(Math.max(1, qty - 1))} style={{
            width: 34, height: 34, borderRadius: 10,
            background: "var(--surface)", color: "var(--fg)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "var(--shadow-xs)",
          }}><Icon name="minus" size={15} strokeWidth={2.4} /></button>
          <span style={{ padding: "0 14px", fontSize: 15, fontWeight: 700, color: "var(--fg)", minWidth: 30, textAlign: "center" }}>{qty}</span>
          <button onClick={() => setQty(qty + 1)} style={{
            width: 34, height: 34, borderRadius: 10,
            background: "var(--surface)", color: "var(--fg)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "var(--shadow-xs)",
          }}><Icon name="plus" size={15} strokeWidth={2.4} /></button>
        </Stack>
        <button onClick={onContinue} style={{
          flex: 1,
          background: "var(--primary)",
          color: "var(--fg-on-primary)",
          padding: "13px 14px",
          borderRadius: 14,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          fontWeight: 600, fontSize: 14,
          boxShadow: "0 1px 2px oklch(40% 0.14 38 / 0.3), inset 0 1px 0 oklch(100% 0 0 / 0.18)",
        }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
            <Icon name="shopping-bag" size={17} />
            Adicionar
          </span>
          <span style={{ fontWeight: 800 }}>R$ {total.toFixed(2).replace(".", ",")}</span>
        </button>
      </div>
    </PhoneFrame>
  );
}

