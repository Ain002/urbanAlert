<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/" />
        </ion-buttons>
        <ion-title>Détail du problème</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <p v-if="chargement" class="ion-padding">Chargement du problème…</p>
      <ion-text v-else-if="erreur" color="danger" class="ion-padding">
        <p>{{ erreur }}</p>
      </ion-text>
      <div v-else-if="probleme" class="detail-layout">
        <section class="map-section" aria-label="Carte du trajet">
          <div ref="mapContainer" class="position-map" />
          <p v-if="erreurPosition" class="position-error">{{ erreurPosition }}</p>
          <p v-if="chargementTrajet" class="route-status">Calcul du trajet routier…</p>
          <p v-if="erreurTrajet" class="route-error">{{ erreurTrajet }}</p>
          <div class="map-legend">
            <span><i class="marker-dot marker-start" /> Position actuelle</span>
            <span><i class="route-line" /> Trajet routier (OSRM)</span>
            <span><i class="marker-dot marker-destination" /> Lieu du problème</span>
          </div>
        </section>

        <section class="problem-details">
          <img
            v-if="probleme.image"
            class="problem-image"
            :src="imageSrc(probleme.image)"
            alt="Image du problème signalé"
          />
          <div class="problem-heading">
            <h1>{{ typeProblemeLibelle }}</h1>
            <ion-badge color="secondary">{{ etatLibelle }}</ion-badge>
          </div>
          <p>Commune : {{ communeNom }}</p>
          <p>Type : {{ typeProblemeLibelle }}</p>
          <p v-if="probleme.nom_personne">Nom : {{ probleme.nom_personne }}</p>
          <p v-if="probleme.contact">Contact : {{ probleme.contact }}</p>
          <p>Date : {{ formatDate(probleme.date.toDate()) }}</p>
          <p>
            Position :             {{ probleme.localisation.latitude }},
            {{ probleme.localisation.longitude }}
          </p>
        </section>
      </div>
      <p v-else class="ion-padding">Problème introuvable.</p>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonBackButton,
  IonBadge,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { getCommunes } from '@/services/commune';
import { getEtats } from '@/services/etat';
import { getEtatsProblemes } from '@/services/etatprobleme';
import { getProblemeParId } from '@/services/probleme';
import { getTypesProblemes } from '@/services/typeprobleme';
import { formatDate } from '@/utils/format';
import { convertImage } from '@/utils/image';
import { creerCarteProbleme } from '@/utils/map';
import type { CarteProbleme } from '@/utils/map';
import type { Commune, Etat, EtatProbleme, Probleme, TypeProbleme } from '@/types/ville';

const route = useRoute();
const { reconstruireDataUrl } = convertImage();
const probleme = ref<Probleme | null>(null);
const mapContainer = ref<HTMLDivElement | null>(null);
const communes = ref<Commune[]>([]);
const typesProblemes = ref<TypeProbleme[]>([]);
const etats = ref<Etat[]>([]);
const etatsProblemes = ref<EtatProbleme[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);
const erreurPosition = ref<string | null>(null);
const erreurTrajet = ref<string | null>(null);
const chargementTrajet = ref(false);
let carteProbleme: CarteProbleme | null = null;

function imageSrc(base64: string): string {
  return base64.startsWith('data:')
    ? base64
    : reconstruireDataUrl(base64, 'image/jpeg');
}

const communeNom = computed(() => {
  if (!probleme.value) {
    return '';
  }

  return communes.value.find((commune) => commune.id === probleme.value?.commune_id)?.nom
    ?? probleme.value.commune_id;
});

const typeProblemeLibelle = computed(() => {
  if (!probleme.value) {
    return '';
  }

  return typesProblemes.value.find(
    (type) => type.id === probleme.value?.type_probleme_id,
  )?.libelle ?? probleme.value.type_probleme_id;
});

const etatLePlusRecent = computed(() => {
  if (!probleme.value) {
    return null;
  }

  return etatsProblemes.value
    .filter((etatProbleme) => etatProbleme.probleme_id === probleme.value?.id)
    .sort((a, b) => b.date.toMillis() - a.date.toMillis())[0] ?? null;
});

const etatLibelle = computed(() => {
  const etatProbleme = etatLePlusRecent.value;
  if (!etatProbleme) {
    return 'État inconnu';
  }

  return etats.value.find((etat) => etat.id === etatProbleme.etat_id)?.libelle
    ?? etatProbleme.etat_id;
});

onMounted(async () => {
  const problemeId = route.params.problemeId;
  if (typeof problemeId !== 'string') {
    erreur.value = 'Identifiant du problème invalide.';
    chargement.value = false;
    return;
  }

  try {
    const [problemeCharge, communesChargees, typesCharges, etatsCharges, historiqueCharge] =
      await Promise.all([
        getProblemeParId(problemeId),
        getCommunes(),
        getTypesProblemes(),
        getEtats(),
        getEtatsProblemes(),
      ]);

    probleme.value = problemeCharge;
    communes.value = communesChargees;
    typesProblemes.value = typesCharges;
    etats.value = etatsCharges;
    etatsProblemes.value = historiqueCharge;
  } catch (cause: unknown) {
    console.error('Erreur de chargement du détail du problème :', cause);
    erreur.value = cause instanceof Error ? cause.message : 'Erreur inconnue';
  } finally {
    chargement.value = false;
  }

  if (probleme.value && !erreur.value) {
    await nextTick();
    const container = mapContainer.value;
    if (container) {
      carteProbleme = creerCarteProbleme(container, probleme.value.localisation, {
        onErreurPosition: (message) => { erreurPosition.value = message; },
        onErreurTrajet: (message) => { erreurTrajet.value = message; },
        onChargementTrajet: (chargementEnCours) => {
          chargementTrajet.value = chargementEnCours;
        },
      });
      carteProbleme?.obtenirPositionActuelle();
    }
  }
});

onBeforeUnmount(() => {
  carteProbleme?.detruire();
  carteProbleme = null;
});
</script>

<style scoped>
.detail-layout {
  min-height: 100%;
}

.map-section {
  position: relative;
  height: 50vh;
  min-height: 15rem;
}

.position-map {
  width: 100%;
  height: 100%;
  background: var(--ion-color-light);
}

.position-error {
  position: absolute;
  right: 0.5rem;
  bottom: 3rem;
  left: 0.5rem;
  z-index: 1000;
  margin: 0;
  padding: 0.5rem;
  background: var(--ion-background-color);
  border-radius: 0.5rem;
  text-align: center;
}

.route-status,
.route-error {
  position: absolute;
  right: 0.5rem;
  left: 0.5rem;
  z-index: 1000;
  margin: 0;
  padding: 0.5rem;
  background: var(--ion-background-color);
  border-radius: 0.5rem;
  text-align: center;
}

.route-status {
  top: 0.5rem;
}

.route-error {
  top: 0.5rem;
  color: var(--ion-color-danger);
}

.map-legend {
  position: absolute;
  right: 0.5rem;
  bottom: 0.5rem;
  left: 0.5rem;
  z-index: 1000;
  display: flex;
  justify-content: center;
  gap: 1rem;
  padding: 0.5rem;
  background: var(--ion-background-color);
  border-radius: 0.5rem;
  font-size: 0.8rem;
}

.map-legend span {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.marker-dot {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
}

.marker-start {
  background: #4285f4;
}

.marker-destination {
  background: #dc362e;
}

.route-line {
  width: 1rem;
  height: 0;
  border-top: 3px solid #174ea6;
}

.problem-details {
  padding: 1rem;
}

.problem-image {
  display: block;
  width: 100%;
  max-height: 12rem;
  margin-bottom: 1rem;
  object-fit: cover;
  border-radius: 0.75rem;
}

.problem-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.problem-heading h1 {
  flex: 1;
  margin: 0;
}
</style>
