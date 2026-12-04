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
      <ion-text v-if="erreurPublication" color="danger">
        <p>{{ erreurPublication }}</p>
      </ion-text>
    </ion-content>

    <ion-footer>
      <ion-toolbar>
        <div class="comment-composer">
          <ion-text v-if="agentSession && commentaireCommeCommune" color="primary">
            <p>Publié au nom de la commune via {{ agentSession.utilisateur }}.</p>
          </ion-text>
          <ion-text v-else-if="agentSession" color="medium">
            <p>Ce compte n’appartient pas à la commune du problème ; le commentaire sera anonyme.</p>
          </ion-text>
          <ion-textarea
            v-model="nouveauCommentaire"
            :label="commentaireCommeCommune ? 'Commentaire de la commune' : 'Votre commentaire'"
            label-placement="floating"
            placeholder="Écrire un commentaire…"
            :auto-grow="true"
            :disabled="publicationEnCours"
          />
          <ion-button
            fill="clear"
            aria-label="Publier le commentaire"
            :disabled="!nouveauCommentaire.trim() || publicationEnCours"
            @click="posterCommentaire"
          >
            <ion-icon :icon="sendOutline" aria-hidden="true" />
          </ion-button>
        </div>
      </ion-toolbar>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Timestamp } from 'firebase/firestore';
import { sendOutline } from 'ionicons/icons';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonTextarea,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { addCommentaire, getCommentairesParProbleme } from '@/services/commentaire';
import { getNomsComptes } from '@/services/compteNoms';
import { getProblemeParId } from '@/services/probleme';
import { agentSession } from '@/services/agentSession';
import { formatDate } from '@/utils/format';
import type { Commentaire } from '@/types/ville';
import type { CompteNom } from '@/services/compteNoms';

const route = useRoute();
const commentaires = ref<Commentaire[]>([]);
const nomsComptes = ref<CompteNom[]>([]);
const problemeCommuneId = ref<string | null>(null);
const chargement = ref(true);
const erreur = ref<string | null>(null);
const nouveauCommentaire = ref('');
const publicationEnCours = ref(false);
const erreurPublication = ref<string | null>(null);

const nomsComptesParId = computed(
  () => new Map(nomsComptes.value.map((compte) => [compte.id, compte.utilisateur] as const)),
);
const commentaireCommeCommune = computed(
  () =>
    agentSession.value !== null
    && agentSession.value.commune_id === problemeCommuneId.value,
);

async function posterCommentaire(): Promise<void> {
  const problemeId = route.params.problemeId;
  const texte = nouveauCommentaire.value.trim();

  if (typeof problemeId !== 'string' || !texte || publicationEnCours.value) {
    return;
  }

  publicationEnCours.value = true;
  erreurPublication.value = null;

  try {
    const commentaire = await addCommentaire({
      probleme_id: problemeId,
      texte,
      date: Timestamp.now(),
      source: commentaireCommeCommune.value ? agentSession.value?.id ?? null : null,
    });
    commentaires.value = [commentaire, ...commentaires.value];
    nouveauCommentaire.value = '';
  } catch (cause: unknown) {
    console.error('Erreur de publication du commentaire :', cause);
    erreurPublication.value =
      cause instanceof Error ? cause.message : 'Impossible de publier le commentaire.';
  } finally {
    publicationEnCours.value = false;
  }
}

onMounted(async () => {
  const problemeId = route.params.problemeId;
  if (typeof problemeId !== 'string') {
    erreur.value = 'Identifiant du problème invalide.';
    chargement.value = false;
    return;
  }

  try {
    const [commentairesCharges, nomsCharges, probleme] = await Promise.all([
      getCommentairesParProbleme(problemeId),
      getNomsComptes(),
      getProblemeParId(problemeId),
    ]);
    commentaires.value = commentairesCharges;
    nomsComptes.value = nomsCharges;
    problemeCommuneId.value = probleme?.commune_id ?? null;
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

.comment-composer {
  display: flex;
  align-items: flex-end;
  gap: 0.5rem;
  padding: 0.25rem 0.75rem;
}

.comment-composer ion-textarea {
  flex: 1;
}
</style>
