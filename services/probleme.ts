import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./api";
import type { Probleme } from "@/types/ville";

const collect = collection(db, "probleme");

export async function getProblemes(): Promise<Probleme[]> {
  const snapshot = await getDocs(collect);
  return snapshot.docs.map((document) => {
    const data = document.data();
    return {
      ...data,
      id: typeof data.id === "string" ? data.id : document.id,
    } as Probleme;
  });
}

export async function getProblemeParId(id: string): Promise<Probleme | null> {
  const matches = await getDocs(query(collect, where("id", "==", id)));

  if (matches.size > 1) {
    throw new Error(`Plusieurs problèmes ont l'identifiant ${id}.`);
  }

  const match = matches.docs[0];
  if (match) {
    const data = match.data();
    return {
      ...data,
      id: typeof data.id === "string" ? data.id : match.id,
    } as Probleme;
  }

  const document = await getDoc(doc(db, "probleme", id));
  if (!document.exists()) {
    return null;
  }

  const data = document.data();
  return {
    ...data,
    id: typeof data.id === "string" ? data.id : document.id,
  } as Probleme;
}

export async function addProbleme(probleme: Omit<Probleme, "id">): Promise<Probleme> {
  const document = await addDoc(collect, probleme);
  return {
    ...probleme,
    id: document.id,
  };
}

export async function addProblemeAvecEtatInitial(
  probleme: Omit<Probleme, "id">,
  etatId: string,
): Promise<Probleme> {
  const problemeRef = doc(collect);
  const etatProblemeRef = doc(collection(db, "etat_probleme"));
  const batch = writeBatch(db);

  batch.set(problemeRef, probleme);
  batch.set(etatProblemeRef, {
    probleme_id: problemeRef.id,
    etat_id: etatId,
    date: probleme.date,
  });

  await batch.commit();

  return {
    ...probleme,
    id: problemeRef.id,
  };
}

export async function deleteProbleme(id: string): Promise<void> {
  const matches = await getDocs(query(collect, where("id", "==", id)));

  if (matches.size > 1) {
    throw new Error(`Plusieurs problèmes ont l'identifiant ${id}.`);
  }

  const match = matches.docs[0];
  if (match) {
    await deleteDoc(match.ref);
    return;
  }

  await deleteDoc(doc(db, "probleme", id));
}
