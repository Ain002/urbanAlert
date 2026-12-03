import { initializeApp } from 'firebase/app';
import { collection, getDocs, getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyApZdteaKFY3ay8ej_lZvfLAWY9l91EwrY',
  authDomain: 'comprob-95ede.firebaseapp.com',
  projectId: 'comprob-95ede',
  storageBucket: 'comprob-95ede.firebasestorage.app',
  messagingSenderId: '1028929336004',
  appId: '1:1028929336004:web:af1db6754653d16a510f91',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export interface Commune {
  id: string;
  [field: string]: unknown;
  nom: string;
}

export async function getCommunes(): Promise<Commune[]> {
  const snapshot = await getDocs(collection(db, 'commune'));
  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
    nom: document.data().nom as string,
  }));
}
