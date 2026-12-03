import { addDoc, collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import { db } from "./api";
import type { TypeProbleme } from "@/types/ville";

const collect = collection(db, "type_probleme");

export async function getTypesProblemes(): Promise<TypeProbleme[]> {
  const snapshot = await getDocs(collect);
  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
  }) as TypeProbleme);
}

export async function addTypeProbleme(
  typeProbleme: Omit<TypeProbleme, "id">,
): Promise<TypeProbleme> {
  const document = await addDoc(collect, typeProbleme);
  return {
    ...typeProbleme,
    id: document.id,
  };
}

export async function deleteTypeProbleme(id: string): Promise<void> {
  await deleteDoc(doc(db, "type_probleme", id));
}
