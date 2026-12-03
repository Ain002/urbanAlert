import { addDoc, collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import { db } from "./api";
import type { EtatProbleme } from "@/types/ville";

const collect = collection(db, "etat_probleme");

export async function getEtatsProblemes(): Promise<EtatProbleme[]> {
  const snapshot = await getDocs(collect);
  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
  }) as EtatProbleme);
}

export async function addEtatProbleme(
  etatProbleme: Omit<EtatProbleme, "id">,
): Promise<EtatProbleme> {
  const document = await addDoc(collect, etatProbleme);
  return {
    ...etatProbleme,
    id: document.id,
  };
}

export async function deleteEtatProbleme(id: string): Promise<void> {
  await deleteDoc(doc(db, "etat_probleme", id));
}
