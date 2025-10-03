// 🔥 CONFIGURAÇÃO DO FIREBASE
// SUBSTITUA AS INFORMAÇÕES ABAIXO PELAS SUAS CHAVES DO FIREBASE

// ⚠️ IMPORTANTE: Substitua este objeto pelas suas configurações do Firebase
const firebaseConfig = {
  // 🔥 CONFIGURAÇÕES DO FIREBASE - PROJETO CONFIGURADO E FUNCIONANDO!
  apiKey: "AIzaSyDKB2ip_7s1UN2Cj1lu1hkp0WoLBpRdq8I",
 authDomain: "anonymous-707e4.firebaseapp.com",
  projectId: "anonymous-707e4",
  storageBucket: "anonymous-707e4.firebasestorage.app",
  messagingSenderId: "998622563951",
  appId: "1:998622563951:web:56c413dc8dd21d8e1c479a",
  measurementId: "G-0J6NKPSPV3"
};

// 🚀 Inicializar Firebase
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar serviços
const db = getFirestore(app);
const auth = getAuth(app);

// Exportar para uso global
window.db = db;
window.auth = auth;

console.log('🔥 Firebase inicializado com sucesso!');
