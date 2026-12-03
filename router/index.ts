import { createRouter, createWebHistory } from '@ionic/vue-router';
import CommentairesPage from '@/views/CommentairesPage.vue';
import HomePage from '@/views/HomePage.vue';
import ProblemeDetailPage from '@/views/ProblemeDetailPage.vue';
import SaisieProblemePage from '@/views/SaisieProblemePage.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: HomePage },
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
  ],
});

export default router;