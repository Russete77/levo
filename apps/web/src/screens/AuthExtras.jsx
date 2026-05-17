import React from 'react';
import { useState } from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Card, Input, InputGroup, PhoneFrame, Stack } from '../components/UI.jsx';
import { apiPost, ApiError } from '../lib/api.js';

// ============================================================
// LEVÔ · Screens · Auth Extras (P0)
// ScreenForgotPassword, ScreenResetPassword
// ============================================================

function ScreenForgotPassword({ onContinue, onBack }) {
  const [email, setEmail] = useState('mariana@email.com');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true); setError('');
    try {
      await apiPost('/auth/forgot-password', { email });
      onContinue();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Falha de conexão');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
      </div>

      <div style={{ padding: "32px 28px" }}>
        <div style={{
          width: 64, height: 64, borderRadius: 18,
          background: "var(--primary-soft)", color: "var(--primary)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 22,
        }}>
          <Icon name="key" size={28} strokeWidth={1.8} />
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 12,
        }}>Recuperar senha</div>

        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 32, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Esqueceu? <em style={{ fontStyle: "italic", color: "var(--primary)" }}>Sem stress</em>.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 24px" }}>
          Coloca seu email que a gente manda um link pra você criar uma nova.
        </p>

        <InputGroup label="Email">
          <Input type="email" value={email} onChange={(ev) => setEmail(ev.target.value)} placeholder="seu@email.com" />
        </InputGroup>

        <div style={{ marginTop: 24 }}>
          {error && <p style={{ color: 'var(--danger, #c00)', margin: '8px 0 0' }}>{error}</p>}
          <Button variant="primary" size="lg" block rightIcon="arrow-right" onClick={submit} disabled={busy}>
            Enviar link
          </Button>
        </div>

        <Card style={{
          marginTop: 20, padding: "12px 14px",
          background: "var(--surface-2)",
          borderColor: "transparent", borderRadius: 12,
        }}>
          <Stack direction="row" gap={11} align="flex-start">
            <Icon name="info" size={16} strokeWidth={2} style={{ color: "var(--fg-muted)", flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 12, color: "var(--fg-muted)", lineHeight: 1.45, fontWeight: 500 }}>
              O link expira em <strong style={{ color: "var(--fg)", fontWeight: 700 }}>15 minutos</strong>. Não chegou? Confere o spam.
            </span>
          </Stack>
        </Card>

        <div style={{ marginTop: 24, textAlign: "center" }}>
          <span style={{ fontSize: 13, color: "var(--fg-muted)", fontWeight: 500 }}>Lembrou da senha? </span>
          <span style={{ fontSize: 13, color: "var(--primary)", fontWeight: 700 }}>Voltar pro login</span>
        </div>
      </div>
    </PhoneFrame>
  );
}

function ScreenResetPassword({ onContinue, onBack }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const token = new URLSearchParams(window.location.search).get('token') || '';

  async function submit() {
    if (pw !== pw2) { setError('As senhas não coincidem'); return; }
    setBusy(true); setError('');
    try {
      await apiPost('/auth/reset-password', { token, password: pw });
      onContinue();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Falha de conexão');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0" }}>
        <IconButton icon="arrow-left" onClick={onBack} />
      </div>

      <div style={{ padding: "32px 28px" }}>
        <div style={{
          width: 64, height: 64, borderRadius: 18,
          background: "var(--success-soft)", color: "var(--success-soft-fg)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 22,
        }}>
          <Icon name="lock" size={28} strokeWidth={1.8} />
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--success)", fontWeight: 600, marginBottom: 12,
        }}>Link validado</div>

        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.05,
          margin: "0 0 12px", color: "var(--fg)",
        }}>
          Crie uma nova senha.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 24px" }}>
          Use pelo menos 8 caracteres, com letra e número.
        </p>

        <Stack direction="column" gap={16}>
          <InputGroup label="Nova senha">
            <div style={{ position: "relative" }}>
              <Input type="password" value={pw} onChange={(ev) => setPw(ev.target.value)} placeholder="Mínimo 8 caracteres" style={{ paddingRight: 46 }} />
              <button style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: "var(--fg-subtle)" }}>
                <Icon name="eye" size={18} />
              </button>
            </div>
          </InputGroup>

          {/* Strength meter */}
          <div>
            <Stack direction="row" gap={4}>
              {[1, 2, 3, 4].map(s => (
                <div key={s} style={{
                  flex: 1, height: 4, borderRadius: 99,
                  background: s <= 3 ? "var(--success)" : "var(--surface-3)",
                }} />
              ))}
            </Stack>
            <Stack direction="row" justify="space-between" style={{ marginTop: 6 }}>
              <span style={{ fontSize: 11, color: "var(--success-soft-fg)", fontWeight: 700 }}>Forte</span>
              <Stack direction="row" gap={4} align="center" style={{ color: "var(--success)" }}>
                <Icon name="check" size={11} strokeWidth={2.4} />
                <span style={{ fontSize: 11, fontWeight: 600 }}>8+ chars · letra · número</span>
              </Stack>
            </Stack>
          </div>

          <InputGroup label="Confirme">
            <Input type="password" value={pw2} onChange={(ev) => setPw2(ev.target.value)} placeholder="Repita a senha" />
          </InputGroup>
        </Stack>

        <div style={{ marginTop: 24 }}>
          {error && <p style={{ color: 'var(--danger, #c00)', margin: '8px 0 0' }}>{error}</p>}
          <Button variant="primary" size="lg" block leftIcon="check" onClick={submit} disabled={busy}>
            Salvar nova senha
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}

export { ScreenForgotPassword, ScreenResetPassword };
