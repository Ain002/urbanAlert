import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyApZdteaKFY3ay8ej_lZvfLAWY9l91EwrY',
  authDomain: 'comprob-95ede.firebaseapp.com',
  projectId: 'comprob-95ede',
  storageBucket: 'comprob-95ede.firebasestorage.app',
  messagingSenderId: '1028929336004',
  appId: '1:1028929336004:web:af1db6754653d16a510f91',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
