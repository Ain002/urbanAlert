import { addDoc, collection, deleteDoc, doc, getDocs, query, where } from "firebase/firestore";
import { db } from "./api";
import type { Compte } from "@/types/ville";
import { crypt } from "@/utils/crypt";

const collect = collection(db, "compte");
const { hashPassword, verifyPassword } = crypt();

async function compteExist(utilisateur: string): Promise<boolean> {
  const comptes = await getComptes();
  return comptes.some((c) => c.utilisateur === utilisateur);
}

export async function getComptes(): Promise<Compte[]> {
  const snapshot = await getDocs(collect);
  return snapshot.docs.map((document) => {
    const data = document.data();
    return {
      ...data,
      id: typeof data.id === "string" ? data.id : document.id,
    } as Compte;
  });
}

export async function addCompte(compte: Omit<Compte, "id">): Promise<Compte | null> {
  if (await compteExist(compte.utilisateur)) return null;
  compte.mdp = await hashPassword(compte.mdp);
  const document = await addDoc(collect, compte);
  return {
    ...compte,
    id: document.id,
  };
}

export async function deleteCompte(id: string): Promise<void> {
  const matches = await getDocs(query(collect, where("id", "==", id)));

  if (matches.size > 1) {
    throw new Error(`Plusieurs comptes ont l'identifiant ${id}.`);
  }

  const match = matches.docs[0];
  if (match) {
    await deleteDoc(match.ref);
    return;
  }

  await deleteDoc(doc(db, "compte", id));
}

export async function checkLogin(utilisateur: string, mdp: string): Promise<Compte | null> {
  const comptes = await getComptes();
  const compte = comptes.find((c) => c.utilisateur === utilisateur);

  if (!compte) return null;

  const ok = await verifyPassword(mdp, compte.mdp);
  if (!ok) return null;

  return compte;
}
