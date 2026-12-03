<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>UrbanAlert</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <p v-if="chargement">Chargement des communes…</p>
      <ion-text v-else-if="erreur" color="danger">
        <p>Impossible de lire Firestore : {{ erreur }}</p>
      </ion-text>
      <template v-else-if="communes.length">
        <p>{{ communes.length }} commune(s) chargée(s).</p>
        <ion-list>
          <ion-item v-for="commune in communes" :key="commune.id">
            <ion-label>{{ commune.nom }}</ion-label>
          </ion-item>
        </ion-list>
      </template>
      <p v-else>Connexion réussie, mais la collection « commune » est vide.</p>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { getCommunes, type Commune } from '@/services/api';

const communes = ref<Commune[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

onMounted(async () => {
  try {
    communes.value = await getCommunes();
  } catch (cause: unknown) {
    console.error('Erreur de lecture de la collection commune :', cause);
    erreur.value = cause instanceof Error ? cause.message : 'Erreur inconnue';
  } finally {
    chargement.value = false;
  }
});
</script>
