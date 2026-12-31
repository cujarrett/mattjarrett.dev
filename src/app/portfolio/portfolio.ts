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
      description: 'Can computers make art? My daughter asked, so we found out',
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
      description: 'Discogs vinyl collection search, defaults to my collection',
      url: 'https://myvinyl.mattjarrett.dev',
      img: 'portfolio/my-vinyl.png',
    },
    {
      title: 'Go Template in YAML',
      description: 'YAML sees {{ }} and shrugs. This VS Code extension colors it in.',
      url: 'https://marketplace.visualstudio.com/items?itemName=cujarrett.gotemplate-yaml',
      img: 'portfolio/gotemplate-yaml.png',
    },
    {
      title: 'Launchpad',
      description: 'You declare what you want. The platform puts it in the air.',
      url: 'https://launchpad.mattjarrett.dev/',
      img: 'portfolio/launchpad.png',
    },
    {
      title: 'Jerks',
      description: 'A live map of everyone trying to break into my homelab',
      url: 'https://jerks.mattjarrett.dev',
      img: 'portfolio/jerks.png',
    },
    {
      title: 'Round Trip',
      description: 'Press a button and follow the request to my homelab and back',
      url: 'https://roundtrip.mattjarrett.dev',
      img: 'portfolio/roundtrip.png',
    },
  ])
}
