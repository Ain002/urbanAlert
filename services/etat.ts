import { addDoc, collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import { db } from "./api";
import type { Etat } from "@/types/ville";

const collect = collection(db, "etat");

export async function getEtats(): Promise<Etat[]> {
  const snapshot = await getDocs(collect);
  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
  }) as Etat);
}

export async function addEtat(etat: Omit<Etat, "id">): Promise<Etat> {
  const document = await addDoc(collect, etat);
  return {
    ...etat,
    id: document.id,
  };
}

export async function deleteEtat(id: string): Promise<void> {
  await deleteDoc(doc(db, "etat", id));
}
