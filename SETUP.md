# M.L.A Welding Job Card System
## Firebase Setup Guide — Step by Step

---

## WHAT YOU NEED
- A Gmail / Google account (free)
- A computer with internet
- About 10–15 minutes

---

## STEP 1 — Create a Firebase Project

1. Go to: https://console.firebase.google.com
2. Click **"Add project"** or **"Create a project"**
3. Name it: **mla-welding** (or anything you like)
4. Click **Continue** → disable Google Analytics (not needed) → Click **Create project**
5. Wait for it to create, then click **Continue**

---

## STEP 2 — Set Up the Realtime Database

1. In the left sidebar, click **"Build"** → **"Realtime Database"**
2. Click **"Create Database"**
3. Choose your region: **"United States (us-central1)"** → Click Next
4. Select **"Start in test mode"** → Click **Enable**
5. Copy the database URL — it looks like:
   `https://mla-welding-xxxxx-default-rtdb.firebaseio.com`
   *(You'll need this in Step 4)*

---

## STEP 3 — Get Your Firebase Config

1. Click the **gear icon** (⚙️) next to "Project Overview" → **Project settings**
2. Scroll down to **"Your apps"** section
3. Click the **"</>"** (Web) icon to add a web app
4. App nickname: **mla-welding-app** → Click **Register app**
5. You'll see a config block like this — **copy it all**:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "mla-welding-xxxxx.firebaseapp.com",
  databaseURL: "https://mla-welding-xxxxx-default-rtdb.firebaseio.com",
  projectId: "mla-welding-xxxxx",
  storageBucket: "mla-welding-xxxxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

---

## STEP 4 — Paste Config into app.js

1. Open the **app.js** file in a text editor (Notepad on Windows, TextEdit on Mac)
2. Find this section near the top:

```javascript
const firebaseConfig = {
  apiKey:            "PASTE_YOUR_API_KEY",
  authDomain:        "PASTE_YOUR_AUTH_DOMAIN",
  ...
};
```

3. Replace all the placeholder values with your actual values from Step 3
4. Save the file

---

## STEP 5 — Deploy to Firebase Hosting (Free)

### Option A — Using Firebase CLI (Recommended)

1. Install Node.js from: https://nodejs.org (click "LTS" version)
2. Open **Command Prompt** (Windows) or **Terminal** (Mac)
3. Run these commands one by one:

```
npm install -g firebase-tools
firebase login
```

4. A browser window opens — log in with your Google account
5. Navigate to your project folder:

```
cd path/to/mla-welding
```

6. Initialize and deploy:

```
firebase init hosting
firebase deploy
```

7. When asked "What do you want to use as your public directory?" → type: `.` (a dot)
8. "Configure as single-page app?" → type: `N`
9. After deploy, you get a URL like: **https://mla-welding-xxxxx.web.app** 🎉

### Option B — Manual Upload via Firebase Console

1. Go to Firebase Console → **Hosting** → **Get started**
2. Follow the on-screen steps
3. Upload all files: index.html, app.js, style.css, manifest.json, firebase.json

---

## STEP 6 — Share with Your Team

1. Copy your app URL (e.g. `https://mla-welding-xxxxx.web.app`)
2. Send it via WhatsApp to your workers
3. On their phones, they open the link in Chrome and can tap:
   **"Add to Home Screen"** → works like an app!

---

## TROUBLESHOOTING

**"Permission denied" error:**
- Go to Firebase Console → Realtime Database → Rules
- Set both `.read` and `.write` to `true` and publish

**App shows "Connection Error":**
- Double-check your firebaseConfig values in app.js
- Make sure databaseURL is included

**Data not syncing:**
- Refresh the page
- Check internet connection

---

## NEED HELP?
Take a screenshot of any error and share it — happy to assist!
