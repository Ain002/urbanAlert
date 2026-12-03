import { collection, getDocs } from "firebase/firestore";
import { db } from "./api";

export interface CompteNom {
  id: string;
  utilisateur: string;
}

const collect = collection(db, "compte");

export async function getNomsComptes(): Promise<CompteNom[]> {
  const snapshot = await getDocs(collect);
  return snapshot.docs.map((document) => {
    const data = document.data();
    return {
      id: typeof data.id === "string" ? data.id : document.id,
      utilisateur: data.utilisateur as string,
    };
  });
}
