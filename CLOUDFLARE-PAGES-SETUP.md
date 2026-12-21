# Cloudflare Pages Setup — RPH Smart V1.3

## Git-integrated deployment

1. Open Cloudflare Dashboard → Workers & Pages.
2. Create a Pages project using **Connect to Git / Import an existing Git repository**. Do not create a regular Worker.
3. Select the RPH Smart GitHub repository.
4. Set:
   - Framework preset: Vite
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `/`
   - Production branch: `main` (or your actual branch)
5. Leave any custom deploy command empty. Cloudflare Pages handles deployment after the build.

Do not run `npx wrangler deploy` or `npx wrangler pages deploy` as a custom deploy command for Git integration.

## No Cloudflare API secrets required for application features

RPH Smart V1.3 is a static Pages app. It does not use Cloudflare Functions, Workers AI, Cloudflare Secrets, or build-time environment variables for Firebase/Gemini. Each teacher enters their own Firebase Web App config and Gemini API key in the website's Settings page. Those values are stored in that teacher's browser localStorage.

## Firebase setup for each teacher

Each teacher must create/use a separate Firebase project:

1. Firebase Console → create project.
2. Authentication → Sign-in method → enable Email/Password.
3. Authentication → Settings → Authorized domains → add the RPH Smart website domain (for example, your Pages domain).
4. Firestore Database → create database.
5. Project settings → Your apps → register a Web App and copy the six config fields.
6. Open the deployed RPH Smart website → Tetapan → Firebase Project Sendiri.
7. Enter API Key, Auth Domain, Project ID, Storage Bucket, Messaging Sender ID and App ID. Click Uji sambungan, then Simpan Firebase.
8. In the teacher's Firebase Console → Firestore Rules, publish the repository's `firestore.rules`.
9. Return to RPH Smart and register/sign in.

The included rules restrict reads and writes to the authenticated user's own UID. Never use open/public Firestore rules for student records.

## Gemini setup for each teacher

1. Open Google AI Studio and create a Gemini API key.
2. In RPH Smart → Tetapan → Gemini AI, paste the key.
3. Choose a model and click Uji sambungan.
4. Click Simpan Gemini.

Gemini calls are sent directly from the browser to Google's Generative Language API. Each teacher is responsible for their own key, quota and security. A key saved in a browser can be inspected by someone with access to that browser profile; use only on a trusted personal device.
