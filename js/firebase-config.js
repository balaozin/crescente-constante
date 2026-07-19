// ============================================================
//  CRESCENTE CONSTANTE – Configuração do Firebase
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDgBbHLh4OnSLPPBlsV0_Q3oT066KjkHrg",
  authDomain: "portal-crescente-constante.firebaseapp.com",
  projectId: "portal-crescente-constante",
  storageBucket: "portal-crescente-constante.firebasestorage.app",
  messagingSenderId: "215411784457",
  appId: "1:215411784457:web:996557279d67220acab1d8"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);