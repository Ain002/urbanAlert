<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/" />
        </ion-buttons>
        <ion-title>Connexion agent</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <form class="login-form" @submit.prevent="seConnecter">
        <ion-item>
          <ion-input
            v-model="utilisateur"
            label="Nom d’utilisateur"
            label-placement="floating"
            autocomplete="username"
            required
          />
        </ion-item>

        <ion-item>
          <ion-input
            v-model="motDePasse"
            label="Mot de passe"
            label-placement="floating"
            type="password"
            autocomplete="current-password"
            required
          />
        </ion-item>

        <ion-text v-if="erreur" color="danger">
          <p>{{ erreur }}</p>
        </ion-text>

        <ion-button
          class="login-submit"
          type="submit"
          expand="block"
          :disabled="connexionEnCours"
        >
          {{ connexionEnCours ? 'Connexion…' : 'Se connecter' }}
        </ion-button>
      </form>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonBackButton,
  IonButtons,
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { checkLogin } from '@/services/compte';
import { ouvrirSession } from '@/services/agentSession';

const route = useRoute();
const router = useRouter();
const utilisateur = ref('');
const motDePasse = ref('');
const connexionEnCours = ref(false);
const erreur = ref<string | null>(null);

async function seConnecter(): Promise<void> {
  const nomUtilisateur = utilisateur.value.trim();
  if (!nomUtilisateur || !motDePasse.value || connexionEnCours.value) {
    erreur.value = 'Saisis ton nom d’utilisateur et ton mot de passe.';
    return;
  }

  connexionEnCours.value = true;
  erreur.value = null;

  try {
    const compte = await checkLogin(nomUtilisateur, motDePasse.value);
    if (!compte) {
      erreur.value = 'Nom d’utilisateur ou mot de passe incorrect.';
      return;
    }

    ouvrirSession(compte);

    const redirect = route.query.redirect;
    const destination =
      typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
        ? redirect
        : '/';
    await router.replace(destination);
  } catch (cause: unknown) {
    console.error('Erreur de connexion de l’agent :', cause);
    erreur.value =
      cause instanceof Error ? cause.message : 'Impossible de se connecter.';
  } finally {
    connexionEnCours.value = false;
  }
}
</script>

<style scoped>
.login-form {
  max-width: 32rem;
  margin: 0 auto;
}

.login-submit {
  margin-top: 1.5rem;
}
</style>
