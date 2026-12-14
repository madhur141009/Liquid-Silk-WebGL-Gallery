export interface Project {
  id: string;
  index: string;
  title: string;
  category: string;
  year: string;
  image: string;
  /** Tailwind grid span classes */
  span: string;
  /** Tailwind aspect classes for the WebGL plane */
  aspect: string;
  tagline: string;
  description: string;
  meta: { label: string; value: string }[];
  accent: string;
}

export const PROJECTS: Project[] = [
  {
    id: 'still-liquid',
    index: '01',
    title: 'Still / Liquid',
    category: 'Form Studies',
    year: '2025',
    image: '/images/silk-01.jpg',
    span: 'lg:col-span-7',
    aspect: 'aspect-[16/11]',
    tagline: 'A monument that refuses to hold its shape.',
    description:
      'A study in polished volume: one continuous surface, lit from a single direction, photographed until the highlight stopped behaving like metal and started behaving like water.',
    meta: [
      { label: 'Year', value: '2025' },
      { label: 'Discipline', value: 'Object study' },
      { label: 'Format', value: 'Series of 12' },
      { label: 'Material', value: 'Chromed resin' },
    ],
    accent: '#E9FF57',
  },
  {
    id: 'concrete-chorus',
    index: '02',
    title: 'Concrete Chorus',
    category: 'Spatial Explorations',
    year: '2024',
    image: '/images/silk-02.jpg',
    span: 'lg:col-span-5',
    aspect: 'aspect-[4/5]',
    tagline: 'Heavy material, weightless line.',
    description:
      'Curves cast in place, then followed for a single afternoon of moving light. The series treats a stairwell as a score: each frame a bar, each shadow a rest.',
    meta: [
      { label: 'Year', value: '2024' },
      { label: 'Discipline', value: 'Spatial study' },
      { label: 'Format', value: 'Series of 8' },
      { label: 'Site', value: 'Coastal pavilion' },
    ],
    accent: '#FFB88C',
  },
  {
    id: 'fold-theory',
    index: '03',
    title: 'Fold Theory',
    category: 'Material Stories',
    year: '2025',
    image: '/images/silk-03.jpg',
    span: 'lg:col-span-4',
    aspect: 'aspect-[4/5]',
    tagline: 'How softly a surface can disagree.',
    description:
      'A textile interrogation: the same length of silk, folded sixteen ways, lit as though it were architecture. Intimacy at macro scale.',
    meta: [
      { label: 'Year', value: '2025' },
      { label: 'Discipline', value: 'Material story' },
      { label: 'Format', value: 'Series of 16' },
      { label: 'Material', value: 'Mulberry silk' },
    ],
    accent: '#FF8FBE',
  },
  {
    id: 'light-held',
    index: '04',
    title: 'Light, Held',
    category: 'Visual Experiments',
    year: '2024',
    image: '/images/silk-04.jpg',
    span: 'lg:col-span-4',
    aspect: 'aspect-square',
    tagline: 'Optics as a still-life subject.',
    description:
      'Prisms arranged until the caustics drew a better composition than we did. An argument for letting the material take the last decision.',
    meta: [
      { label: 'Year', value: '2024' },
      { label: 'Discipline', value: 'Optical study' },
      { label: 'Format', value: 'Single edition' },
      { label: 'Light', value: 'Tungsten, 3200K' },
    ],
    accent: '#FFD166',
  },
  {
    id: 'quiet-horizon',
    index: '05',
    title: 'Quiet Horizon',
    category: 'Beyond Dimensions',
    year: '2023',
    image: '/images/silk-05.jpg',
    span: 'lg:col-span-4',
    aspect: 'aspect-[4/5]',
    tagline: 'A landscape reduced to a single breath.',
    description:
      'Dunes read as drapery at dusk. Photographed from a low ridge with almost nothing in frame — an exercise in removing until only atmosphere remained.',
    meta: [
      { label: 'Year', value: '2023' },
      { label: 'Discipline', value: 'Landscape' },
      { label: 'Format', value: 'Series of 6' },
      { label: 'Light', value: 'Last hour' },
    ],
    accent: '#C9B8FF',
  },
  {
    id: 'surface-tension',
    index: '06',
    title: 'Surface Tension',
    category: 'Digital Keepsakes',
    year: '2025',
    image: '/images/silk-06.jpg',
    span: 'lg:col-span-12',
    aspect: 'aspect-[21/9]',
    tagline: 'Colour behaving like a liquid.',
    description:
      'A thin film of oil on water, captured as it reorganised itself. The closing study in the series, and the one that gave the collection its name.',
    meta: [
      { label: 'Year', value: '2025' },
      { label: 'Discipline', value: 'Abstract study' },
      { label: 'Format', value: 'Series of 24' },
      { label: 'Material', value: 'Oil on water' },
    ],
    accent: '#7BF1C8',
  },
];

export const APPROACH = [
  {
    code: '01 / Surface',
    title: 'Six planes, one canvas',
    body: 'Every thumbnail is a texture on a WebGL plane inside a single fixed canvas. No per-tile canvases, no DOM masking.',
  },
  {
    code: '02 / Velocity',
    title: 'Scroll is the wind',
    body: 'Scroll delta feeds a silk warp, a specular sheen and a subtle RGB split. At rest the surface is barely breathing.',
  },
  {
    code: '03 / FLIP',
    title: 'The thumbnail is the hero',
    body: 'Clicking animates the same plane from its grid rect to the viewport, with a radial ripple. No reload, no cloned image.',
  },
];
