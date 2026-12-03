<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>UrbanAlert</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <h1>Problèmes signalés</h1>
      <p v-if="chargement">Chargement des problèmes…</p>
      <ion-text v-else-if="erreur" color="danger">
        <p>Impossible de charger les problèmes : {{ erreur }}</p>
      </ion-text>
      <template v-else-if="problemes.length">
        <p>{{ problemes.length }} problème(s) signalé(s).</p>
        <ion-card v-for="probleme in problemes" :key="probleme.id">
          <ion-card-header>
            <ion-card-title>
              {{ typesProblemesParId.get(probleme.type_probleme_id) ?? probleme.type_probleme_id }}
            </ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p>Commune : {{ communesParId.get(probleme.commune_id) ?? probleme.commune_id }}</p>
            <p>
              Type :
              {{ typesProblemesParId.get(probleme.type_probleme_id) ?? probleme.type_probleme_id }}
            </p>
            <p v-if="probleme.nom_personne">Nom : {{ probleme.nom_personne }}</p>
            <p>Date : {{ formatDate(probleme.date.toDate()) }}</p>
          </ion-card-content>
        </ion-card>
      </template>
      <p v-else>Aucun problème signalé pour le moment.</p>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonContent,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonHeader,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { getProblemes } from '@/services/probleme';
import { getCommunes } from '@/services/commune';
import { getTypesProblemes } from '@/services/typeprobleme';
import { formatDate } from '@/utils/format';
import type { Commune, Probleme, TypeProbleme } from '@/types/ville';

const problemes = ref<Probleme[]>([]);
const communes = ref<Commune[]>([]);
const typesProblemes = ref<TypeProbleme[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

const communesParId = computed(
  () => new Map(communes.value.map((commune) => [commune.id, commune.nom] as const)),
);
const typesProblemesParId = computed(
  () =>
    new Map(
      typesProblemes.value.map((typeProbleme) => [typeProbleme.id, typeProbleme.libelle] as const),
    ),
);

onMounted(async () => {
  try {
    [problemes.value, communes.value, typesProblemes.value] = await Promise.all([
      getProblemes(),
      getCommunes(),
      getTypesProblemes(),
    ]);
  } catch (cause: unknown) {
    console.error('Erreur de lecture de la collection problème :', cause);
    erreur.value = cause instanceof Error ? cause.message : 'Erreur inconnue';
  } finally {
    chargement.value = false;
  }
});
</script>
