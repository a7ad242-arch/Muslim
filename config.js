// ============================================================
//  MUSLIM APP — OWNER CONFIGURATION
//  Edit this ONE file (you can do it on GitHub from your phone).
// ============================================================

// 1) Your email. The account you create with this email becomes the OWNER
//    and gets the Owner Panel inside the app.
export const OWNER_EMAIL = 'a7ad244@gmail.com';

// 2) Firebase (free) — makes accounts "live" so parents can log in from any phone.
//    Paste the config from Firebase console › Project settings › Your apps › Web app.
//    Leave it as null to run without a server (accounts stay on each phone).
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBaxZd8EXND9OZsyHl8aIEddnleeqlBN_0",
  authDomain: "muslim-8b6dc.firebaseapp.com",
  projectId: "muslim-8b6dc",
  storageBucket: "muslim-8b6dc.firebasestorage.app",
  messagingSenderId: "290119873302",
  appId: "1:290119873302:web:14ce7eaaba5bdffa675637"
};
/* Example — replace with yours:
export const FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/

// 3) App name shown on screens (optional)
/* Firebase App Check (bot / DDoS protection for the database). Optional: paste your reCAPTCHA v3 SITE key here
   (the site key is public — never put a secret key here). Leave '' to keep it off. */
export const APP_CHECK_SITE_KEY = '';

export const APP_NAME = { en: 'Muslim', ar: 'مسلم' };

// 4) Allow opening in a normal browser tab (true) or only from the Home Screen (false)
export const HOME_SCREEN_ONLY = true;
