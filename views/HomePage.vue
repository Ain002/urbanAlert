<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>UrbanAlert</ion-title>
        <ion-buttons slot="end">
          <ion-button
  :router-link="{ name: 'parametres' }"
  aria-label="Paramètres"
>
  <ion-icon :icon="settingsOutline" aria-hidden="true" />
</ion-button>
          <ion-button
            v-if="!agentSession"
            :router-link="{ name: 'connexion-agent' }"
            aria-label="Connexion agent de commune"
          >
            <ion-icon :icon="logInOutline" aria-hidden="true" />
          </ion-button>
          <template v-else>
            <span class="agent-name">{{ agentSession.utilisateur }}</span>
            <ion-button
              fill="clear"
              aria-label="Déconnexion de l’agent"
              @click="fermerSession"
            >
              <ion-icon :icon="logOutOutline" aria-hidden="true" />
            </ion-button>
          </template>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <h1>Problèmes signalés</h1>
      <ion-button :router-link="{ name: 'saisie-probleme' }">
        Signaler un problème
      </ion-button>
      <p v-if="chargement">Chargement des problèmes…</p>
      <ion-text v-else-if="erreur" color="danger">
        <p>Impossible de charger les problèmes : {{ erreur }}</p>
      </ion-text>
      <template v-else-if="problemes.length">
        <p>{{ problemes.length }} problème(s) signalé(s).</p>
        <ion-card
          v-for="probleme in problemes"
          :key="probleme.id"
          class="probleme-card-clickable"
          role="link"
          tabindex="0"
          @click="ouvrirDetails(probleme.id)"
          @keydown.enter.prevent="ouvrirDetails(probleme.id)"
        >
          <div
            class="probleme-card-layout"
            :class="{ 'sans-image': !probleme.image }"
          >
            <img
              v-if="probleme.image"
              class="probleme-image"
              :src="imageSrc(probleme.image)"
              alt="Image du problème signalé"
            />
            <div class="probleme-card-details">
              <ion-card-header class="probleme-card-header">
                <ion-card-title>
                  {{ typesProblemesParId.get(probleme.type_probleme_id) ?? probleme.type_probleme_id }}
                </ion-card-title>
                <ion-badge color="secondary">
                  {{ etatLibelleParProbleme.get(probleme.id) ?? 'État inconnu' }}
                </ion-badge>
              </ion-card-header>
              <ion-card-content>
                <p>Commune : {{ communesParId.get(probleme.commune_id) ?? probleme.commune_id }}</p>
                <p>
                  Type :
                  {{ typesProblemesParId.get(probleme.type_probleme_id) ?? probleme.type_probleme_id }}
                </p>
                <p v-if="probleme.nom_personne">Nom : {{ probleme.nom_personne }}</p>
                <p>Date : {{ formatDate(probleme.date.toDate()) }}</p>
                <div class="comment-button">
                  <ion-button
                    size="small"
                    fill="outline"
                    @click.stop
                    :router-link="{ name: 'commentaires-probleme', params: { problemeId: probleme.id } }"
                  >
                    Commentaires
                  </ion-button>
                </div>
              </ion-card-content>
            </div>
          </div>
        </ion-card>
      </template>
      <p v-else>Aucun problème signalé pour le moment.</p>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonContent,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonBadge,
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import { logInOutline, logOutOutline, settingsOutline } from 'ionicons/icons';
import { getProblemes } from '@/services/probleme';
import { getCommunes } from '@/services/commune';
import { getTypesProblemes } from '@/services/typeprobleme';
import { getEtats } from '@/services/etat';
import { getEtatsProblemes } from '@/services/etatprobleme';
import { agentSession, fermerSession } from '@/services/agentSession';
import { formatDate } from '@/utils/format';
import { convertImage } from '@/utils/image';
import type {
  Commune,
  Etat,
  EtatProbleme,
  Probleme,
  TypeProbleme,
} from '@/types/ville';

const problemes = ref<Probleme[]>([]);
const communes = ref<Commune[]>([]);
const typesProblemes = ref<TypeProbleme[]>([]);
const etats = ref<Etat[]>([]);
const etatsProblemes = ref<EtatProbleme[]>([]);
const { reconstruireDataUrl } = convertImage();
const router = useRouter();
const chargement = ref(true);
const erreur = ref<string | null>(null);

function imageSrc(base64: string): string {
  return base64.startsWith('data:')
    ? base64
    : reconstruireDataUrl(base64, 'image/jpeg');
}

function ouvrirDetails(problemeId: string): void {
  void router.push({ name: 'probleme-details', params: { problemeId } });
}

const communesParId = computed(
  () => new Map(communes.value.map((commune) => [commune.id, commune.nom] as const)),
);
const typesProblemesParId = computed(
  () =>
    new Map(
      typesProblemes.value.map((typeProbleme) => [typeProbleme.id, typeProbleme.libelle] as const),
    ),
);
const etatsParId = computed(
  () => new Map(etats.value.map((etat) => [etat.id, etat.libelle] as const)),
);
const etatLibelleParProbleme = computed(() => {
  const derniersEtats = new Map<string, EtatProbleme>();

  for (const etatProbleme of etatsProblemes.value) {
    const etatActuel = derniersEtats.get(etatProbleme.probleme_id);
    if (!etatActuel || etatProbleme.date.toMillis() > etatActuel.date.toMillis()) {
      derniersEtats.set(etatProbleme.probleme_id, etatProbleme);
    }
  }

  return new Map(
    Array.from(derniersEtats, ([problemeId, etatProbleme]) => [
      problemeId,
      etatsParId.value.get(etatProbleme.etat_id) ?? etatProbleme.etat_id,
    ] as const),
  );
});

onIonViewWillEnter(async () => {
  chargement.value = true;
  erreur.value = null;

  try {
    [
      problemes.value,
      communes.value,
      typesProblemes.value,
      etats.value,
      etatsProblemes.value,
    ] = await Promise.all([
      getProblemes(),
      getCommunes(),
      getTypesProblemes(),
      getEtats(),
      getEtatsProblemes(),
    ]);
  } catch (cause: unknown) {
    console.error('Erreur de lecture des données de l’accueil :', cause);
    erreur.value = cause instanceof Error ? cause.message : 'Erreur inconnue';
  } finally {
    chargement.value = false;
  }
});
</script>

<style scoped>
.probleme-card-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.agent-name {
  max-width: 8rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.probleme-card-clickable {
  cursor: pointer;
}

.probleme-card-header ion-card-title {
  flex: 1;
}

.probleme-card-layout {
  display: grid;
  grid-template-columns: 6rem minmax(0, 1fr);
  align-items: stretch;
}

.probleme-card-layout.sans-image {
  grid-template-columns: minmax(0, 1fr);
}

.probleme-image {
  width: 100%;
  height: 100%;
  min-height: 9rem;
  padding: 0.75rem 0 0.75rem 0.75rem;
  object-fit: cover;
  border-radius: 1.25rem;
}

.probleme-card-details {
  min-width: 0;
}

.comment-button {
  display: flex;
  justify-content: flex-end;
  margin-top: 1rem;
}
</style>
