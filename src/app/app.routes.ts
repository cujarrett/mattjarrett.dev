import { Routes } from '@angular/router'
import { Home } from './home/home'
import { posts } from './blog/posts'

// Posts sit at the top level under their old blog slugs, so each moved link keeps its path.
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: Home,
    title: 'Matt Jarrett - Staff Software Engineer',
  },
  // The old blog's front page lands here: the home page, opened at its blog section.
  {
    path: 'writing',
    component: Home,
    data: { section: 'writing' },
    title: 'Blog | Matt Jarrett',
  },
  {
    path: '',
    loadComponent: () => import('./blog/blog').then((m) => m.Blog),
    children: posts.map((post) => ({
      path: post.slug,
      loadComponent: post.load,
      title: `${post.title} | Matt Jarrett`,
    })),
  },
  { path: '**', redirectTo: '' },
]
