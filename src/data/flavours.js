// Can and gradient colours are sampled from retail pack photos and campabeverages.com.
// deep/mid/glow light the backdrop; ink is the text colour that passes AA on all three.
// water: five tones for the strands round the can. cover: how far they hide what is behind them.
export const flavours = [
  {
    id: 'cola', name: 'Cola', line: 'The purple one. Dark, bold and served ice cold.', sizes: '185 ml can and 2 litre bottle',
    deep: '#240a45', mid: '#4b2286', glow: '#7a2a9c', ink: '#ffffff', word: '#ed1c24',
    can: '#5b2a86', metal: 0.45, sweep: ['#f04a2a', '#ed1c24', '#e0263a', '#a8297f', '#8f2a91'],
    liquid: '#3d1206', water: ['#8a330a', '#c4611c', '#5c1d08', '#f0a050', '#34110a'], cover: 0.8, fruit: null,
  },
  {
    id: 'orange', name: 'Orange', line: 'A bright, playful burst of orange.', sizes: '185 ml can and 2 litre bottle',
    deep: '#ee7411', mid: '#f7942d', glow: '#ffc766', ink: '#3d0a14', word: '#b32433',
    can: '#f7942d', metal: 0.35, sweep: ['#f15d22', '#e65026', '#d23f29', '#b32c33', '#a51c30'],
    liquid: '#f59a1c', water: ['#f26a00', '#ffb02a', '#d94a00', '#ffe9a8', '#c23c00'], cover: 0.9, fruit: { rind: '#f57c00', pith: '#fff0d2', flesh: '#ff9a1f', core: '#ffc863' },
  },
  {
    id: 'lemon', name: 'Lemon', line: 'Crisp, zingy and made for hot days.', sizes: '185 ml can and 2 litre bottle',
    deep: '#043a1d', mid: '#0a6032', glow: '#12803f', ink: '#ffffff', word: '#f4cf3a',
    can: '#d3a530', metal: 0.72, sweep: ['#23a85d', '#0ca650', '#0a9147', '#0a6e38', '#04502a'],
    liquid: '#1f7a33', water: ['#b5b52a', '#e6dc6a', '#8a9c22', '#fbf7cf', '#6f8a1e'], cover: 0.92, fruit: { rind: '#f2d21b', pith: '#fffbe0', flesh: '#f6e65a', core: '#fdf7b8' },
  },
  {
    id: 'powerup', name: 'Power Up', line: 'A stronger cola with extra kick.', sizes: '185 ml can and 500 ml bottle',
    deep: '#0b1550', mid: '#1c4a9e', glow: '#2a6cc4', ink: '#ffffff', word: '#e01f3d',
    can: '#2f5cb2', metal: 0.5, liquid: '#32100a', water: ['#8a330a', '#c4611c', '#5c1d08', '#f0a050', '#34110a'], cover: 0.8, fruit: null,
  },
  {
    id: 'zero', name: 'Zero Sugar', line: 'Campa cola without the sugar.', sizes: '185 ml can',
    deep: '#17121f', mid: '#3a3247', glow: '#6b6079', ink: '#ffffff', word: '#ed1c24',
    can: '#cdced1', metal: 0.7, sweep: ['#f04a2a', '#ed1c24', '#e5262f', '#b02878', '#7d3aa0'],
    liquid: '#2a0e06', water: ['#8a330a', '#c4611c', '#5c1d08', '#f0a050', '#34110a'], cover: 0.8, fruit: null,
  },
];
