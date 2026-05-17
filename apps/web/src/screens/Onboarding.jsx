import React from 'react';
import { useState as useStateOnboarding } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Badge, Card, Input, InputGroup, PhoneFrame, Stack } from '../components/UI.jsx';
import { apiPost, ApiError } from '../lib/api.js';
import { setTokens } from '../lib/auth-store.js';

// ============================================================
// LEVÔ · Screens · Onboarding
// Splash, Login, Context
// ============================================================


// ============================================================
// SPLASH — establishes brand, sets tone
// ============================================================

function ScreenSplash({ onContinue }) {
  return (
    <PhoneFrame statusBarTone="light" homeIndicatorTone="light">
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(180deg, oklch(60% 0.165 38) 0%, oklch(48% 0.17 34) 100%)",
        zIndex: 0,
      }} />

      {/* subtle texture overlay */}
      <div style={{
        position: "absolute", inset: 0, zIndex: 1,
        background: "radial-gradient(800px 400px at 20% 90%, oklch(100% 0 0 / 0.08), transparent 60%), radial-gradient(600px 300px at 80% 10%, oklch(100% 0 0 / 0.08), transparent 60%)",
      }} />

      <div style={{
        position: "relative", zIndex: 2,
        display: "flex", flexDirection: "column",
        height: "calc(100% - 50px)",
        padding: "20px 32px 60px",
        color: "oklch(98% 0.005 75)",
      }}>

        {/* Top — language switcher */}
        <Stack direction="row" justify="space-between" align="center" style={{ marginBottom: 40 }}>
          <span style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase",
            opacity: 0.7,
          }}>
            Ilha Grande · RJ
          </span>
          <Stack direction="row" gap={4} align="center" style={{
            background: "oklch(100% 0 0 / 0.15)",
            padding: 3, borderRadius: 99,
            backdropFilter: "blur(12px)",
          }}>
            {["PT", "EN", "ES"].map((l, i) => (
              <button key={l} style={{
                fontFamily: "var(--font-mono)",
                fontSize: 10, fontWeight: 600,
                padding: "6px 11px", borderRadius: 99,
                background: i === 0 ? "oklch(100% 0 0)" : "transparent",
                color: i === 0 ? "var(--primary)" : "oklch(98% 0.005 75)",
                letterSpacing: "0.08em",
              }}>{l}</button>
            ))}
          </Stack>
        </Stack>

        {/* Mascot slot */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 32 }}>
          <image-slot
            id="splash-mascot"
            shape="circle"
            placeholder="Capitão LEVÔ"
            style={{
              width: 200, height: 200,
              "--slot-bg": "oklch(100% 0 0 / 0.12)",
              "--slot-fg": "oklch(98% 0.005 75 / 0.7)",
              "--slot-border": "oklch(100% 0 0 / 0.25)",
            }}
          />

          {/* Wordmark */}
          <Stack direction="column" gap={12} align="center">
            <div style={{
              fontFamily: "var(--font-display)",
              fontSize: 64, fontWeight: 700,
              letterSpacing: "-0.05em", lineHeight: 1,
            }}>
              LEV<em style={{ fontStyle: "normal", color: "oklch(96% 0.06 80)" }}>Ô</em>
            </div>
            <div style={{
              fontFamily: "var(--font-display)",
              fontStyle: "italic",
              fontSize: 17, fontWeight: 400,
              opacity: 0.92,
              letterSpacing: "-0.01em",
              lineHeight: 1.3,
              textAlign: "center",
              maxWidth: 280,
            }}>
              Já que tu tá indo… <br/>traz pra mim?
            </div>
          </Stack>
        </div>

        <Stack direction="column" gap={10}>
          <Button
            variant="primary"
            size="lg"
            block
            rightIcon="arrow-right"
            onClick={onContinue}
            style={{
              background: "oklch(98% 0.005 75)",
              color: "var(--primary)",
              boxShadow: "0 10px 30px oklch(20% 0.02 60 / 0.2)",
            }}
          >
            Começar
          </Button>
          <Button
            variant="ghost"
            block
            onClick={onContinue}
            style={{ color: "oklch(98% 0.005 75)", background: "transparent" }}
          >
            Já tenho conta
          </Button>

          <div style={{
            textAlign: "center",
            fontFamily: "var(--font-mono)",
            fontSize: 9.5, letterSpacing: "0.18em",
            textTransform: "uppercase",
            opacity: 0.55,
            marginTop: 8,
          }}>
            Entregas P2P · Vila do Abraão
          </div>
        </Stack>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// LOGIN — clean, refined
// ============================================================

function ScreenLogin({ onContinue, onBack }) {
  const [mode, setMode] = useStateOnboarding("signup");
  const [email, setEmail] = useStateOnboarding('mariana@email.com');
  const [password, setPassword] = useStateOnboarding('');
  const [captcha, setCaptcha] = useStateOnboarding('');
  const [needCaptcha, setNeedCaptcha] = useStateOnboarding(false);
  const [error, setError] = useStateOnboarding('');
  const [busy, setBusy] = useStateOnboarding(false);

  async function submit() {
    setBusy(true); setError('');
    try {
      const t = await apiPost('/auth/login', { email, password, captchaToken: captcha || undefined });
      setTokens(t);
      onContinue();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'CAPTCHA_REQUIRED') {
        setNeedCaptcha(true); setError('Confirme que você não é um robô');
      } else {
        setError(e instanceof ApiError ? e.message : 'Falha de conexão');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <PhoneFrame statusBarTone="dark">
      <div style={{ padding: "20px 24px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
        <Stack direction="row" gap={6} align="center" style={{
          padding: "7px 11px", borderRadius: 99,
          background: "var(--surface-2)",
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.12em", color: "var(--fg-muted)",
          fontWeight: 600,
        }}>
          <Icon name="globe" size={12} strokeWidth={2} />
          PT
        </Stack>
      </div>

      <div style={{ padding: "32px 28px 28px", display: "flex", flexDirection: "column", gap: 28 }}>

        {/* Header */}
        <Stack direction="column" gap={14}>
          <div style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10, letterSpacing: "0.2em",
            textTransform: "uppercase", color: "var(--primary)",
            fontWeight: 600,
          }}>
            01 / Bem-vindo a bordo
          </div>
          <h1 style={{
            fontFamily: "var(--font-display)",
            fontSize: 36, fontWeight: 600,
            letterSpacing: "-0.03em", lineHeight: 1.05,
            margin: 0, color: "var(--fg)",
          }}>
            Vamos te<br/>cadastrar.
          </h1>
          <p style={{ fontSize: 14.5, color: "var(--fg-muted)", lineHeight: 1.5, margin: 0 }}>
            É rapidinho. Email, senha, e tu já tá na ilha.
          </p>
        </Stack>

        {/* Tab switcher */}
        <Stack direction="row" gap={0} style={{
          padding: 4, background: "var(--surface-2)",
          borderRadius: 12,
        }}>
          {[
            { id: "login", label: "Entrar" },
            { id: "signup", label: "Criar conta" },
          ].map(t => (
            <button key={t.id} onClick={() => setMode(t.id)} style={{
              flex: 1, padding: "10px",
              fontSize: 13, fontWeight: 600,
              borderRadius: 9,
              background: mode === t.id ? "var(--surface)" : "transparent",
              color: mode === t.id ? "var(--fg)" : "var(--fg-muted)",
              boxShadow: mode === t.id ? "var(--shadow-xs)" : "none",
              transition: "all 140ms",
            }}>{t.label}</button>
          ))}
        </Stack>

        {/* Form */}
        <Stack direction="column" gap={16}>
          {mode === "signup" && (
            <InputGroup label="Nome">
              <Input defaultValue="Mariana Rodriguez" placeholder="Como devemos te chamar?" />
            </InputGroup>
          )}
          <InputGroup label="Email">
            <Input type="email" value={email} onChange={(ev) => setEmail(ev.target.value)} placeholder="seu@email.com" />
          </InputGroup>
          <InputGroup label="Senha" hint="Mínimo 8 caracteres">
            <div style={{ position: "relative" }}>
              <Input type="password" value={password} onChange={(ev) => setPassword(ev.target.value)} placeholder="Crie uma senha" style={{ paddingRight: 48 }} />
              <button style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: "var(--fg-subtle)" }}>
                <Icon name="eye" size={18} />
              </button>
            </div>
          </InputGroup>
        </Stack>

        {mode === 'login' && needCaptcha && (
          <Input value={captcha} onChange={(ev) => setCaptcha(ev.target.value)} placeholder="captcha (dev: qualquer texto)" />
        )}
        {mode === 'login' && error && (
          <p style={{ color: 'var(--danger, #c00)', margin: '8px 0 0' }}>{error}</p>
        )}

        <Button
          variant="primary"
          size="lg"
          block
          rightIcon="arrow-right"
          onClick={mode === 'login' ? submit : onContinue}
          disabled={mode === 'login' && busy}
        >
          {mode === 'login' ? 'Entrar' : 'Criar conta'}
        </Button>

        <p style={{
          fontSize: 11.5, color: "var(--fg-subtle)",
          lineHeight: 1.6, textAlign: "center", margin: 0,
        }}>
          Ao criar conta, você concorda com nossos{" "}
          <span style={{ color: "var(--fg)", fontWeight: 600, borderBottom: "1px solid var(--border-strong)" }}>Termos</span>{" "}e{" "}
          <span style={{ color: "var(--fg)", fontWeight: 600, borderBottom: "1px solid var(--border-strong)" }}>Privacidade</span>.
        </p>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// CONTEXT — turista / morador / hóspede
// ============================================================

function ScreenContext({ onContinue, onBack }) {
  const [selected, setSelected] = useStateOnboarding("guest");

  const options = [
    {
      id: "tourist",
      eyebrow: "Modo turista",
      title: "Tô de passagem",
      desc: "Vim conhecer a Ilha Grande",
      icon: "luggage",
      tone: "warm",
    },
    {
      id: "resident",
      eyebrow: "Modo morador",
      title: "Moro aqui",
      desc: "Sou da Vila do Abraão",
      icon: "home",
      tone: "ocean",
    },
    {
      id: "guest",
      eyebrow: "Modo hóspede",
      title: "Tô numa pousada",
      desc: "Hospedado em pousada parceira",
      icon: "building",
      tone: "sage",
    },
  ];

  const toneColors = {
    warm:  { bg: "oklch(94% 0.04 55)", fg: "oklch(40% 0.14 38)" },
    ocean: { bg: "oklch(94% 0.025 195)", fg: "oklch(36% 0.08 195)" },
    sage:  { bg: "oklch(94% 0.04 155)", fg: "oklch(36% 0.11 155)" },
  };

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "16px 22px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
        <Stack direction="row" gap={8} align="center">
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.16em", color: "var(--fg-subtle)",
            fontWeight: 600,
          }}>
            03 / 03
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            <span style={{ width: 24, height: 3, borderRadius: 99, background: "var(--success)" }} />
            <span style={{ width: 24, height: 3, borderRadius: 99, background: "var(--success)" }} />
            <span style={{ width: 24, height: 3, borderRadius: 99, background: "var(--primary)" }} />
          </div>
        </Stack>
      </div>

      <div style={{ padding: "32px 28px 24px" }}>
        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 14,
        }}>
          Quase pronto
        </div>
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: 32, fontWeight: 600,
          letterSpacing: "-0.025em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Como você vai<br/>
          <em style={{ fontStyle: "italic", color: "var(--primary)" }}>usar o LEVÔ</em>?
        </h1>
        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: 0 }}>
          Isso ajuda a gente a personalizar tudo desde o primeiro pedido.
        </p>
      </div>

      <Stack direction="column" gap={10} style={{ padding: "0 22px 16px" }}>
        {options.map(opt => {
          const isSel = selected === opt.id;
          const t = toneColors[opt.tone];
          return (
            <Card
              key={opt.id}
              interactive
              onClick={() => setSelected(opt.id)}
              style={{
                padding: 18,
                borderColor: isSel ? "var(--primary)" : "var(--border)",
                background: isSel ? "var(--primary-soft)" : "var(--surface)",
                transition: "all 180ms",
              }}
            >
              <Stack direction="row" gap={16} align="center">
                <div style={{
                  width: 56, height: 56, borderRadius: 16,
                  background: t.bg, color: t.fg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Icon name={opt.icon} size={26} strokeWidth={1.6} />
                </div>
                <Stack direction="column" gap={3} style={{ flex: 1 }}>
                  <div style={{
                    fontFamily: "var(--font-mono)", fontSize: 9.5,
                    letterSpacing: "0.16em", textTransform: "uppercase",
                    color: isSel ? "var(--primary-soft-fg)" : "var(--fg-subtle)",
                    fontWeight: 600,
                  }}>
                    {opt.eyebrow}
                  </div>
                  <div style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 18, fontWeight: 600,
                    letterSpacing: "-0.015em",
                    color: "var(--fg)",
                  }}>{opt.title}</div>
                  <div style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 500 }}>
                    {opt.desc}
                  </div>
                </Stack>
                <div style={{
                  width: 22, height: 22, borderRadius: 99,
                  border: `2px solid ${isSel ? "var(--primary)" : "var(--border-strong)"}`,
                  background: isSel ? "var(--primary)" : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  {isSel && <Icon name="check" size={12} strokeWidth={3} style={{ color: "white" }} />}
                </div>
              </Stack>
            </Card>
          );
        })}
      </Stack>

      <div style={{ padding: "8px 22px 0" }}>
        <Card style={{
          padding: 14,
          background: "linear-gradient(135deg, var(--primary-soft), oklch(94% 0.025 195))",
          borderColor: "transparent",
          borderRadius: 14,
        }}>
          <Stack direction="row" gap={12} align="center">
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: "var(--surface)", color: "var(--primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <Icon name="qr-code" size={20} strokeWidth={1.8} />
            </div>
            <div style={{ flex: 1, fontSize: 12, color: "var(--fg)", lineHeight: 1.4 }}>
              <strong style={{ fontWeight: 700 }}>Tem QR Code da pousada?</strong> Escaneia direto que a gente identifica tudo.
            </div>
          </Stack>
        </Card>
      </div>

      <div style={{ padding: "22px 22px 26px" }}>
        <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={onContinue}>
          Continuar
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// OTP — código 6 dígitos
// ============================================================

function ScreenOTP({ onContinue, onBack }) {
  const [digits, setDigits] = useStateOnboarding(["3", "9", "2", "", "", ""]);
  const [emailInput, setEmailInput] = useStateOnboarding('');
  const [error, setError] = useStateOnboarding('');
  const [busy, setBusy] = useStateOnboarding(false);

  const signupEmail = (typeof window !== 'undefined' && window.__levoSignupEmail) ? window.__levoSignupEmail : null;
  const email = signupEmail || emailInput;

  function handleDigit(i, val) {
    const next = [...digits];
    next[i] = val.slice(-1);
    setDigits(next);
  }

  async function submit() {
    const code = digits.join('');
    setBusy(true); setError('');
    try {
      await apiPost('/auth/verify-email', { email, code });
      onContinue();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Falha de conexão');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
        <Stack direction="row" gap={6} align="center" style={{
          padding: "7px 11px", borderRadius: 99, background: "var(--surface-2)",
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.12em", color: "var(--fg-muted)", fontWeight: 600,
        }}>
          <Icon name="globe" size={12} strokeWidth={2} /> PT
        </Stack>
      </div>

      <div style={{ padding: "32px 28px 28px" }}>
        <div style={{
          width: 64, height: 64, borderRadius: 18,
          background: "var(--primary-soft)", color: "var(--primary)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 22,
        }}>
          <Icon name="mail-check" size={28} strokeWidth={1.8} />
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 12,
        }}>
          Confirmar email
        </div>

        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: 32, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Digite o<br/>código.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 4px" }}>
          Enviamos um código de 6 dígitos para
        </p>
        <Stack direction="row" gap={6} align="center" style={{ marginBottom: 28 }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>
            {email || 'mariana@email.com'}
          </span>
          <Icon name="edit" size={14} strokeWidth={2} style={{ color: "var(--primary)" }} />
        </Stack>

        {!signupEmail && (
          <div style={{ marginBottom: 16 }}>
            <Input
              type="email"
              value={emailInput}
              onChange={(ev) => setEmailInput(ev.target.value)}
              placeholder="seu@email.com"
            />
          </div>
        )}

        {/* OTP boxes */}
        <Stack direction="row" gap={8} style={{ marginBottom: 22 }}>
          {digits.map((d, i) => {
            const isActive = !d && i === digits.findIndex(x => !x);
            const isFilled = !!d;
            return (
              <div key={i} style={{
                flex: 1, aspectRatio: "1 / 1.3",
                borderRadius: 12,
                border: `2px solid ${isFilled ? "var(--primary)" : isActive ? "var(--primary)" : "var(--border)"}`,
                background: isFilled ? "var(--primary-soft)" : "var(--surface)",
                boxShadow: isActive ? "0 0 0 4px var(--primary-soft)" : "none",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "var(--font-display)",
                fontSize: 26, fontWeight: 600,
                color: isFilled ? "var(--primary)" : "var(--fg)",
                position: "relative",
                overflow: "hidden",
              }}>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(ev) => handleDigit(i, ev.target.value)}
                  style={{
                    position: "absolute", inset: 0,
                    opacity: 0, width: "100%", height: "100%",
                    cursor: "text",
                  }}
                />
                {d}
              </div>
            );
          })}
        </Stack>

        <p style={{ fontSize: 12, color: 'var(--fg-subtle)', margin: '0 0 16px' }}>
          Em desenvolvimento, o código aparece no log do servidor da API.
        </p>

        <Card style={{
          padding: "12px 14px", marginBottom: 16,
          background: "var(--surface-2)",
          borderColor: "transparent", borderRadius: 12,
        }}>
          <Stack direction="row" gap={10} align="center">
            <Icon name="clock" size={16} strokeWidth={2} style={{ color: "var(--fg-muted)" }} />
            <span style={{ fontSize: 12.5, color: "var(--fg-muted)", fontWeight: 600 }}>
              Reenviar em <strong style={{ color: "var(--fg)", fontFamily: "var(--font-mono)", fontWeight: 700 }}>00:42</strong>
            </span>
          </Stack>
        </Card>

        {error && <p style={{ color: 'var(--danger, #c00)', margin: '8px 0 0' }}>{error}</p>}

        <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={submit} disabled={busy}>
          Verificar
        </Button>
      </div>
    </PhoneFrame>
  );
}

// ============================================================
// PHONE — validar telefone via WhatsApp/SMS
// ============================================================

function ScreenPhone({ onContinue, onBack }) {
  const [method, setMethod] = useStateOnboarding("wpp");

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
        <Stack direction="row" gap={6} align="center" style={{
          padding: "7px 11px", borderRadius: 99, background: "var(--surface-2)",
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.12em", color: "var(--fg-muted)", fontWeight: 600,
        }}>
          <Icon name="globe" size={12} strokeWidth={2} /> PT
        </Stack>
      </div>

      <div style={{ padding: "28px 24px 24px" }}>
        <div style={{
          width: 64, height: 64, borderRadius: 18,
          background: "var(--success-soft)", color: "var(--success-soft-fg)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 22,
        }}>
          <Icon name="smartphone" size={28} strokeWidth={1.8} />
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 12,
        }}>
          Antes do primeiro pedido
        </div>

        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: 30, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Confirme seu<br/>telefone.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 24px" }}>
          Só pra segurança da operação. O entregador não vê esse número.
        </p>

        <InputGroup label="Celular">
          <Stack direction="row" gap={8}>
            <Stack direction="row" gap={8} align="center" style={{
              padding: "13px 14px", borderRadius: 14,
              border: "1px solid var(--border)", background: "var(--surface)",
              fontSize: 14, fontWeight: 700, color: "var(--fg)",
              flexShrink: 0,
            }}>
              <svg width="22" height="16" viewBox="0 0 24 18">
                <rect width="24" height="18" fill="#009B3A"/>
                <polygon points="12,2 22,9 12,16 2,9" fill="#FEDF00"/>
                <circle cx="12" cy="9" r="3.5" fill="#002776"/>
              </svg>
              +55
              <Icon name="chevron-down" size={14} strokeWidth={2} style={{ color: "var(--fg-subtle)" }} />
            </Stack>
            <Input placeholder="(21) 99999-0000" style={{ flex: 1, letterSpacing: "0.02em", fontWeight: 700 }} defaultValue="(21) 99999-0000" />
          </Stack>
        </InputGroup>

        <div style={{ marginTop: 24, marginBottom: 8 }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            letterSpacing: "0.16em", textTransform: "uppercase",
            color: "var(--fg-muted)", fontWeight: 500, marginBottom: 10,
          }}>
            Como receber o código?
          </div>

          <Stack direction="column" gap={8}>
            {[
              { id: "wpp", name: "WhatsApp", desc: "Mais rápido, funciona em viagem", icon: "message-circle", tone: "success", badge: "Recomendado" },
              { id: "sms", name: "SMS", desc: "Funciona em qualquer celular", icon: "phone", tone: "neutral" },
            ].map(m => {
              const isS = method === m.id;
              const iconBg = m.tone === "success" ? "var(--success-soft)" : "var(--surface-2)";
              const iconFg = m.tone === "success" ? "var(--success-soft-fg)" : "var(--fg-muted)";
              return (
                <button key={m.id} onClick={() => setMethod(m.id)} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "13px 14px", borderRadius: 14,
                  border: `1px solid ${isS ? "var(--primary)" : "var(--border)"}`,
                  background: isS ? "var(--primary-soft)" : "var(--surface)",
                  textAlign: "left", width: "100%",
                  transition: "all 140ms",
                }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 12,
                    background: iconBg, color: iconFg,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    <Icon name={m.icon} size={20} strokeWidth={1.8} />
                  </div>
                  <Stack direction="column" gap={2} style={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" gap={6} align="center">
                      <span style={{
                        fontFamily: "var(--font-display)",
                        fontSize: 14.5, fontWeight: 600,
                        letterSpacing: "-0.015em", color: "var(--fg)",
                      }}>{m.name}</span>
                      {m.badge && <Badge variant="success">{m.badge}</Badge>}
                    </Stack>
                    <span style={{ fontSize: 11.5, color: "var(--fg-muted)", fontWeight: 500 }}>{m.desc}</span>
                  </Stack>
                  <div style={{
                    width: 22, height: 22, borderRadius: 99,
                    border: `2px solid ${isS ? "var(--primary)" : "var(--border-strong)"}`,
                    background: isS ? "var(--primary)" : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    {isS && <span style={{ width: 8, height: 8, background: "white", borderRadius: 99 }} />}
                  </div>
                </button>
              );
            })}
          </Stack>
        </div>

        <Card style={{
          padding: "12px 14px", marginTop: 20, marginBottom: 20,
          background: "var(--accent-soft)",
          borderColor: "transparent", borderRadius: 12,
        }}>
          <Stack direction="row" gap={11} align="flex-start">
            <Icon name="shield" size={18} strokeWidth={2} style={{ color: "var(--accent-soft-fg)", flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 12, color: "var(--accent-soft-fg)", lineHeight: 1.45, fontWeight: 500 }}>
              <strong style={{ fontWeight: 800 }}>Seu número fica protegido.</strong> O entregador só conversa com você pelo chat do app.
            </span>
          </Stack>
        </Card>

        <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={onContinue}>
          Enviar código
        </Button>
      </div>
    </PhoneFrame>
  );
}

export { ScreenSplash, ScreenLogin, ScreenContext, ScreenOTP, ScreenPhone };
