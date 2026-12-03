import type { GeoPoint, Timestamp } from "firebase/firestore";

export interface Commune {
  id: string,
  nom: string,
}

export interface Compte {
    id: string,
    utilisateur: string,
    mdp: string,
    date_creation: Timestamp,
    etat: number,
    commune_id: string,
}

export interface TypeProbleme {
    id: string,
    libelle: string,
}

export interface Probleme {
    id: string,
    localisation: GeoPoint,
    commune_id: string,
    image: string,
    type_probleme_id: string,
    nom_personne: string,
    contact: string,
    date: Timestamp, 
}

export interface Etat {
    id: string,
    libelle: string,
}

export interface EtatProbleme {
    id: string,
    probleme_id: string,
    etat_id: string,
    date: Timestamp,
}

export interface Commentaire {
    id: string,
    probleme_id: string,
    texte: string,
    date: Timestamp,
    compte_id: string | null,
}