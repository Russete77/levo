import React, { useState } from 'react';
import { Icon } from './Icon.jsx';

// ============================================================
// LEVÔ · Reusable UI components
// Exports: Button, IconButton, Badge, Card, Input, InputGroup,
//          Textarea, PhoneFrame, StatusBar, ScreenHeader, Stack,
//          Divider, Surface, Avatar
// ============================================================


// ---- Button ------------------------------------------------------

function Button({
  variant = "primary",
  size = "md",
  block = false,
  leftIcon,
  rightIcon,
  children,
  className = "",
  ...rest
}) {
  const classes = [
    "lvo-button",
    `lvo-button--${variant}`,
    size === "lg" && "lvo-button--lg",
    size === "sm" && "lvo-button--sm",
    block && "lvo-button--block",
    className,
  ].filter(Boolean).join(" ");
  return (
    <button className={classes} {...rest}>
      {leftIcon && <Icon name={leftIcon} size={size === "lg" ? 19 : 17} />}
      {children}
      {rightIcon && <Icon name={rightIcon} size={size === "lg" ? 19 : 17} />}
    </button>
  );
}

// ---- IconButton --------------------------------------------------

function IconButton({ icon, variant = "default", dot = false, size = 18, className = "", ...rest }) {
  const classes = [
    "lvo-iconbtn",
    variant === "solid" && "lvo-iconbtn--solid",
    variant === "glass" && "lvo-iconbtn--glass",
    className,
  ].filter(Boolean).join(" ");
  return (
    <button className={classes} {...rest}>
      <Icon name={icon} size={size} />
      {dot && <span className="lvo-iconbtn__dot" />}
    </button>
  );
}

// ---- Badge -------------------------------------------------------

function Badge({ variant = "neutral", leftIcon, children, className = "", ...rest }) {
  const classes = ["lvo-badge", `lvo-badge--${variant}`, className].filter(Boolean).join(" ");
  return (
    <span className={classes} {...rest}>
      {leftIcon && <Icon name={leftIcon} size={11} strokeWidth={2.2} />}
      {children}
    </span>
  );
}

// ---- Card --------------------------------------------------------

function Card({ interactive = false, children, className = "", style = {}, ...rest }) {
  const classes = ["lvo-card", interactive && "lvo-card--interactive", className].filter(Boolean).join(" ");
  return (
    <div className={classes} style={style} {...rest}>
      {children}
    </div>
  );
}

// ---- Input -------------------------------------------------------

function InputGroup({ label, hint, children }) {
  return (
    <div className="lvo-input-group">
      {label && <label className="lvo-input-label">{label}</label>}
      {children}
      {hint && <span style={{ fontSize: 11.5, color: "var(--fg-muted)", lineHeight: 1.4 }}>{hint}</span>}
    </div>
  );
}

function Input({ size = "md", className = "", ...rest }) {
  const classes = ["lvo-input", size === "lg" && "lvo-input--lg", className].filter(Boolean).join(" ");
  return <input className={classes} {...rest} />;
}

function Textarea({ className = "", ...rest }) {
  return <textarea className={`lvo-input lvo-textarea ${className}`} {...rest} />;
}

// ---- StatusBar ---------------------------------------------------

function StatusBar({ tone = "dark", time = "9:41" }) {
  const cls = `lvo-phone__statusbar lvo-phone__statusbar--${tone}`;
  return (
    <div className={cls}>
      <span>{time}</span>
      <div className="lvo-phone__statusbar-icons">
        <Icon name="signal" size={15} strokeWidth={2} />
        <Icon name="wifi" size={15} strokeWidth={2} />
        <Icon name="battery" size={20} strokeWidth={1.5} />
      </div>
    </div>
  );
}

// ---- PhoneFrame --------------------------------------------------

function PhoneFrame({ statusBarTone = "dark", homeIndicatorTone = "dark", children, scrollable = false, time = "9:41" }) {
  return (
    <div className="lvo-phone">
      <div className="lvo-phone__island" />
      <div className="lvo-phone__viewport">
        {scrollable ? (
          <div className="lvo-phone__scroll lvo-fade-in" key={Math.random()}>
            <StatusBar tone={statusBarTone} time={time} />
            {children}
          </div>
        ) : (
          <div className="lvo-fade-in" key={Math.random()} style={{ height: "100%" }}>
            <StatusBar tone={statusBarTone} time={time} />
            {children}
          </div>
        )}
      </div>
      <div className={`lvo-phone__home-indicator lvo-phone__home-indicator--${homeIndicatorTone}`} />
    </div>
  );
}

// ---- ScreenHeader ------------------------------------------------

function ScreenHeader({ onBack, title, subtitle, right, transparent = false }) {
  return (
    <div className="lvo-screen-header" style={transparent ? { background: "transparent" } : {}}>
      {onBack && <IconButton icon="arrow-left" onClick={onBack} variant="default" size={18} />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="lvo-screen-header__title">{title}</div>
        {subtitle && <div className="lvo-screen-header__sub">{subtitle}</div>}
      </div>
      {right}
    </div>
  );
}

// ---- Stack / Surface utilities ----------------------------------

function Stack({ direction = "column", gap = 12, align = "stretch", justify = "flex-start", style = {}, children, ...rest }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: direction,
        gap: typeof gap === "number" ? `${gap}px` : gap,
        alignItems: align,
        justifyContent: justify,
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}

function Divider({ soft = false, style = {} }) {
  return <hr className={`lvo-divider${soft ? " lvo-divider--soft" : ""}`} style={style} />;
}

// ---- Avatar / ImageSlot wrapper ---------------------------------

function PhotoSlot({ width = 80, height = 80, radius = 12, label, icon = "pizza", tone = "warm", id, placeholder }) {
  const tones = {
    warm:    "linear-gradient(135deg, oklch(94% 0.04 55), oklch(88% 0.07 50))",
    amber:   "linear-gradient(135deg, oklch(94% 0.06 80), oklch(86% 0.1 75))",
    rose:    "linear-gradient(135deg, oklch(94% 0.05 20), oklch(85% 0.09 18))",
    ocean:   "linear-gradient(135deg, oklch(94% 0.025 195), oklch(85% 0.05 195))",
    sage:    "linear-gradient(135deg, oklch(94% 0.04 155), oklch(85% 0.07 155))",
  };
  return (
    <div
      style={{
        width, height,
        borderRadius: radius,
        background: tones[tone] || tones.warm,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "oklch(38% 0.13 38)",
        flexShrink: 0,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <Icon name={icon} size={Math.min(width, height) * 0.38} strokeWidth={1.4} style={{ opacity: 0.55 }} />
    </div>
  );
}

// ---- Export to global scope -------------------------------------

export {
  Button, IconButton, Badge, Card, Input, InputGroup, Textarea,
  PhoneFrame, StatusBar, ScreenHeader, Stack, Divider, PhotoSlot,
};
