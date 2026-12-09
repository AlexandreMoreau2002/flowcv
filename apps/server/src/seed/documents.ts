import type { CvDocument } from '@flowcv/cv'

// Fictitious people only: no real name, contact or career path (INV-5).

const baseLayout: CvDocument['layout'] = {
  fmt: 'A4',
  cols: 1,
  font: 'Source Sans 3',
  base: 9.5,
  name: 9,
  head: 2.5,
  lh: 1.22,
  mx: 13,
  my: 11,
  gap: 7,
  datePos: 'below',
  hStyle: 'line',
  caps: false,
  accent: '#1A1A1A',
  align: 'left',
  photo: false
}

export const camilleBase: CvDocument = {
  schemaVersion: 1,
  header: {
    name: 'Camille Exemple',
    role: 'Développeuse web full-stack',
    contacts: 'Grenoble\ncamille.demo@exemple.fr\n06 00 00 00 01'
  },
  layout: baseLayout,
  sections: [
    {
      id: 'profil',
      title: 'Profil',
      col: 'main',
      vis: true,
      items: [{ t: 'Cinq ans à construire des applications web accessibles, testées et sobres.' }]
    },
    {
      id: 'experiences',
      title: 'Expériences',
      col: 'main',
      vis: true,
      items: [
        {
          h: 'Développeuse full-stack',
          s: 'Atelier Fictif',
          d: '2022 – aujourd’hui',
          l: 'Grenoble',
          b: ['Refonte d’un portail client en React et TypeScript.', 'Mise en place des tests de bout en bout.']
        },
        {
          h: 'Développeuse front-end',
          s: 'Studio Imaginaire',
          d: '2020 – 2022',
          l: 'Lyon',
          b: ['Design system partagé entre trois produits.']
        }
      ]
    },
    {
      id: 'competences',
      title: 'Compétences',
      col: 'side',
      vis: true,
      items: [{ k: 'TypeScript · React · Node.js · SQL · Playwright' }]
    }
  ]
}

export const camilleVariant: CvDocument = {
  ...camilleBase,
  header: { ...camilleBase.header, role: 'Développeuse front-end React' },
  layout: { ...baseLayout, accent: '#2F4B6E', hStyle: 'fill' }
}

export const louisBase: CvDocument = {
  schemaVersion: 1,
  header: {
    name: 'Louis Fictif',
    role: 'Chef de projet data',
    contacts: 'Nantes\nlouis.demo@exemple.fr'
  },
  layout: { ...baseLayout, font: 'Lora', accent: '#3C5A45', cols: 2 },
  sections: [
    {
      id: 'profil',
      title: 'Profil',
      col: 'main',
      vis: true,
      items: [{ t: 'Pilotage de projets data entre équipes métier et équipes techniques.' }]
    },
    {
      id: 'experiences',
      title: 'Expériences',
      col: 'main',
      vis: true,
      items: [
        {
          h: 'Chef de projet data',
          s: 'Coopérative Exemple',
          d: '2021 – aujourd’hui',
          l: 'Nantes',
          b: ['Tableaux de bord pour quarante agences.']
        }
      ]
    },
    {
      id: 'langues',
      title: 'Langues',
      col: 'side',
      vis: true,
      items: [{ k: 'Français · Anglais courant' }]
    }
  ]
}
