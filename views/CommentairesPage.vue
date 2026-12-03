<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/" />
        </ion-buttons>
        <ion-title>Commentaires</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <h1>Commentaires du problème</h1>
      <p v-if="chargement">Chargement des commentaires…</p>
      <ion-text v-else-if="erreur" color="danger">
        <p>Impossible de charger les commentaires : {{ erreur }}</p>
      </ion-text>
      <ion-list v-else-if="commentaires.length">
        <ion-item v-for="commentaire in commentaires" :key="commentaire.id">
          <ion-label>
            <div class="comment-meta">
              <strong>
                {{
                  (commentaire.source && nomsComptesParId.get(commentaire.source)) ||
                  'Utilisateur anonyme'
                }}
              </strong>
              <time>{{ formatDate(commentaire.date.toDate()) }}</time>
            </div>
            <p class="comment-text">{{ commentaire.texte }}</p>
          </ion-label>
        </ion-item>
      </ion-list>
      <p v-else>Aucun commentaire pour ce problème.</p>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonBackButton,
  IonButtons,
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
import { getCommentairesParProbleme } from '@/services/commentaire';
import { getNomsComptes } from '@/services/compteNoms';
import { formatDate } from '@/utils/format';
import type { Commentaire } from '@/types/ville';
import type { CompteNom } from '@/services/compteNoms';

const route = useRoute();
const commentaires = ref<Commentaire[]>([]);
const nomsComptes = ref<CompteNom[]>([]);
const chargement = ref(true);
const erreur = ref<string | null>(null);

const nomsComptesParId = computed(
  () => new Map(nomsComptes.value.map((compte) => [compte.id, compte.utilisateur] as const)),
);

onMounted(async () => {
  const problemeId = route.params.problemeId;
  if (typeof problemeId !== 'string') {
    erreur.value = 'Identifiant du problème invalide.';
    chargement.value = false;
    return;
  }

  try {
    [commentaires.value, nomsComptes.value] = await Promise.all([
      getCommentairesParProbleme(problemeId),
      getNomsComptes(),
    ]);
  } catch (cause: unknown) {
    console.error('Erreur de lecture des commentaires du problème :', cause);
    erreur.value = cause instanceof Error ? cause.message : 'Erreur inconnue';
  } finally {
    chargement.value = false;
  }
});
</script>

<style scoped>
.comment-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}

.comment-meta time {
  color: var(--ion-color-medium);
  white-space: nowrap;
}

.comment-text {
  margin-top: 0.75rem;
  white-space: pre-wrap;
}
</style>
