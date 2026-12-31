import { ChangeDetectionStrategy, Component } from '@angular/core'
import { NgOptimizedImage } from '@angular/common'
import { RouterLink } from '@angular/router'
import { featureImage, posts } from '../blog/posts'
import { Reveal } from '../shared/reveal'

function shuffle<T>(array: T[]): T[] {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

interface Project {
  title: string
  // One line on hover, so 40 characters at most.
  description: string
  url: string
  img: string
}

@Component({
  selector: 'app-portfolio',
  imports: [NgOptimizedImage, Reveal, RouterLink],
  templateUrl: './portfolio.html',
  styleUrl: './portfolio.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Portfolio {
  protected readonly featureImage = featureImage
  // Newest first. Each tile is drawn from the post's feature image and title.
  protected readonly posts = posts
  protected readonly projects = shuffle<Project>([
    {
      title: 'js-pollock',
      description: 'My daughter asked if computers make art',
      url: 'https://jspollock.mattjarrett.dev',
      img: 'portfolio/js-pollock.png',
    },
    {
      title: 'Destiny Insights',
      description: 'Node Twitter bot w/ 70k users',
      url: 'https://twitter.com/destinyinsights',
      img: 'portfolio/destiny-insights.png',
    },
    {
      title: 'ES6 in Six Hours',
      description: 'Learn ES6 in Six One Hour Sessions',
      url: 'https://github.com/cujarrett/es6-in-six-hours',
      img: 'portfolio/es6-in-six-hours.png',
    },
    {
      title: 'my-vinyl',
      description: 'Search any Discogs vinyl collection',
      url: 'https://myvinyl.mattjarrett.dev',
      img: 'portfolio/my-vinyl.png',
    },
    {
      title: 'Go Template in YAML',
      description: 'Colors in the {{ }} that YAML ignores',
      url: 'https://marketplace.visualstudio.com/items?itemName=cujarrett.gotemplate-yaml',
      img: 'portfolio/gotemplate-yaml.png',
    },
    {
      title: 'Launchpad',
      description: 'Declare it. The platform launches it.',
      url: 'https://launchpad.mattjarrett.dev/',
      img: 'portfolio/launchpad.png',
    },
    {
      title: 'Jerks',
      description: 'Everyone trying to break into my homelab',
      url: 'https://jerks.mattjarrett.dev',
      img: 'portfolio/jerks.png',
    },
    {
      title: 'Round Trip',
      description: 'Follow a click to my homelab and back',
      url: 'https://roundtrip.mattjarrett.dev',
      img: 'portfolio/roundtrip.png',
    },
  ])
}
