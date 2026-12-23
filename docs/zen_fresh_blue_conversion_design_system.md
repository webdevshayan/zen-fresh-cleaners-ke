---
name: "Zen Fresh Blue Conversion"
description: "High-converting light-mode design system with cobalt blue primary accents, crisp geometric typography, and modular bento surfaces for ZEN FRESH CLEANERS KE."
---

## Overview

Zen Fresh Blue Conversion is built for high-intent social media and search visitors (Instagram, Facebook, Google) arriving on mobile or desktop. It pairs a clean, trustworthy light-mode canvas with high-contrast cobalt blue calls to action, real Material Symbols iconography, and proof-first visual hierarchy inspired by modern SaaS and service-conversion landing pages.

## Colors

The palette is anchored by deep cobalt blue (`#005CAD`) and vibrant brand blue (`#1675D5`) derived from the ZEN FRESH CLEANERS KE emblem, set against crisp cool-white surfaces (`#F9F9FF` and `#FFFFFF`) for maximum legibility and immediate CTA focus.

- **Primary:** `#005CAD` for primary buttons, active highlights, and high-emphasis conversion actions, paired with `#1675D5` for rich blue feature banners.
- **Secondary:** Soft sky-blue containers (`#BAD3FE`) with deep navy text (`#163154`) for trust pills, badges, and secondary tonal actions.
- **Surfaces:** Cool alabaster (`#F9F9FF`), pure white cards (`#FFFFFF`), and subtle slate-tinted containers (`#F2F3FC`) with `1px` hairline borders (`#C1C6D4`).

```yaml
colors:
  light:
    primary: "#005CAD"
    on-primary: "#FFFFFF"
    primary-container: "#1675D5"
    on-primary-container: "#FFFFFF"
    secondary: "#475F85"
    on-secondary: "#FFFFFF"
    secondary-container: "#BAD3FE"
    on-secondary-container: "#163154"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    background: "#F9F9FF"
    on-background: "#181C22"
    surface: "#F9F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F3FC"
    surface-container: "#ECEDF6"
    on-surface: "#181C22"
    on-surface-variant: "#414752"
    outline: "#717784"
    outline-variant: "#C1C6D4"
    inverse-surface: "#181C22"
    inverse-on-surface: "#F9F9FF"
```

## Typography

**Mulish** delivers bold, geometric authority for display and section headlines, paired with **Instrument Sans** for crisp, scannable body copy and **Source Code Pro** for step labels and verification tags. Material Symbols Outlined provides all UI iconography.

```yaml
typography:
  display-lg:
    fontFamily: "Mulish"
    fontSize: 52px
    fontWeight: 700
    lineHeight: 58px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Mulish"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Mulish"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Mulish"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Mulish"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 27px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.4px
```

## Layout & Spacing

A 12-column responsive grid (max-width `1200px`) on desktop collapsing cleanly to a single-column mobile-first stack (`390px`), built on an 8px spacing rhythm (`4px` half-step). Generous section padding (`64px`) frames one focal point per band.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on tonal surface stepping (`#F9F9FF` → `#FFFFFF` → `#F2F3FC`), crisp `1px` hairline borders (`#C1C6D4`), and high-contrast cobalt blue conversion blocks rather than heavy drop shadows.

## Shapes

Modern, approachable geometry with `8px` corners on buttons and inputs, `12px`–`16px` on bento cards and media frames, and `9999px` pill badges for trust signals.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Snappy `150ms` state transitions on buttons, cards, and accordion chevrons with `ease-out` deceleration. No decorative looping animations.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, trustworthy, conversion-focused, and friction-free for Nairobi homeowners, landlords, Airbnb hosts, and office managers.
- **Action Labels:** Outcome-driven verbs (`Get a Free Quote`, `Request Quote`, `Call Now`, `WhatsApp Us`, `Get My Free Quote`).
- **Proof:** Never invent addresses, certifications, guarantees, or client reviews; label review and before/after slots clearly for replacement before publishing.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Accordion** → `@components/accordion.html` — `accordion-single`, `accordion-group`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
