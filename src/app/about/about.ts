import { ChangeDetectionStrategy, Component } from '@angular/core'
import { NgOptimizedImage } from '@angular/common'
import { Reveal } from '../shared/reveal'

interface Skill {
  name: string
  percent: number
  color: string
}

@Component({
  selector: 'app-about',
  imports: [NgOptimizedImage, Reveal],
  templateUrl: './about.html',
  styleUrl: './about.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class About {
  protected readonly certifications = [
    {
      name: 'Certified Kubernetes Application Developer (CKAD)',
      url: 'https://www.credly.com/badges/274f4c4a-ffdb-4caa-9ece-82338d7fa974',
      img: 'certified-kubernetes-application-developer.png',
    },
    {
      name: 'AWS Certified Solutions Architect – Associate',
      url: 'https://www.credly.com/badges/54ba35f8-3a60-4a9e-bc4c-de18aa47a5e4',
      img: 'aws-certified-solutions-architect–associate.png',
    },
    {
      name: 'HashiCorp Certified: Terraform Associate',
      url: 'https://www.credly.com/badges/5af85d36-e997-4591-b745-fec9283ff656',
      img: 'hashicorp-certified-terraform-associate.png',
    },
  ]

  protected readonly experience = [
    {
      title: 'Staff Engineer, Platform Engineering - State Farm',
      period: '2026 to Present',
      description: 'Working hard to build an internal developer platform that makes people smile.',
    },
    {
      title: 'Sr Software Engineer - State Farm',
      period: '2019 to 2026',
      description:
        'Led cloud native and DevOps change for the telematics platform across public cloud, mobile, and IoT, working on culture as much as code.',
    },
    {
      title: 'Software Engineer - State Farm',
      period: '2017 to 2019',
      description:
        'Built React, Node, and Kubernetes services for high priority enterprise work. Mentored teammates and taught modern JavaScript.',
    },
    {
      title: 'Software Engineer - State Farm',
      period: '2015 to 2017',
      description:
        'Built web services that give developers safe test data on demand, since then patented and used millions of times across the company.',
    },
    {
      title: 'Software Engineer - State Farm',
      period: '2011 to 2015',
      description:
        'Automated test stand up and tear down, cutting days to minutes. Taught Java, recruited on campus, and mentored interns who all went full time.',
    },
  ]

  // AWS and Kubernetes match the platform chart: orange in AWS, blue in the cluster.
  protected readonly skills: Skill[] = [
    { name: 'AWS', percent: 50, color: '#ff9d0a' },
    { name: 'JavaScript', percent: 90, color: '#ffd500' },
    { name: 'Angular', percent: 15, color: '#ff1f3d' },
    { name: 'Go', percent: 10, color: '#19e0e6' },
    { name: 'Kubernetes', percent: 65, color: '#4a82ff' },
    { name: 'Terraform', percent: 60, color: '#7b2fff' },
    { name: 'IoT', percent: 50, color: '#ff2ec4' },
  ]
}
