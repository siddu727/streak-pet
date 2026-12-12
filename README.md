# Streak Pet

A habit-tracker game for Android and iOS (Expo / React Native). Your pet eats one meal a day, and food only comes from finishing real-life tasks: drink water, read, go to the gym, do a focus session. Finished tasks earn XP, and XP buys new pets.

## What makes it different: tasks are verified by AI
- **Photo proof.** Water, reading and gym need a start photo and a finish photo. The server compares the two side by side with a vision model (Gemini, with an OpenRouter free-model fallback).
- **Anti-cheat.** Each check asks for a random hand gesture in the photo, and the challenge is HMAC-signed so an old photo can't be reused.
- **Server-side rules.** The game math (start rule, finish rule, meals, XP, streaks) lives in pure, tested functions in `src/lib/game.ts`.
- **Focus mode.** A 60-minute in-app timer that keeps the screen awake.
- **Cloud saves.** Supabase auth and a `saves` table.

## Stack
Expo SDK, Expo Router (including API routes for `/api/verify`), TypeScript, Supabase, Gemini / OpenRouter vision models.

## Run
```bash
npm install
cp .env.example .env   # add your Gemini / OpenRouter / Supabase keys
npx expo start
```

## Status
Gameplay and verification backend work. Next: pet art and animations, hosting the verify route, and the app-store launch.
