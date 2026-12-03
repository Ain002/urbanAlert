import { addDoc, collection, deleteDoc, doc, getDocs, query, where } from "firebase/firestore";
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

export async function addProbleme(probleme: Omit<Probleme, "id">): Promise<Probleme> {
  const document = await addDoc(collect, probleme);
  return {
    ...probleme,
    id: document.id,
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
