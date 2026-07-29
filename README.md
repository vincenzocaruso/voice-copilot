# Voice Copilot

Talk to GitHub Copilot AI out loud, and watch it respond through an animated
avatar of your choosing. Built with Next.js 14 (App Router), TypeScript, and
Tailwind CSS.

## Features

- 🎙️ **Voice input & output** — Web Speech API powered speech recognition and
  text-to-speech, with live volume-based visual feedback.
- 🤖 **Copilot-backed conversations** — messages are sent to a server-side API
  route that proxies the GitHub Copilot (or any OpenAI-compatible) chat
  completions endpoint, so your API key never reaches the browser.
- 🎭 **Four selectable avatar styles** — Waveform, 2D Companion, 3D Head, and
  a Realistic placeholder, each with distinct idle/listening/thinking/speaking
  animations.
- ⚙️ **Settings drawer** — change avatar, voice, language, speech rate, API
  key, and theme without leaving the conversation.
- ⌨️ **Keyboard shortcut** — press <kbd>Space</kbd> to toggle listening.
- 🌓 **Dark GitHub-inspired theme** with glassmorphism accents.

## Screenshots

_Add screenshots of the setup and conversation screens here._

| Setup | Conversation |
| ----- | ------------ |
| _placeholder_ | _placeholder_ |

## Tech Stack

- [Next.js 14+ (App Router)](https://nextjs.org/) + TypeScript
- [Tailwind CSS](https://tailwindcss.com/) v4
- Web Speech API (`SpeechRecognition` + `SpeechSynthesis`)
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) + `three` for the 3D avatar
- Canvas 2D / Web Audio API for the waveform & realistic-placeholder avatars
- CSS/SVG animation for the 2D avatar

## Getting Started

```bash
npm install
cp .env.example .env.local   # then add your Copilot API key
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You'll be prompted to
pick an avatar at `/setup` the first time, then land on the main conversation
screen at `/`.

The app works even without an API key: voice input/output, avatar animations,
and the UI are fully functional — you'll just see a banner explaining that a
key is needed for Copilot to reply.

## Configuring the Copilot API key

Two ways to provide a key, either works:

1. **Server-side (recommended):** copy `.env.example` to `.env.local` and set
   `COPILOT_API_KEY`. This keeps the key out of the browser entirely.
2. **Client-side (per-browser):** open the Settings drawer (⚙️) and paste a
   key into the "Copilot API key" field. It's stored in `localStorage` and
   sent with each request to the local `/api/chat` proxy, which forwards it
   upstream.

You can also override the upstream endpoint with `COPILOT_API_URL` if you
want to point this app at a different OpenAI-compatible chat completions API.

## Avatar Styles

| Avatar | Description |
| ------ | ----------- |
| **Waveform** | A circular audio waveform rendered on `<canvas>` that pulses and shifts color with speech volume, with a calm breathing idle state. |
| **2D Companion** | A friendly SVG/CSS robot face — blinking eyes, an animating mouth, and a breathing body. |
| **3D Head** | A geometric head rendered with React Three Fiber: synced mouth movement, blinking, subtle head sway, and a glow that pulses while thinking. |
| **Realistic (Coming Soon)** | A placeholder for a future photorealistic, video-generated talking head. Shows a stylized face with particle effects and a glow, clearly labeled as a preview of what's to come. |

## Project Structure

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx          # main conversation screen
│   ├── setup/page.tsx    # avatar selection screen
│   ├── api/chat/route.ts # server-side Copilot proxy
│   └── globals.css
├── components/
│   ├── avatars/          # WaveformAvatar, AnimatedAvatar2D, Avatar3D, RealisticAvatar, AvatarPreview
│   ├── ConversationPanel.tsx
│   ├── MicrophoneButton.tsx
│   ├── SettingsDrawer.tsx
│   └── StatusIndicator.tsx
├── services/
│   ├── voice.ts          # VoiceService (Web Speech API wrapper)
│   └── copilot.ts        # CopilotService (chat API client)
├── hooks/
│   ├── useVoice.ts
│   ├── useCopilot.ts
│   └── useAvatar.ts
└── types/index.ts
```

## Future Roadmap

- 📦 Package as an Electron desktop app for a persistent always-on-top companion.
- 🔊 Integrate premium neural TTS voices (e.g. Azure/ElevenLabs) alongside the
  built-in Web Speech API voices.
- 🖼️ Custom/uploadable avatars and themes.
- 🎬 Full realistic avatar animation via AI video generation, replacing the
  current placeholder.
- 🌐 True streaming responses from Copilot with token-by-token speech.
