# Installation & Deployment Guide

## 1. Prerequisites

- **Node.js 18+** and `npm`
- For Android APK builds: **Android Studio** + **JDK 17+** + Android SDK
- Optional for local AI: **Ollama** ([ollama.com](https://ollama.com))

## 2. Install & Run Locally (Laptop / Desktop)

```bash
cd milk-business-app
npm install
npm run build
npm run preview
```

### Installing as a Desktop / Laptop PWA (Works Offline)
1. Start the built app with `npm run preview` (or serve `dist/` on `localhost` / HTTPS).
2. Open the URL in **Google Chrome** or **Microsoft Edge**.
3. Click the **Install App** icon in the browser address bar (or Menu → **Install Smart Milk Business**).
4. Once installed, the app runs in its own window and continues working offline via Service Worker + IndexedDB.

## 3. Install on Your Mobile Phone

Your project is already configured for **both** Android APK installation and Mobile PWA ("Add to Home Screen") installation.

> **Why an `.apk` file wasn't compiled directly on this PC:** Java JDK and Android Studio/SDK are not currently installed on this Windows machine. You can install the app on your phone using any of the 3 options below.

### Option A: Install as a Mobile App (PWA) in 1 Minute (Easiest — No Android Studio Needed)
1. Go to [Netlify Drop](https://app.netlify.com/drop) (free) and drag & drop the built `dist` folder (`C:\Users\user\.gemini\antigravity\scratch\milk-business-app\dist`).
2. Open the generated `https://...` link on your phone in **Chrome** (Android) or **Safari** (iPhone).
3. Tap **Install App** / **Add to Home Screen**.
4. It installs with its own app icon on your phone's home screen and works **100% offline** using local IndexedDB storage.

### Option B: Build the Android APK Automatically with GitHub Actions (No Android Studio Needed)
This project includes a ready-made workflow at `.github/workflows/build-apk.yml`:
1. Push this project folder to a free GitHub repository.
2. Open the **Actions** tab on GitHub and wait ~2 minutes for **Build Android APK** to finish.
3. Download the **`SmartMilkBusiness-debug-apk`** zip, extract `app-debug.apk`, copy it to your Android phone, and tap it to install.

### Option C: Build the Android APK Locally with Android Studio
The Android project is already initialized under `android/` with `@capacitor-community/sqlite` configured.

1. Install **Android Studio** (includes JDK & Android SDK).
2. Build the latest web assets and sync to Android:
   ```bash
   npm run build
   npx cap sync android
   ```
3. Open in Android Studio:
   ```bash
   npx cap open android
   ```
   Or build a debug APK directly from PowerShell:
   ```powershell
   cd android
   .\gradlew.bat assembleDebug
   ```
4. The APK is created at:
   `android/app/build/outputs/apk/debug/app-debug.apk`
5. Transfer `app-debug.apk` to your Android phone and tap it to install (enable **Install from unknown sources** if prompted). All data on Android is stored locally in SQLite — no internet required.

## 4. Setting Up Optional Local AI (Ollama)

Core milk business queries and built-in educational guides work offline with zero setup. To enable open-ended local AI responses on your laptop:

1. Install Ollama from `https://ollama.com`.
2. Pull a model (for example):
   ```bash
   ollama pull llama3
   ```
3. Start Ollama allowing local browser requests:
   ```bash
   OLLAMA_ORIGINS=* ollama serve
   ```
4. Inside the app, go to **Settings → AI**, select **Ollama (Local LLM - Free & Offline)**, set URL to `http://localhost:11434`, and enter your model name (`llama3`).

## 5. Transferring Data Between Android & Laptop

Because Android (SQLite) and Laptop (IndexedDB) are independent offline databases with no cloud server:
1. On Device A, go to **Settings → Backup → Export Full JSON Backup**.
2. Share the `.json` file via USB, Bluetooth, WhatsApp, or email.
3. On Device B, go to **Settings → Backup → Restore JSON Backup** and select the file.
