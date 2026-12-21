# RPH Smart — Practicum Workspace V1

RPH Smart is a Malay-language practicum workspace built with React + Vite for Cloudflare Pages. The visual direction is **Elegant Multi-Pastel + Rich Dashboard**.

## Modules

- Dashboard: document counts, progress overview, quick actions, upcoming activities, mini calendar and recent documents.
- RPH Akademik: separate Bahasa Melayu (portrait, numbered sections 1–18) and Pendidikan Seni Visual (landscape, paired metadata and a four-column lesson table).
- RPH Kokurikulum: separate landscape lesson/activity plan.
- Jurnal: weekly reflective journal using the supplied 1–9 section structure.
- Rekod PBD: multiple classes, student lists, multiple SP/assessment topics per class, TP1–TP6 buttons, CSV export in matrix format.
- Kalendar: date + category + note entry; event list is always sorted by the event date, not creation date.
- Template & Analisis AI: upload PDF/DOCX, extract text in the browser and ask the server-side AI endpoint to analyse its structure.
- Settings: profile, Firebase connection, AI provider status, JSON backup and restore.

## Important implementation notes

1. Firebase Web App configuration is public client configuration, not an API secret. Protect user data with the included Firestore rules and Firebase Authentication.
2. Gemini and Groq API keys are **server-side Cloudflare secrets**. They are never stored in localStorage or sent to the browser. The browser calls `/api/ai` only. When `FIREBASE_PROJECT_ID` is configured on Pages, the AI endpoint verifies the Firebase ID token and requires the user to sign in.
3. The AI endpoint tries Gemini first, then Groq, then Cloudflare Workers AI. It returns the provider used.
4. When Firebase is not configured or the user is not logged in, the app stores data in the current browser's localStorage. JSON backup/restore is provided.
5. The V1 document export uses Arial 11 pt and 1.5 line spacing. PDF export is available through the browser print dialog (choose “Save as PDF”).
6. The supplied RPH samples are used as the structural references: BM numbered sections with BBM and PdP tables; PSV landscape with paired metadata and illustration/PdP/catatan columns; Kokurikulum landscape; and the weekly journal's numbered reflection sections. Exact typography, page breaks and any institution-specific decoration should still be checked against the original DOCX before final submission.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Fill `.env` with the Firebase Web App config from Firebase Console → Project settings → Your apps. Do not put Gemini or Groq keys in `.env` or `VITE_` variables.

## Build

```bash
npm run build
npm run preview
```

## Deploy to Cloudflare Pages

- Connect the GitHub repository to Cloudflare Pages.
- Framework preset: **Vite**.
- Build command: `npm run build`.
- Build output directory: `dist`.
- Add the Firebase `VITE_FIREBASE_*` values as Pages build environment variables (Production and Preview as needed).
- Add `FIREBASE_PROJECT_ID` as a Pages Functions environment variable so the AI endpoint can require and verify Firebase sign-in.
- Add the Gemini/Groq keys as **Pages secrets**, not regular frontend variables:

```bash
npx wrangler pages secret put GEMINI_API_KEY
npx wrangler pages secret put GROQ_API_KEY
```

Optional model secrets/variables:

```bash
npx wrangler pages secret put GEMINI_MODEL
npx wrangler pages secret put GROQ_MODEL
npx wrangler pages secret put CF_AI_MODEL
```

To use Cloudflare Workers AI, enable the AI binding named `AI` in Cloudflare Pages → Settings → Functions → Bindings. The app will fall back to whichever providers are configured.

## Firebase setup

1. Enable Authentication → Email/Password.
2. Create Firestore Database.
3. Publish the included `firestore.rules`.
4. Add the Firebase Web App configuration as `VITE_FIREBASE_*` build variables in Cloudflare Pages.
5. Add `FIREBASE_PROJECT_ID` as a Cloudflare Pages Functions variable (same project ID).
6. Build and deploy again.

## GitHub upload

Upload the contents of this folder to the root of a new GitHub repository. Do not upload `.env` or API keys. `.env.example` is safe to commit.
