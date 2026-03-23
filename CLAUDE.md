# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Delivery app connecting clients and drivers in Niamey, Niger. Clients post delivery requests; drivers accept missions, pick up and deliver parcels. The business model is a 15% commission per delivery with pricing formula: 500 FCFA (base) + 250 FCFA/km.

## Tech Stack

- **Frontend:** React 19 + Vite + TypeScript + Tailwind CSS v4 — SPA serving client and driver interfaces
- **Backend:** Node.js + Express.js — runs on `:3001`
- **Database:** MongoDB with Mongoose
- **Auth:** JWT + OTP SMS (mock in dev via console.log, Africa's Talking in prod)
- **Push notifications:** Firebase Cloud Messaging (FCM) — mocked in dev
- **Animations:** Motion (framer-motion)
- **Hosting:** VPS Ubuntu (2 vCPU, 4GB RAM)

## Key Domain Concepts

- **Districts (quartiers):** 15-20 neighborhoods in Niamey used for pickup/dropoff selection and distance calculation via a pre-computed distance matrix
- **Time slots (creneaux):** 8h-10h, 10h-12h, 14h-16h, 16h-18h
- **Driver matching:** Search available drivers in departure district first, then adjacent districts; 60s accept timeout, max 3 attempts
- **Confirmation code:** 4-digit code shown to client, entered by driver at delivery to confirm completion
- **Payment:** Cash at delivery or manual mobile money deposit with receipt photo upload; admin validates mobile money receipts manually
- **Driver onboarding:** Requires CNI photo + selfie; admin manually validates before activation

## MongoDB Collections

`users`, `orders`, `payments`, `districts`, `ratings`, `config` — see `user-story.md` for full schema details and indexes.

## Language

All user-facing text and UI must be in **French**. Planning documents are written in French.
