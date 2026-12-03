import { addDoc, collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import { db } from "./api";
import type { Commentaire } from "@/types/ville";

const collect = collection(db, "commentaire");

export async function getCommentaires(): Promise<Commentaire[]> {
  const snapshot = await getDocs(collect);
  return snapshot.docs.map((document) => ({
    ...document.data(),
    id: document.id,
  }) as Commentaire);
}

export async function addCommentaire(
  commentaire: Omit<Commentaire, "id">,
): Promise<Commentaire> {
  const document = await addDoc(collect, commentaire);
  return {
    ...commentaire,
    id: document.id,
  };
}

export async function deleteCommentaire(id: string): Promise<void> {
  await deleteDoc(doc(db, "commentaire", id));
}
