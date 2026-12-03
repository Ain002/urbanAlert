import { addDoc, collection, deleteDoc, doc, getDocs, query, where } from "firebase/firestore";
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

export async function getCommentairesParProbleme(
  problemeId: string,
): Promise<Commentaire[]> {
  const snapshot = await getDocs(query(collect, where("probleme_id", "==", problemeId)));
  return snapshot.docs
    .map((document) => ({
      ...document.data(),
      id: document.id,
    }) as Commentaire)
    .sort((a, b) => b.date.toMillis() - a.date.toMillis());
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
