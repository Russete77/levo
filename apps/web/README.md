# LEVÔ · Já que tu tá indo…

Catálogo de design 92 telas em React + Vite + CSS Globals.

## Stack
- **React 18** + **Vite 5** (sem TypeScript pra começar — adicionar depois é tranquilo)
- **CSS Globals** — tokens em `src/styles/globals.css`, componentes em `src/styles/components.css`
- **react-i18next** stub pronto pra PT/EN/ES (`src/i18n.js` + `src/locales/`)
- **Ícones inline Lucide-style** em `src/components/Icon.jsx` (sem deps de runtime)
- **Fontes**: Bricolage Grotesque (display) + Geist (UI) + Geist Mono — via Google Fonts no CSS

## Como rodar
```bash
npm install
npm run dev
```

Abre em http://localhost:5173

## Estrutura
```
src/
  styles/
    globals.css        ← tokens (cor, type, espaço, raio, sombra)
    components.css     ← classes .lvo-* (Button, Card, Input, PhoneFrame…)
  components/
    Icon.jsx           ← 70+ ícones SVG inline
    UI.jsx             ← Button, Card, Input, PhoneFrame, etc
  screens/
    Onboarding.jsx     ← Splash, Login, OTP, Phone, Context
    Shopping.jsx       ← Home, Merchant, Product
    Checkout.jsx       ← Cart, Checkout, Success
    Tracking.jsx       ← Map, Delivered
    Freeform.jsx       ← Freeform, Awaiting, Chat
    Captain.jsx        ← App Capitão (operação)
    CaptainPlus.jsx    ← Login, Profile, Cashout
    CaptainExtras2.jsx ← Mapa, Pausa, Histórico, Banco, SOS
    Partner.jsx        ← App Parceiro (operação)
    PartnerPlus.jsx    ← Login, Editor produto, Settings
    PartnerExtras2.jsx ← Onboarding, Cardápio, Promo, Vendas…
    B2BPlus.jsx        ← Pousada login, QR, Report
    B2BExtras2.jsx     ← Quartos, Hóspede, Splash, Promos…
    ClientPlus.jsx     ← Perfil, Endereços, Pagamentos…
    TrackingPlus.jsx   ← Detalhe, Cancelar, Overflow
    Extras.jsx         ← Freeform aceito, Notificações
    AuthExtras.jsx     ← Forgot/Reset password
    ClientCritical.jsx ← Empty cart, Add card, etc
    SystemStates.jsx   ← Offline, Location permission
    TrustSafetyA.jsx   ← Report, Refund, Suspended…
    TrustSafetyB.jsx   ← Rejected, NF-e, LGPD…
    Growth.jsx         ← Referral, Loyalty, Push…
    LongTail.jsx       ← Tutorial, Maintenance, Multi-property
  lib/
    image-slot.js      ← Web component pra dropear imagens
  locales/
    pt.json, en.json, es.json
  i18n.js              ← Setup react-i18next
  App.jsx              ← Stage + navegação entre as 92 telas
  main.jsx             ← Entry
```

## i18n
Todas as strings tão hardcoded em PT-BR no design atual. Os arquivos `src/locales/{pt,en,es}.json` já tão criados (PT preenchido, EN/ES vazios). Use `useTranslation()` do `react-i18next` quando converter cada tela:

```jsx
import { useTranslation } from 'react-i18next';
const { t } = useTranslation();
<h1>{t('splash.title')}</h1>
```

## Próximos passos
1. `npm install && npm run dev` — testar que builda
2. Conectar com backend (Supabase + Asaas + Stripe + Mapbox)
3. Converter strings hardcoded em chaves i18n
4. Adicionar React Router (urls reais) — hoje navegação é só state
5. Trocar placeholders de imagem por componentes `<image-slot>` populados
