<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/" />
        </ion-buttons>
        <ion-title>Paramètres</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-list>
        <ion-item>
          <ion-select
            label="Thème"
            :value="themeMode"
            interface="popover"
            @ionChange="changerTheme($event.detail.value)"
          >
            <ion-select-option value="system">Selon l’appareil</ion-select-option>
            <ion-select-option value="light">Clair</ion-select-option>
            <ion-select-option value="dark">Sombre</ion-select-option>
          </ion-select>
        </ion-item>
      </ion-list>

      <ion-text v-if="erreur" color="danger">
        <p>Impossible d’enregistrer le thème : {{ erreur }}</p>
      </ion-text>

      <ion-list>
        <ion-item>
          <ion-label>
            <h2>Localisation</h2>
            <p>
              {{ erreurLocalisation ? 'Indisponible' : libelleAutorisation(etatLocalisation) }}
            </p>
          </ion-label>
          <ion-button
            v-if="etatLocalisation !== 'granted' && etatLocalisation !== 'denied'"
            slot="end"
            :disabled="!estAndroid || (etatLocalisation === null && !erreurLocalisation)"
            @click="demanderLocalisation"
          >
            Autoriser
          </ion-button>
        </ion-item>

        <ion-item>
          <ion-label>
            <h2>Notifications</h2>
            <p>
              {{ erreurNotifications ? 'Indisponible' : libelleAutorisation(etatNotifications) }}
            </p>
          </ion-label>
          <ion-button
            v-if="etatNotifications !== 'granted' && etatNotifications !== 'denied'"
            slot="end"
            :disabled="!estAndroid || (etatNotifications === null && !erreurNotifications)"
            @click="demanderNotifications"
          >
            Autoriser
          </ion-button>
        </ion-item>

        <ion-item>
          <ion-label>
            <h2>Appareil photo</h2>
            <p>
              La prise de photo utilise l’interface système Android et ne
              nécessite pas d’autorisation caméra séparée pour UrbanAlert.
            </p>
          </ion-label>
        </ion-item>
      </ion-list>

      <ion-text v-if="erreurLocalisation" color="danger">
        <p>Impossible de vérifier la localisation : {{ erreurLocalisation }}</p>
      </ion-text>
      <ion-text v-if="erreurNotifications" color="danger">
        <p>Impossible de vérifier les notifications : {{ erreurNotifications }}</p>
      </ion-text>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Capacitor } from '@capacitor/core';
import type { PermissionState } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { PushNotifications } from '@capacitor/push-notifications';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import { definirTheme, themeMode } from '@/services/theme';

const erreur = ref<string | null>(null);
const estAndroid = Capacitor.getPlatform() === 'android';
const etatLocalisation = ref<PermissionState | null>(null);
const etatNotifications = ref<PermissionState | null>(null);
const erreurLocalisation = ref<string | null>(null);
const erreurNotifications = ref<string | null>(null);

function libelleAutorisation(etat: PermissionState | null): string {
  if (etat === null) {
    return estAndroid ? 'Vérification en cours…' : 'Disponible dans l’application Android';
  }

  switch (etat) {
    case 'granted':
      return 'Autorisée';
    case 'denied':
      return 'Refusée — à modifier dans les paramètres Android';
    case 'prompt-with-rationale':
      return 'À confirmer';
    default:
      return 'Pas encore demandée';
  }
}

function messageErreur(cause: unknown): string {
  return cause instanceof Error ? cause.message : 'Erreur inconnue';
}

async function actualiserAutorisations(): Promise<void> {
  if (!estAndroid) return;

  try {
    const resultat = await Geolocation.checkPermissions();
    etatLocalisation.value = resultat.location;
    erreurLocalisation.value = null;
  } catch (cause: unknown) {
    console.error('Erreur de vérification de la localisation :', cause);
    erreurLocalisation.value = messageErreur(cause);
  }

  try {
    const resultat = await PushNotifications.checkPermissions();
    etatNotifications.value = resultat.receive;
    erreurNotifications.value = null;
  } catch (cause: unknown) {
    console.error('Erreur de vérification des notifications :', cause);
    erreurNotifications.value = messageErreur(cause);
  }
}

async function demanderLocalisation(): Promise<void> {
  try {
    const resultat = await Geolocation.requestPermissions({
      permissions: ['location'],
    });
    etatLocalisation.value = resultat.location;
    erreurLocalisation.value = null;
  } catch (cause: unknown) {
    console.error('Erreur de demande de localisation :', cause);
    erreurLocalisation.value = messageErreur(cause);
  }
}

async function demanderNotifications(): Promise<void> {
  try {
    const resultat = await PushNotifications.requestPermissions();
    etatNotifications.value = resultat.receive;
    erreurNotifications.value = null;
  } catch (cause: unknown) {
    console.error('Erreur de demande des notifications :', cause);
    erreurNotifications.value = messageErreur(cause);
  }
}

async function changerTheme(value: unknown): Promise<void> {
  if (value !== 'system' && value !== 'light' && value !== 'dark') return;

  try {
    await definirTheme(value);
    erreur.value = null;
  } catch (cause: unknown) {
    console.error('Erreur lors de l’enregistrement du thème :', cause);
    erreur.value = cause instanceof Error ? cause.message : 'Erreur inconnue';
  }
}

onIonViewWillEnter(() => {
  void actualiserAutorisations();
});
</script>