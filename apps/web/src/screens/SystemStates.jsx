import React from 'react';
import { Icon } from '../components/Icon.jsx';
import { Button, IconButton, Card, PhoneFrame, Stack } from '../components/UI.jsx';

// ============================================================
// LEVÔ · Screens · System states (P0)
// ScreenLocationPermission, ScreenOffline
// ============================================================

function ScreenLocationPermission({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{ padding: "20px 24px 0" }}>
        <IconButton icon="x" onClick={onBack} />
      </div>

      <div style={{ padding: "28px 28px 24px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        {/* Animated pin */}
        <div style={{
          width: 140, height: 140,
          position: "relative",
          marginBottom: 22,
        }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{
              position: "absolute", inset: 0,
              borderRadius: 99,
              border: "2px solid var(--primary)",
              opacity: 0.18 - i * 0.05,
              transform: `scale(${1 + i * 0.18})`,
            }} />
          ))}
          <div style={{
            position: "absolute", inset: 22,
            borderRadius: "50% 50% 50% 0",
            transform: "rotate(-45deg)",
            background: "linear-gradient(135deg, var(--primary), oklch(48% 0.17 34))",
            color: "white",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 12px 28px oklch(60% 0.165 38 / 0.3)",
          }}>
            <div style={{ transform: "rotate(45deg)" }}>
              <Icon name="map-pin" size={36} strokeWidth={1.8} />
            </div>
          </div>
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--primary)", fontWeight: 600, marginBottom: 10,
        }}>Antes de continuar</div>

        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.1,
          margin: "0 0 12px", color: "var(--fg)", maxWidth: 320,
        }}>
          A gente precisa saber<br/>
          <em style={{ fontStyle: "italic", color: "var(--primary)" }}>onde tu tá</em>.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px", maxWidth: 320 }}>
          Pra mostrar lugares perto, calcular ETA real do Capitão, e validar entrega na hora certa.
        </p>
      </div>

      {/* Benefits */}
      <div style={{ padding: "0 22px 0" }}>
        <Stack direction="column" gap={12}>
          {[
            { i: "search",     l: "Mostrar o que tem perto",       s: "Restaurantes, mercados, farmácias na sua bolha de 2km" },
            { i: "clock-bolt", l: "ETA real, não chute",            s: "Capitão calcula trajeto real, você sabe quando comer" },
            { i: "shield",     l: "Sem mapeamento contínuo",       s: "Só usamos quando você abre o app · nunca em background" },
          ].map((b, i) => (
            <Stack key={i} direction="row" gap={14} align="flex-start">
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: "var(--surface-2)", color: "var(--primary)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <Icon name={b.i === "clock-bolt" ? "zap" : b.i} size={20} strokeWidth={1.8} />
              </div>
              <Stack direction="column" gap={3} style={{ flex: 1, paddingTop: 4 }}>
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 600,
                  letterSpacing: "-0.015em", color: "var(--fg)",
                }}>{b.l}</span>
                <span style={{ fontSize: 12, color: "var(--fg-muted)", lineHeight: 1.45, fontWeight: 500 }}>{b.s}</span>
              </Stack>
            </Stack>
          ))}
        </Stack>
      </div>

      <div style={{ padding: "26px 22px 26px", display: "flex", flexDirection: "column", gap: 10 }}>
        <Button variant="primary" size="lg" block leftIcon="map-pin" onClick={onContinue}>
          Permitir localização
        </Button>
        <Button variant="ghost" block style={{ color: "var(--fg-muted)" }}>
          Não agora · escolho endereço manual
        </Button>
      </div>
    </PhoneFrame>
  );
}

function ScreenOffline({ onContinue, onBack }) {
  return (
    <PhoneFrame statusBarTone="dark" scrollable>
      <div style={{
        padding: "60px 28px 32px",
        display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
        minHeight: 540,
      }}>
        <div style={{
          width: 120, height: 120, borderRadius: 32,
          background: "var(--surface-2)",
          color: "var(--fg-muted)",
          display: "flex", alignItems: "center", justifyContent: "center",
          marginBottom: 24, position: "relative",
        }}>
          <Icon name="wifi" size={52} strokeWidth={1.4} />
          {/* slash */}
          <div style={{
            position: "absolute", inset: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <div style={{
              width: 90, height: 3,
              background: "var(--danger)",
              transform: "rotate(45deg)",
              borderRadius: 99,
            }} />
          </div>
        </div>

        <div style={{
          fontFamily: "var(--font-mono)", fontSize: 10,
          letterSpacing: "0.2em", textTransform: "uppercase",
          color: "var(--danger)", fontWeight: 600, marginBottom: 10,
        }}>Sem internet</div>

        <h1 style={{
          fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 600,
          letterSpacing: "-0.03em", lineHeight: 1.1,
          margin: "0 0 12px", color: "var(--fg)", maxWidth: 300,
        }}>
          A ilha tá <em style={{ fontStyle: "italic", color: "var(--danger)" }}>com sinal fraco</em>.
        </h1>

        <p style={{ fontSize: 14, color: "var(--fg-muted)", lineHeight: 1.5, margin: "0 0 28px", maxWidth: 320 }}>
          Acontece na Ilha Grande. Tenta de novo daqui a pouco ou cola na recepção da pousada pra usar o WiFi.
        </p>

        <Stack direction="column" gap={10} style={{ width: "100%", maxWidth: 320 }}>
          <Button variant="primary" size="lg" block leftIcon="arrow-right" onClick={onContinue}>
            Tentar de novo
          </Button>
          <Button variant="outline" size="lg" block leftIcon="info">
            Modo offline · ver pedidos antigos
          </Button>
        </Stack>
      </div>

      {/* Last known status */}
      <div style={{ padding: "0 22px 26px" }}>
        <Card style={{
          padding: "12px 14px",
          background: "var(--surface-2)", borderColor: "transparent",
          borderRadius: 12,
        }}>
          <Stack direction="row" gap={11} align="center">
            <div style={{
              width: 36, height: 36, borderRadius: 99,
              background: "var(--surface)", color: "var(--fg-muted)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="clock" size={16} strokeWidth={2} />
            </div>
            <Stack direction="column" gap={1} style={{ flex: 1 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--fg)" }}>Última atualização</span>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10.5,
                color: "var(--fg-muted)", fontWeight: 600, letterSpacing: "0.04em",
              }}>há 12 minutos · pedido #LV-A3X9K2 em rota</span>
            </Stack>
          </Stack>
        </Card>
      </div>
    </PhoneFrame>
  );
}

export { ScreenLocationPermission, ScreenOffline };
