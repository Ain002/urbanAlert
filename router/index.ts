import { createRouter, createWebHistory } from '@ionic/vue-router';
import CommentairesPage from '@/views/CommentairesPage.vue';
import HomePage from '@/views/HomePage.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: HomePage },
    {
      path: '/problemes/:problemeId/commentaires',
      name: 'commentaires-probleme',
      component: CommentairesPage,
    },
  ],
});

export default router;