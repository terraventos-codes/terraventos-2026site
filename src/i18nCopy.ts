/**
 * Textos de marca do site (chamadas, títulos e CTAs) — revisão criativa de dez/2026.
 *
 * Estes textos se sobrepõem aos de src/i18n.ts (deep merge): para mudar uma chamada,
 * altere aqui. Regras da casa: a Terra Ventos é uma IMOBILIÁRIA (nunca "curadoria");
 * nada de promessas que o site não prove (valorização garantida, "recorde", etc.).
 */
type Copy = Record<string, unknown>;

const pt: Copy = {
  fundador: {
    badge: 'Fundador',
    cargo: 'Fundador e CEO da Terra Ventos',
    alt: 'Retrato ilustrado de Bernardo Carvalho Wertheim',
    bio1: 'Criado no Rio de Janeiro, Bernardo passou uma década em Londres, entre a Bloomberg Television e agências como Digitas e DDB. Depois fundou a The Bridge, rede global de profissionais digitais adquirida pelo Gi Group Holding em 2023.',
    bio2: 'Hoje mora no Preá, de onde comanda a Terra Ventos. Também é Investor & Partner para a América Latina na Gestio Capital, conselheiro da ONG Generation e apoiador de projetos de proteção animal na região.',
    cta: 'Conheça a história',
  },
  hero: {
    card: { experience: '10+ anos lendo o vento\ne o mercado do Ceará' },
    verImovel: 'Conhecer este imóvel',
  },
  buscaHome: {
    oQue: 'Onde você quer acordar?',
    placeholder: 'Casa pé na areia, terreno, Preá…',
    buscar: 'Encontrar meu lugar',
  },
  menuImoveis: {
    subtitulo: 'Casas, terrenos e frente mar onde o vento sopra a favor — de Icaraizinho a Bitupitá.',
  },
  oportunidades: {
    badge: 'À venda agora',
    title1: 'ALGUNS ENDEREÇOS',
    title2: 'NÃO VOLTAM AO MERCADO.',
  },
  projetos: {
    badge: 'Lançamentos',
    title: 'CHEGUE ANTES<br />DO RESTO DO MUNDO.',
  },
  cidades: {
    badge: 'Rota do Vento',
    title: 'O VENTO<br />TEM ENDEREÇO.',
    cards: {
      '2': { title: 'Tatajuba, Ceará', desc: 'Dunas que andam, lagoas que aparecem e somem, uma vila que o tempo esqueceu de apressar. Para quem quer o mar sem plateia.' },
      '3': { title: 'Ilha do Guajiru, Ceará', desc: 'Água lisa de um lado, vento firme do outro. O lugar onde o kite aprende a ser preciso — e a vida, a ser simples.' },
      '4': { title: 'Icaraizinho de Amontada, Ceará', desc: 'Vila de pescadores, baía protegida e uma mesa que não deve nada às capitais. Charme sem esforço.' },
      '5': { title: 'Preá, Ceará', desc: 'Vizinha de Jericoacoara e capital do kitesurf no Ceará. Onde o vento é rotina e a vista nunca é.' },
      '7': { title: 'Bitupitá, Ceará', desc: 'O extremo oeste do Ceará, na divisa com o Piauí. Praias quase sem pegadas, para quem gosta de chegar primeiro.' },
    },
  },
  mapa: { title: 'A ROTA DO VENTO, PRAIA POR PRAIA' },
  assessoria: {
    badge: 'Como trabalhamos',
    title: 'DA PRIMEIRA VISITA<br/>À CHAVE NA MÃO.',
    items: {
      '1': { title: 'Antes do mercado', text: 'Boa parte dos melhores imóveis da costa nunca chega aos portais. Nós chegamos neles primeiro.' },
      '2': { title: 'Rede de quem vive aqui', text: 'Corretores, arquitetos, advogados e kitesurfistas que conhecem cada praia pelo nome do vento.' },
      '3': { title: 'Atendimento sob medida', text: 'Como um bom instrutor ao seu lado na água: uma pessoa acompanha você do primeiro áudio no WhatsApp até a escritura. Sem central, sem fila.' },
      '4': { title: 'Preço com argumento', text: 'Comparamos cada imóvel com o que realmente foi vendido na região, para você negociar com dados, não com palpite.' },
      '5': { title: 'Papel em ordem', text: 'Todo kitesurfista faz o check antes de decolar. Nós fazemos due diligence e análise fundiária antes de qualquer sinal — no litoral, o documento vale tanto quanto a vista.' },
      '6': { title: 'Fala a sua língua', text: 'Atendimento em português, inglês e espanhol — para quem compra daqui ou de qualquer lugar do mundo.' },
    },
  },
  depoimentos: {
    badge: 'Quem já chegou',
    title: 'HISTÓRIAS QUE<br />O VENTO TROUXE',
    subtitle: 'Compradores, atletas e famílias que trocaram o endereço de sempre por um lugar onde o vento manda na agenda.',
  },
  form: {
    badge: 'Lista prioritária',
    title: 'O VENTO SOPRA PRIMEIRO<br />PARA QUEM ESTÁ PERTO.',
    subtitle: 'Receba casas e terrenos antes de irem para o site e as redes. Poucos e-mails, só quando valer a pena.',
    message: 'Conte o que você procura: praia, orçamento, prazo…',
    submit: 'Quero receber primeiro',
  },
  institucional: {
    quemSomos: {
      p2: 'Nascemos no Preá, entre o vento e a areia. Conhecemos o litoral oeste do Ceará praia por praia, dono por dono, documento por documento — e é esse conhecimento que colocamos a serviço de quem quer comprar bem.',
      p4: 'Para morar, passar temporadas ou investir: a Terra Ventos é a imobiliária de quem quer viver com o vento a favor.',
    },
  },
  blog: {
    badge: 'Diário de bordo',
    title: 'NOTÍCIAS<br />DO LITORAL',
  },
  pagina: {
    contact: 'Gostou? Vamos conversar sobre ele.',
    cta: 'Falar com um corretor',
  },
  regiao: {
    ctaBandSubtitle: 'Conte o que você procura e mostramos as melhores opções da região — inclusive as que ainda não estão no site.',
  },
};

const en: Copy = {
  fundador: {
    badge: 'Founder',
    cargo: 'Founder and CEO of Terra Ventos',
    alt: 'Illustrated portrait of Bernardo Carvalho Wertheim',
    bio1: 'Raised in Rio de Janeiro, Bernardo spent a decade in London, between Bloomberg Television and agencies such as Digitas and DDB. He then founded The Bridge, a global network of digital professionals acquired by Gi Group Holding in 2023.',
    bio2: 'Today he lives in Preá, where he runs Terra Ventos. He is also Investor & Partner for Latin America at Gestio Capital, a Board Advisor to the NGO Generation and a supporter of local animal-welfare projects.',
    cta: 'Read his story',
  },
  hero: {
    card: { experience: '10+ years reading the wind\nand the Ceará market' },
    verImovel: 'Discover this property',
  },
  buscaHome: {
    oQue: 'Where do you want to wake up?',
    placeholder: 'Beachfront house, land, Preá…',
    buscar: 'Find my place',
  },
  menuImoveis: {
    subtitulo: 'Houses, land and beachfront where the wind blows your way — from Icaraizinho to Bitupitá.',
  },
  oportunidades: {
    badge: 'For sale now',
    title1: 'SOME ADDRESSES',
    title2: 'NEVER COME BACK ON THE MARKET.',
  },
  projetos: {
    badge: 'New developments',
    title: 'GET THERE BEFORE<br />THE REST OF THE WORLD.',
  },
  cidades: {
    badge: 'The Wind Route',
    title: 'THE WIND<br />HAS AN ADDRESS.',
    cards: {
      '2': { title: 'Tatajuba, Ceará', desc: 'Wandering dunes, lagoons that come and go, a village time forgot to rush. For those who want the sea without an audience.' },
      '3': { title: 'Guajiru Island, Ceará', desc: 'Flat water on one side, steady wind on the other. Where kiting learns precision — and life learns simplicity.' },
      '4': { title: 'Icaraizinho de Amontada, Ceará', desc: 'A fishing village, a sheltered bay and a dining scene that rivals any capital. Effortless charm.' },
      '5': { title: 'Preá, Ceará', desc: 'Next door to Jericoacoara and Ceará\'s kitesurf capital. Where the wind is routine and the view never is.' },
      '7': { title: 'Bitupitá, Ceará', desc: 'The far west of Ceará, on the border with Piauí. Beaches with barely a footprint, for those who like to arrive first.' },
    },
  },
  mapa: { title: 'THE WIND ROUTE, BEACH BY BEACH' },
  assessoria: {
    badge: 'How we work',
    title: 'FROM FIRST VISIT<br/>TO KEYS IN HAND.',
    items: {
      '1': { title: 'Before the market', text: 'Many of the coast\'s best properties never reach the portals. We get to them first.' },
      '2': { title: 'A local network', text: 'Brokers, architects, lawyers and kiters who know every beach by the name of its wind.' },
      '3': { title: 'Tailored service', text: 'Like a good instructor beside you on the water: one person guides you from the first WhatsApp message to the deed. No call center, no queue.' },
      '4': { title: 'Prices with a reason', text: 'We compare each property with what actually sold nearby, so you negotiate with data, not guesswork.' },
      '5': { title: 'Paperwork in order', text: 'Every kiter runs a pre-flight check. We run due diligence and title review before any deposit — on this coast, the deed matters as much as the view.' },
      '6': { title: 'We speak your language', text: 'Service in Portuguese, English and Spanish — whether you buy from here or anywhere in the world.' },
    },
  },
  depoimentos: {
    badge: 'Those who arrived',
    title: 'STORIES THE<br />WIND BROUGHT',
    subtitle: 'Buyers, athletes and families who traded their usual address for a place where the wind sets the schedule.',
  },
  form: {
    badge: 'Priority list',
    title: 'THE WIND REACHES<br />THOSE CLOSE BY FIRST.',
    subtitle: 'Get houses and land before they hit the website and social media. Few emails, only when it\'s worth it.',
    message: 'Tell us what you\'re looking for: beach, budget, timing…',
    submit: 'I want first access',
  },
  institucional: {
    quemSomos: {
      p2: 'We were born in Preá, between the wind and the sand. We know Ceará\'s west coast beach by beach, owner by owner, document by document — and we put that knowledge to work for people who want to buy well.',
      p4: 'To live, to spend the season or to invest: Terra Ventos is the real estate agency for those who want to live with the wind at their back.',
    },
  },
  blog: {
    badge: 'Logbook',
    title: 'NEWS FROM<br />THE COAST',
  },
  pagina: {
    contact: 'Like it? Let\'s talk about it.',
    cta: 'Talk to a broker',
  },
  regiao: {
    ctaBandSubtitle: 'Tell us what you\'re looking for and we\'ll show you the best options in the area — including some that aren\'t on the website yet.',
  },
};

const es: Copy = {
  fundador: {
    badge: 'Fundador',
    cargo: 'Fundador y CEO de Terra Ventos',
    alt: 'Retrato ilustrado de Bernardo Carvalho Wertheim',
    bio1: 'Criado en Río de Janeiro, Bernardo pasó una década en Londres, entre Bloomberg Television y agencias como Digitas y DDB. Después fundó The Bridge, una red global de profesionales digitales adquirida por Gi Group Holding en 2023.',
    bio2: 'Hoy vive en Preá, desde donde dirige Terra Ventos. También es Investor & Partner para América Latina en Gestio Capital, consejero de la ONG Generation y apoya proyectos de protección animal en la región.',
    cta: 'Conoce su historia',
  },
  hero: {
    card: { experience: '10+ años leyendo el viento\ny el mercado de Ceará' },
    verImovel: 'Conocer este inmueble',
  },
  buscaHome: {
    oQue: '¿Dónde quieres despertar?',
    placeholder: 'Casa frente al mar, terreno, Preá…',
    buscar: 'Encontrar mi lugar',
  },
  menuImoveis: {
    subtitulo: 'Casas, terrenos y frente al mar donde el viento sopla a favor — de Icaraizinho a Bitupitá.',
  },
  oportunidades: {
    badge: 'En venta ahora',
    title1: 'ALGUNAS DIRECCIONES',
    title2: 'NO VUELVEN AL MERCADO.',
  },
  projetos: {
    badge: 'Lanzamientos',
    title: 'LLEGA ANTES<br />QUE EL RESTO DEL MUNDO.',
  },
  cidades: {
    badge: 'Ruta del Viento',
    title: 'EL VIENTO<br />TIENE DIRECCIÓN.',
    cards: {
      '2': { title: 'Tatajuba, Ceará', desc: 'Dunas que caminan, lagunas que aparecen y desaparecen, un pueblo al que el tiempo olvidó apurar. Para quien quiere el mar sin público.' },
      '3': { title: 'Isla de Guajiru, Ceará', desc: 'Agua lisa de un lado, viento firme del otro. Donde el kite aprende a ser preciso — y la vida, a ser simple.' },
      '4': { title: 'Icaraizinho de Amontada, Ceará', desc: 'Pueblo de pescadores, bahía protegida y una gastronomía a la altura de cualquier capital. Encanto sin esfuerzo.' },
      '5': { title: 'Preá, Ceará', desc: 'Vecina de Jericoacoara y capital del kitesurf en Ceará. Donde el viento es rutina y la vista nunca lo es.' },
      '7': { title: 'Bitupitá, Ceará', desc: 'El extremo oeste de Ceará, en la frontera con Piauí. Playas casi sin huellas, para quien prefiere llegar primero.' },
    },
  },
  mapa: { title: 'LA RUTA DEL VIENTO, PLAYA POR PLAYA' },
  assessoria: {
    badge: 'Cómo trabajamos',
    title: 'DE LA PRIMERA VISITA<br/>A LAS LLAVES EN LA MANO.',
    items: {
      '1': { title: 'Antes del mercado', text: 'Muchos de los mejores inmuebles de la costa nunca llegan a los portales. Nosotros llegamos primero.' },
      '2': { title: 'Red local', text: 'Corredores, arquitectos, abogados y kitesurfistas que conocen cada playa por el nombre de su viento.' },
      '3': { title: 'Atención a medida', text: 'Como un buen instructor a tu lado en el agua: una persona te acompaña desde el primer mensaje de WhatsApp hasta la escritura. Sin centrales, sin filas.' },
      '4': { title: 'Precio con argumento', text: 'Comparamos cada inmueble con lo que realmente se vendió en la zona, para negociar con datos, no con intuición.' },
      '5': { title: 'Papeles en orden', text: 'Todo kitesurfista hace el chequeo antes de despegar. Nosotros hacemos due diligence y análisis de títulos antes de cualquier seña — en esta costa, el documento vale tanto como la vista.' },
      '6': { title: 'Hablamos tu idioma', text: 'Atención en portugués, inglés y español — compres desde aquí o desde cualquier lugar del mundo.' },
    },
  },
  depoimentos: {
    badge: 'Quienes ya llegaron',
    title: 'HISTORIAS QUE<br />TRAJO EL VIENTO',
    subtitle: 'Compradores, atletas y familias que cambiaron su dirección de siempre por un lugar donde el viento marca la agenda.',
  },
  form: {
    badge: 'Lista prioritaria',
    title: 'EL VIENTO LLEGA PRIMERO<br />A QUIEN ESTÁ CERCA.',
    subtitle: 'Recibe casas y terrenos antes de que lleguen al sitio y a las redes. Pocos correos, solo cuando valga la pena.',
    message: 'Cuéntanos qué buscas: playa, presupuesto, plazo…',
    submit: 'Quiero recibir primero',
  },
  institucional: {
    quemSomos: {
      p2: 'Nacimos en Preá, entre el viento y la arena. Conocemos la costa oeste de Ceará playa por playa, propietario por propietario, documento por documento — y ponemos ese conocimiento al servicio de quien quiere comprar bien.',
      p4: 'Para vivir, pasar temporadas o invertir: Terra Ventos es la inmobiliaria de quien quiere vivir con el viento a favor.',
    },
  },
  blog: {
    badge: 'Bitácora',
    title: 'NOTICIAS<br />DE LA COSTA',
  },
  pagina: {
    contact: '¿Te gustó? Hablemos de él.',
    cta: 'Hablar con un corredor',
  },
  regiao: {
    ctaBandSubtitle: 'Cuéntanos qué buscas y te mostramos las mejores opciones de la zona — incluso las que aún no están en el sitio.',
  },
};

export const COPY_OVERRIDES: Record<'pt' | 'en' | 'es', Copy> = { pt, en, es };
