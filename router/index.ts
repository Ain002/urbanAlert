import { createRouter, createWebHistory } from '@ionic/vue-router';
import CommentairesPage from '@/views/CommentairesPage.vue';
import ConnexionPage from '@/views/ConnexionPage.vue';
import HomePage from '@/views/HomePage.vue';
import ProblemeDetailPage from '@/views/ProblemeDetailPage.vue';
import SaisieProblemePage from '@/views/SaisieProblemePage.vue';
import ParametresPage from '@/views/ParametresPage.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: HomePage },
    {
      path: '/connexion',
      name: 'connexion-agent',
      component: ConnexionPage,
    },
    {
      path: '/problemes/nouveau',
      name: 'saisie-probleme',
      component: SaisieProblemePage,
    },
    {
      path: '/problemes/:problemeId/commentaires',
      name: 'commentaires-probleme',
      component: CommentairesPage,
    },
    {
      path: '/problemes/:problemeId',
      name: 'probleme-details',
      component: ProblemeDetailPage,
    },
    {
  path: '/parametres',
  name: 'parametres',
  component: ParametresPage,
},
  ],
});

export default router;