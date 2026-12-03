import { collection, getDocs, addDoc, deleteDoc, doc, query, where } from "firebase/firestore";
import { db } from "./api";
import type { Commune } from "@/types/ville";

const collect = collection(db, "commune");

export async function getCommunes(): Promise<Commune[]> {
  const snapshot = await getDocs(collect);
  return snapshot.docs.map((document) => {
    const data = document.data();
    return {
      ...data,
      id: typeof data.id === 'string' ? data.id : document.id,
      nom: data.nom as string,
    };
  });
}

export async function addCommune(commune: Omit<Commune, 'id'>): Promise<Commune> {
  const document = await addDoc(collect, commune);
  return {
    ...commune,
    id: document.id
  };
}

export async function deleteCommune(id: string): Promise<void> {
  const matches = await getDocs(query(collect, where('id', '==', id)));

  if (matches.size > 1) {
    throw new Error(`Plusieurs communes ont l'identifiant ${id}.`);
  }

  const match = matches.docs[0];
  if (match) {
    await deleteDoc(match.ref);
    return;
  }

  await deleteDoc(doc(db, "commune", id));
}