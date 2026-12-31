// Comparação "arraste e veja" na página do imóvel: foto real x simulação.
// Para tirar de um imóvel, basta apagar a entrada dele aqui.
type Lang = 'pt' | 'en' | 'es';

export type AntesDepois = {
  antes: string;
  depois: string;
  titulo: Record<Lang, string>;
  texto: Record<Lang, string>;
};

export const antesDepois: Record<string, AntesDepois> = {
  'terreno-frente-rio-tatajuba-1744m2': {
    antes: '/imoveis/terreno-frente-rio-tatajuba-1744m2-antes-terreno-hoje.webp',
    depois: '/imoveis/terreno-frente-rio-tatajuba-1744m2-depois-simulacao-3-bangalos.webp',
    titulo: {
      pt: 'Imagine seus 3 bangalôs aqui',
      en: 'Picture your 3 bungalows here',
      es: 'Imagina tus 3 bungalós aquí',
    },
    texto: {
      pt: 'Arraste para comparar o terreno hoje com uma ideia de ocupação. Simulação ilustrativa criada pela Terra Ventos: não é o projeto licenciado.',
      en: 'Drag to compare the land today with one idea for it. Illustrative simulation by Terra Ventos: it is not the licensed project.',
      es: 'Arrastra para comparar el terreno hoy con una idea de ocupación. Simulación ilustrativa de Terra Ventos: no es el proyecto licenciado.',
    },
  },
};
