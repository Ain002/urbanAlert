<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/" />
        </ion-buttons>
        <ion-title>Nouveau signalement</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <form @submit.prevent="soumettre">
        <ion-item>
          <ion-select
            v-model="communeId"
            label="Commune"
            label-placement="floating"
            placeholder="Choisir une commune"
            :disabled="chargementListes"
          >
            <ion-select-option
              v-for="commune in communes"
              :key="commune.id"
              :value="commune.id"
            >
              {{ commune.nom }}
            </ion-select-option>
          </ion-select>
        </ion-item>

        <ion-item>
          <ion-select
            v-model="typeProblemeId"
            label="Type de problème"
            label-placement="floating"
            placeholder="Choisir un type"
            :disabled="chargementListes"
          >
            <ion-select-option
              v-for="type in typesProblemes"
              :key="type.id"
              :value="type.id"
            >
              {{ type.libelle }}
            </ion-select-option>
          </ion-select>
        </ion-item>

        <ion-text v-if="erreurChargement" color="danger">
          <p>{{ erreurChargement }}</p>
        </ion-text>

        <h2>Localisation</h2>

        <div class="lieu-recherche">
          <ion-input
            v-model="recherche"
            label="Rechercher une adresse ou un lieu"
            label-placement="floating"
          />
          <ion-button
            type="button"
            :disabled="!recherche.trim() || rechercheEnCours"
            @click="rechercherLieu"
          >
            {{ rechercheEnCours ? 'Recherche…' : 'Rechercher' }}
          </ion-button>
        </div>

        <ion-text v-if="erreurRecherche" color="danger">
          <p>{{ erreurRecherche }}</p>
        </ion-text>

        <ion-list v-if="resultats.length">
          <ion-item
            v-for="lieu in resultats"
            :key="`${lieu.lat}-${lieu.lon}`"
            button
            @click="choisirLieu(lieu)"
          >
            {{ lieu.display_name }}
          </ion-item>
        </ion-list>

        <ion-text v-if="erreurLocalisation" color="warning">
          <p>{{ erreurLocalisation }}</p>
        </ion-text>

        <div ref="elementCarte" class="carte" />

        <p v-if="localisation">
          Position choisie :
          {{ localisation.latitude.toFixed(6) }},
          {{ localisation.longitude.toFixed(6) }}
        </p>
        <p v-else>
          Choisis un point sur la carte, recherche un lieu ou autorise ta position.
        </p>

        <ion-item>
          <ion-input
            v-model="nomPersonne"
            label="Nom"
            label-placement="floating"
            autocomplete="name"
          />
        </ion-item>

        <ion-item>
          <ion-input
            v-model="contact"
            label="Contact"
            label-placement="floating"
            type="tel"
            autocomplete="tel"
          />
        </ion-item>

        <ion-item class="photo-selection">
          <ion-label>Photo du problème</ion-label>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            @change="choisirPhoto"
          />
        </ion-item>

        <img
          v-if="apercuPhoto"
          class="apercu-photo"
          :src="apercuPhoto"
          alt="Aperçu de la photo du problème"
        />

        <ion-text v-if="erreurPhoto" color="danger">
          <p>{{ erreurPhoto }}</p>
        </ion-text>

        <ion-text v-if="erreurPublication" color="danger">
          <p>{{ erreurPublication }}</p>
        </ion-text>

        <ion-button
          class="bouton-envoi"
          type="submit"
          expand="block"
          :disabled="publicationEnCours || chargementListes || !etatInitialId"
        >
          {{ publicationEnCours ? 'Envoi en cours…' : 'Envoyer le signalement' }}
        </ion-button>
      </form>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { GeoPoint, Timestamp } from 'firebase/firestore';
import * as L from 'leaflet';
import {
  IonBackButton,
  IonButtons,
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';

import 'leaflet/dist/leaflet.css';

import { getCommunes } from '@/services/commune';
import { addProblemeAvecEtatInitial } from '@/services/probleme';
import { getEtats } from '@/services/etat';
import { getTypesProblemes } from '@/services/typeprobleme';
import { convertImage } from '@/utils/image';
import type { Commune, Etat, TypeProbleme } from '@/types/ville';

interface Coordonnees {
  latitude: number;
  longitude: number;
}

interface ResultatLieu {
  lat: string;
  lon: string;
  display_name: string;
}

const router = useRouter();
const elementCarte = ref<HTMLDivElement | null>(null);

const communes = ref<Commune[]>([]);
const typesProblemes = ref<TypeProbleme[]>([]);
const etatInitialId = ref('');
const communeId = ref('');
const typeProblemeId = ref('');

const localisation = ref<Coordonnees | null>(null);
const recherche = ref('');
const resultats = ref<ResultatLieu[]>([]);
const rechercheEnCours = ref(false);

const nomPersonne = ref('');
const contact = ref('');
const photoBase64 = ref('');
const apercuPhoto = ref('');

const chargementListes = ref(true);
const publicationEnCours = ref(false);
const erreurChargement = ref<string | null>(null);
const erreurLocalisation = ref<string | null>(null);
const erreurRecherche = ref<string | null>(null);
const erreurPhoto = ref<string | null>(null);
const erreurPublication = ref<string | null>(null);

const {
  imageVersBase64FirestoreContain,
  reconstruireDataUrl,
} = convertImage();

let carte: L.Map | null = null;
let marqueur: L.CircleMarker | null = null;

// Centre initial à adapter si ta zone de signalement est ailleurs.
const CENTRE_INITIAL: L.LatLngExpression = [-18.8792, 47.5079];

function normaliserLibelle(libelle: string): string {
  return libelle
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('fr-FR');
}

function definirLocalisation(position: Coordonnees): void {
  localisation.value = position;

  if (!carte) return;

  if (marqueur) {
    marqueur.setLatLng([position.latitude, position.longitude]);
  } else {
    marqueur = L.circleMarker(
      [position.latitude, position.longitude],
      {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: '#3880ff',
        fillOpacity: 1,
      },
    ).addTo(carte);
  }

  carte.setView([position.latitude, position.longitude], 16);
}

function obtenirPositionAppareil(): void {
  if (!navigator.geolocation) {
    erreurLocalisation.value =
      'La géolocalisation n’est pas disponible sur cet appareil.';
    return;
  }

  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      erreurLocalisation.value = null;
      definirLocalisation({
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
    },
    () => {
      erreurLocalisation.value =
        'Position indisponible ou permission refusée. Choisis un point sur la carte.';
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
  );
}

function estResultatLieu(value: unknown): value is ResultatLieu {
  if (typeof value !== 'object' || value === null) return false;

  const lieu = value as Record<string, unknown>;
  return (
    typeof lieu.lat === 'string'
    && typeof lieu.lon === 'string'
    && typeof lieu.display_name === 'string'
  );
}

async function rechercherLieu(): Promise<void> {
  const requete = recherche.value.trim();
  if (!requete || rechercheEnCours.value) return;

  rechercheEnCours.value = true;
  erreurRecherche.value = null;
  resultats.value = [];

  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      limit: '5',
      'accept-language': 'fr',
      q: requete,
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    );

    if (!response.ok) {
      throw new Error(`Erreur du service de recherche (${response.status}).`);
    }

    const donnees: unknown = await response.json();

    if (!Array.isArray(donnees)) {
      throw new Error('La réponse du service de recherche est invalide.');
    }

    resultats.value = donnees.filter(estResultatLieu);

    if (!resultats.value.length) {
      erreurRecherche.value = 'Aucun lieu trouvé.';
    }
  } catch (cause: unknown) {
    console.error('Erreur de recherche de lieu :', cause);
    erreurRecherche.value =
      cause instanceof Error
        ? cause.message
        : 'Impossible de rechercher ce lieu.';
  } finally {
    rechercheEnCours.value = false;
  }
}

function choisirLieu(lieu: ResultatLieu): void {
  const latitude = Number(lieu.lat);
  const longitude = Number(lieu.lon);

  if (
    !Number.isFinite(latitude)
    || !Number.isFinite(longitude)
    || latitude < -90
    || latitude > 90
    || longitude < -180
    || longitude > 180
  ) {
    erreurRecherche.value = 'Les coordonnées reçues sont invalides.';
    return;
  }

  erreurRecherche.value = null;
  resultats.value = [];
  definirLocalisation({ latitude, longitude });
}

async function choisirPhoto(event: Event): Promise<void> {
  const input = event.currentTarget;
  if (!(input instanceof HTMLInputElement)) return;

  const fichier = input.files?.[0];
  if (!fichier) return;

  if (!fichier.type.startsWith('image/')) {
    erreurPhoto.value = 'Choisis un fichier image.';
    photoBase64.value = '';
    apercuPhoto.value = '';
    return;
  }

  try {
    const resultat = await imageVersBase64FirestoreContain(fichier, {
      format: 'image/jpeg',
      qualite: 0.6,
    });

    photoBase64.value = resultat.base64;
    apercuPhoto.value = reconstruireDataUrl(
      resultat.base64,
      resultat.mimeType,
    );
    erreurPhoto.value = null;
  } catch (cause: unknown) {
    console.error('Erreur de traitement de la photo :', cause);
    photoBase64.value = '';
    apercuPhoto.value = '';
    erreurPhoto.value =
      cause instanceof Error
        ? cause.message
        : 'Impossible de traiter cette photo.';
  }
}

async function soumettre(): Promise<void> {
  erreurPublication.value = null;

  if (!communeId.value) {
    erreurPublication.value = 'Choisis une commune.';
    return;
  }

  if (!typeProblemeId.value) {
    erreurPublication.value = 'Choisis un type de problème.';
    return;
  }

  if (!localisation.value) {
    erreurPublication.value = 'Choisis une position sur la carte.';
    return;
  }

  if (!etatInitialId.value) {
    erreurPublication.value = 'Aucun état initial « créé » n’est disponible.';
    return;
  }

  publicationEnCours.value = true;

  try {
    await addProblemeAvecEtatInitial({
      localisation: new GeoPoint(
        localisation.value.latitude,
        localisation.value.longitude,
      ),
      commune_id: communeId.value,
      image: photoBase64.value,
      type_probleme_id: typeProblemeId.value,
      nom_personne: nomPersonne.value.trim(),
      contact: contact.value.trim(),
      date: Timestamp.now(),
    }, etatInitialId.value);

    await router.replace('/');
  } catch (cause: unknown) {
    console.error('Erreur d’enregistrement du problème :', cause);
    erreurPublication.value =
      cause instanceof Error
        ? cause.message
        : 'Impossible d’enregistrer le signalement.';
  } finally {
    publicationEnCours.value = false;
  }
}

onMounted(async () => {
  if (elementCarte.value) {
    carte = L.map(elementCarte.value).setView(CENTRE_INITIAL, 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(carte);

    carte.on('click', (event: L.LeafletMouseEvent) => {
      definirLocalisation({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    });
  }

  obtenirPositionAppareil();

  try {
    const [communesChargees, typesCharges, etats] = await Promise.all([
      getCommunes(),
      getTypesProblemes(),
      getEtats(),
    ]);
    communes.value = communesChargees;
    typesProblemes.value = typesCharges;

    const etatInitial: Etat | undefined = etats.find(
      (etat) => normaliserLibelle(etat.libelle) === 'cree',
    );

    if (etatInitial) {
      etatInitialId.value = etatInitial.id;
    } else {
      const libellesDisponibles = etats.map((etat) => etat.libelle).join(', ');
      erreurChargement.value =
        `État initial « créé » introuvable. États chargés : ${
          libellesDisponibles || 'aucun'
        }.`;
    }
  } catch (cause: unknown) {
    console.error('Erreur de chargement des listes :', cause);
    erreurChargement.value =
      'Impossible de charger les communes, les types ou les états.';
  } finally {
    chargementListes.value = false;
  }
});

onUnmounted(() => {
  carte?.remove();
  carte = null;
});
</script>

<style scoped>
.lieu-recherche {
  display: flex;
  align-items: flex-end;
  gap: 0.5rem;
  margin: 1rem 0;
}

.lieu-recherche ion-input {
  flex: 1;
}

.carte {
  width: 100%;
  height: 320px;
  margin-top: 1rem;
  border-radius: 8px;
}

.photo-selection {
  margin-top: 1rem;
}

.apercu-photo {
  display: block;
  max-width: 100%;
  max-height: 280px;
  margin: 1rem auto;
  object-fit: contain;
}

.bouton-envoi {
  margin-top: 1.5rem;
}
</style>