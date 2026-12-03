import { addDoc, collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import { db } from "./api";
import type { Probleme } from "@/types/ville";

const collect = collection(db, "probleme");

export async function getProblemes(): Promise<Probleme[]> {
  const snapshot = await getDocs(collect);
  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
  }) as Probleme);
}

export async function addProbleme(probleme: Omit<Probleme, "id">): Promise<Probleme> {
  const document = await addDoc(collect, probleme);
  return {
    ...probleme,
    id: document.id,
  };
}

export async function deleteProbleme(id: string): Promise<void> {
  await deleteDoc(doc(db, "probleme", id));
}
