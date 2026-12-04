const DIRECTIONS = {
  '300219': { title: 'Le confort en mouvement', motif: 'stripes', accent: '#7653A6', surface: '#F3EAFB', tint: '#DCC8F0', ink: '#302340' },
  '342976': { title: 'La route devient terrain de jeu', motif: 'terrain', accent: '#55715F', accent2: '#A9B99A', surface: '#EFE8D8', tint: '#D3DCC9', ink: '#293B31', heroGradient: 'linear-gradient(120deg, #EFE8D8 0%, #DCE5D5 55%, #F2EFE3 100%)' },
  '900101': { title: 'Le plaisir des premières vagues', motif: 'wave', accent: '#087F9A', surface: '#E1F6F4', tint: '#A9E8E0', ink: '#103B49' },
  '900102': { title: 'La vitesse prend sa ligne', motif: 'slash', accent: '#BE4D67', surface: '#F9E8EC', tint: '#EBA7B7', ink: '#421D29' },
  '900201': { title: 'La chaleur des sessions fraîches', motif: 'ripple', accent: '#23455F', accent2: '#76B9BB', surface: '#E7F0F4', tint: '#B7D0DC', ink: '#172C3A', heroInk: '#FFFFFF', heroGradient: 'linear-gradient(125deg, #092B40 0%, #153C54 58%, #347D87 100%)' },
  '900202': { title: 'La liberté dans le mouvement', motif: 'curve', accent: '#B64E6F', surface: '#F8E8ED', tint: '#E8B1C1', ink: '#401D29' },
  '900203': { title: 'Les premières aventures en mer', motif: 'bubbles', accent: '#2581A6', surface: '#E2F5FB', tint: '#A9DDEA', ink: '#163B4C' },
  '900301': { title: 'Garder le lien avec sa planche', motif: 'loop', accent: '#D66541', surface: '#FFF0E6', tint: '#F6C6A9', ink: '#49291F' },
  '900302': { title: 'Trouver le bon angle', motif: 'orbit', accent: '#6557B5', surface: '#EEEAFE', tint: '#C9C1F0', ink: '#282341' },
  '900303': { title: 'Une accroche à chaque appui', motif: 'grain', accent: '#A97932', surface: '#F7F0E1', tint: '#E8D19E', ink: '#3F311B' },
  '900304': { title: 'Le rituel après la session', motif: 'layers', accent: '#5B826C', surface: '#EAF2EB', tint: '#C4D9C7', ink: '#24392B' },
  '900305': { title: 'Prêt pour le prochain spot', motif: 'diagonal', accent: '#79604F', surface: '#F2EAE3', tint: '#D9C3B0', ink: '#34251C' },
  '900401': { title: 'Chaque effort compte', motif: 'grid', accent: '#536D51', surface: '#E8EFE5', tint: '#BDD0B5', ink: '#202E20' },
  '900402': { title: 'Voir le sport autrement', motif: 'prism', accent: '#A75B37', surface: '#F8ECE1', tint: '#EAC4A7', ink: '#41271D' },
  '900403': { title: 'Sous le soleil, en confiance', motif: 'sun', accent: '#A66B00', accent2: '#E5B93C', surface: '#FFF5D8', tint: '#F4DE94', ink: '#453411', heroGradient: 'linear-gradient(120deg, #FFF2B5 0%, #F7D870 55%, #FFF7DC 100%)' },
  '900404': { title: 'Garder le cap en sécurité', motif: 'shield', accent: '#367F78', surface: '#E5F3F0', tint: '#B6DDD5', ink: '#1C3834' },
  '900501': { title: 'La foulée du quotidien', motif: 'motion', accent: '#D76A43', surface: '#FBECE5', tint: '#F2C0A9', ink: '#48271D' },
  '900502': { title: 'Rouler léger, rouler serein', motif: 'aero', accent: '#477451', accent2: '#9BC38C', surface: '#EDF2E2', tint: '#C5D8B7', ink: '#263B2B', heroGradient: 'linear-gradient(120deg, #EDF2E2 0%, #CBDCB8 55%, #F1F4E9 100%)' },
  '900503': { title: 'Une prise sûre, sortie après sortie', motif: 'mesh', accent: '#4C7955', surface: '#EAF2E8', tint: '#C4D8BE', ink: '#243729' },
  '900504': { title: 'Nager sans compromis', motif: 'ribbon', accent: '#B8527D', surface: '#F8EAF0', tint: '#E9BBD0', ink: '#402331' },
  '900505': { title: 'Le monde sous la surface', motif: 'lens', accent: '#348DA0', surface: '#E5F5F7', tint: '#B1E0E5', ink: '#193B42' }
};

const FALLBACKS = {
  surfing_equipment: { title: 'Pensé pour votre prochaine session', motif: 'wave', accent: '#087F9A', surface: '#E1F6F4', tint: '#A9E8E0', ink: '#103B49' },
  wearable: { title: 'Vos données, toujours en mouvement', motif: 'grid', accent: '#536D51', surface: '#E8EFE5', tint: '#BDD0B5', ink: '#202E20' },
  protection: { title: 'Bouger avec confiance', motif: 'shield', accent: '#367F78', surface: '#E5F3F0', tint: '#B6DDD5', ink: '#1C3834' },
  technical: { title: 'La précision au service du mouvement', motif: 'motion', accent: '#D76A43', surface: '#FBECE5', tint: '#F2C0A9', ink: '#48271D' },
  simple: { title: 'Le détail qui change la session', motif: 'curve', accent: '#526B91', surface: '#E9EEF6', tint: '#C0CFE3', ink: '#202D40' }
};

export function getProductArtDirection(product) {
  const fallback = FALLBACKS[product?.productType] || FALLBACKS.simple;
  const direction = {
    ...fallback,
    ...(DIRECTIONS[String(product?.id)] || {}),
    edition: String(product?.id || '000').slice(-3)
  };
  const accent2 = direction.accent2 || direction.tint;
  return {
    ...direction,
    accent2,
    heroGradient: direction.heroGradient
      || `linear-gradient(125deg, ${direction.surface} 0%, ${direction.tint} 58%, ${direction.surface} 100%)`,
    heroInk: direction.heroInk || direction.ink
  };
}
