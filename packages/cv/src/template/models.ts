import { applyTemplate, type PlanRow, type TemplateContent } from './template'
import { fixtureCvDocument } from '../schema/fixture'
import type { CvDocument } from '../schema/document'
import type { CvLayout } from '../schema/layout'

export type TemplateModel = TemplateContent & { id: string; name: { fr: string; en: string } }

const layout = (settings: Partial<CvLayout>): CvLayout => ({ ...fixtureCvDocument.layout, ...settings })
const row = (title: string, settings: Partial<PlanRow> = {}): PlanRow => ({ title, col: 'main', vis: true, ...settings })

const ONE_COLUMN = [row('Profil'), row('Expériences'), row('Projets'), row('Compétences'), row('Formation'), row('Langues'), row('Centres d’intérêt')]
const TWO_COLUMNS = [
  row('Profil'), row('Expériences'), row('Projets'),
  row('Compétences', { col: 'side' }), row('Langues', { col: 'side' }), row('Formation', { col: 'side' }), row('Centres d’intérêt', { col: 'side' })
]

// La galerie de départ. Les deux premiers modèles tiennent sur une colonne : les plus sûrs face à un logiciel de tri.
export const TEMPLATE_MODELS: TemplateModel[] = [
  { id: 'simple', name: { fr: 'Sobre', en: 'Plain' }, layout: layout({ datePos: 'right' }), plan: ONE_COLUMN },
  {
    id: 'classic',
    name: { fr: 'Classique', en: 'Classic' },
    layout: layout({ font: 'EB Garamond', base: 11, align: 'center', hStyle: 'both', caps: true, datePos: 'right', contact: 'bar', accent: '#1F3A5F' }),
    plan: ONE_COLUMN
  },
  {
    id: 'columns',
    name: { fr: 'Deux colonnes', en: 'Two columns' },
    layout: layout({ cols: 2, colW: 66, accent: '#1F5673', contact: 'icon', hStyle: 'line' }),
    plan: TWO_COLUMNS.map((line) => (line.title === 'Langues' ? { ...line, view: { as: 'levels', level: 'dots' } } : line))
  },
  {
    id: 'banner',
    name: { fr: 'Bandeau', en: 'Banner' },
    layout: layout({ zone: 'header', accent: '#1F4E79', font: 'Open Sans', nameFont: 'Montserrat', base: 9, hStyle: 'bar', contact: 'icon', iconStyle: 'circle', datePos: 'right' }),
    plan: ONE_COLUMN
  },
  {
    id: 'sidebar',
    name: { fr: 'Colonne latérale', en: 'Sidebar' },
    layout: layout({ cols: 2, colW: 68, headPos: 'left', zone: 'header', accent: '#24523B', font: 'Roboto', base: 9, hStyle: 'plain', caps: true, contact: 'icon', datePos: 'right', linkUnderline: false }),
    plan: TWO_COLUMNS
  },
  {
    id: 'mixed',
    name: { fr: 'Mixte', en: 'Mixed' },
    layout: layout({ cols: 2, mix: true, colW: 50, font: 'IBM Plex Sans', base: 9, accent: '#7A2E2E', hStyle: 'fill', datePos: 'right' }),
    plan: [
      row('Profil', { col: 'full' }), row('Expériences', { col: 'full' }), row('Projets', { col: 'full' }),
      row('Compétences'), row('Langues'), row('Formation', { col: 'side' }), row('Centres d’intérêt', { col: 'side' })
    ]
  }
]

const sampleSections = {
  fr: [
    { id: 'profil', title: 'Profil', items: [{ t: 'Développeuse web depuis six ans. Applications accessibles, testées et simples à reprendre.' }] },
    {
      id: 'experiences',
      title: 'Expériences',
      items: [
        { h: 'Développeuse full-stack', s: 'Atelier Fictif', d: 'Janv. 2024 à aujourd’hui', l: 'Grenoble', b: ['Refonte d’un portail client utilisé par quarante agences.', 'Tests de bout en bout sur les parcours principaux.'] },
        { h: 'Développeuse front-end', s: 'Studio Imaginaire', d: 'Sept. 2020 à déc. 2023', l: 'Lyon', b: ['Composants partagés entre trois produits.', 'Temps de chargement divisé par deux.'] }
      ]
    },
    { id: 'projets', title: 'Projets', items: [{ h: 'Carnet de sentiers', d: 'Mars 2025', t: 'Application libre pour préparer ses randonnées.', links: [{ url: 'https://exemple.fr/sentiers' }] }] },
    { id: 'competences', title: 'Compétences', items: [{ h: 'Interface', t: 'TypeScript, React, CSS', lv: 5 }, { h: 'Serveur', t: 'Node.js, SQL', lv: 4 }, { h: 'Qualité', t: 'Playwright, Vitest', lv: 4 }] },
    { id: 'formation', title: 'Formation', items: [{ h: 'Licence informatique', s: 'Université Exemple', d: 'Juin 2020', l: 'Grenoble' }] },
    { id: 'langues', title: 'Langues', items: [{ h: 'Français', lv: 5 }, { h: 'Anglais', lv: 4 }] },
    { id: 'interets', title: 'Centres d’intérêt', items: [{ t: 'Escalade, photographie' }] }
  ],
  en: [
    { id: 'profil', title: 'Profile', items: [{ t: 'Web developer for six years. Accessible, tested applications that are easy to maintain.' }] },
    {
      id: 'experiences',
      title: 'Experience',
      items: [
        { h: 'Full-stack developer', s: 'Fictional Workshop', d: 'Jan 2024 to present', l: 'Grenoble', b: ['Rebuilt a customer portal used by forty branches.', 'End-to-end tests on the main journeys.'] },
        { h: 'Front-end developer', s: 'Imaginary Studio', d: 'Sep 2020 to Dec 2023', l: 'Lyon', b: ['Components shared by three products.', 'Loading time cut in half.'] }
      ]
    },
    { id: 'projets', title: 'Projects', items: [{ h: 'Trail notebook', d: 'Mar 2025', t: 'Open source application to plan hikes.', links: [{ url: 'https://exemple.fr/trails' }] }] },
    { id: 'competences', title: 'Skills', items: [{ h: 'Front end', t: 'TypeScript, React, CSS', lv: 5 }, { h: 'Back end', t: 'Node.js, SQL', lv: 4 }, { h: 'Quality', t: 'Playwright, Vitest', lv: 4 }] },
    { id: 'formation', title: 'Education', items: [{ h: 'Bachelor in computer science', s: 'Example University', d: 'Jun 2020', l: 'Grenoble' }] },
    { id: 'langues', title: 'Languages', items: [{ h: 'French', lv: 5 }, { h: 'English', lv: 4 }] },
    { id: 'interets', title: 'Interests', items: [{ t: 'Climbing, photography' }] }
  ]
}

// Un CV fictif, pour montrer un template sans aucun contenu du compte.
export function sampleDocument(lang: 'fr' | 'en' = 'fr'): CvDocument {
  return {
    schemaVersion: 2,
    header: {
      name: 'Camille Exemple',
      role: lang === 'en' ? 'Web developer' : 'Développeuse web',
      contacts: 'Grenoble\ncamille.demo@exemple.fr\n06 00 00 00 01',
      links: [{ url: 'https://github.com/camille-demo' }]
    },
    layout: { ...fixtureCvDocument.layout },
    sections: structuredClone(sampleSections[lang]).map((section) => ({ ...section, col: 'main', vis: true }))
  }
}

export function templatePreview(template: TemplateContent, lang: 'fr' | 'en' = 'fr') {
  return applyTemplate(sampleDocument(lang), template)
}
