import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { COPY_OVERRIDES } from './i18nCopy';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      pt: {
        translation: {
          common: {
            share: "Compartilhar",
            linkCopied: "Link copiado!",
            shareText: "Confira esta propriedade na Terra Ventos: ",
            shareSearch: "Compartilhar busca",
            shareSearchText: "Confira os imóveis que encontrei na Terra Ventos: "
          },
          seo: {
            intro: "A Terra Ventos é uma imobiliária especializada no litoral oeste do Ceará, de Icaraizinho a Bitupitá. Vendemos casas de praia, terrenos e áreas frente mar em Icaraizinho, Ilha do Guajiru, Barrinha, Preá, Tatajuba, Guriú, Curimãs e Bitupitá, com assessoria completa da busca à escritura: análise de documentação, due diligence e negociação. Vento constante, praias preservadas e infraestrutura em crescimento fazem da região uma das mais procuradas por compradores do Brasil e do exterior."
          },
          nav: {
            inicio: "Início",
            propriedades: "Propriedades",
            oportunidades: "Oportunidades",
            projetos: "Projetos",
            estudo: "Pesquisa de Mercado",
            regioes: "Regiões",
            contato: "Entrar em contato",
            whatsappCta: "Falar no WhatsApp",
            whatsappMensagem: "Olá! Vim pelo site da Terra Ventos e gostaria de saber mais sobre os imóveis.",
            quemSomos: "Quem Somos",
            termos: "Termos e Condições",
            privacidade: "Política de Privacidade",
            contato_dedicado: "Contato",
            comunidade: "Comunidade"
          },
          hero: {
            cta: "Conhecer Projetos",
            tags: [
              "Lançamento Terra Ventos",
              "Oportunidade Pé na Areia",
              "Lugar de Evento",
              "Investimentos no litoral do Ceará"
            ],
            titles: [
              "ESTUDO<br />DOS VENTOS",
              "INVISTA EM<br />BITUPITÁ, CEARÁ",
              "DESCUBRA<br />A CASA TERRA<br />VENTOS NO PREÁ",
              "INVISTA COM O<br />VENTO A FAVOR."
            ],
            subtitles: [
              "Turismo Esportivo & Investimento<br />Imobiliário no litoral oeste do Ceará",
              "Projetos terreno exclusivos <b>beira-mar</b><br />com valorização estimada em 20% ao ano.",
              "Viva momentos exclusivos à beira-mar no maior spot<br />de kitesurf e wingfoil do Ceará.",
              "Terrenos, casas e projetos exclusivos com segurança<br />jurídica, valorização real e assessoria completa."
            ],
            card: {
              experience: "10+ anos de experiência\nimobiliária no Ceará"
            },
            verImovel: "Ver imóvel",
            saberMais: "Quero saber mais"
          },
          oportunidades: {
            badge: "Oportunidades exclusivas",
            title1: "ENCONTRE SEU PRÓXIMO",
            title2: "IMÓVEL NO LITORAL DO CEARÁ",
            title: "VENDA, INVESTIMENTOS E LUGARES DE EVENTOS NO CEARA",
            viewAllPhotos: "Ver todas as fotos",
            viewAllVideos: "Ver todos os vídeos",
            videosCount_one: "{{count}} vídeo",
            videosCount_other: "{{count}} vídeos",
            noResults: "Nenhuma propriedade encontrada."
          },
          regiao: {
            subtitle: "Todos os imóveis disponíveis nesta região, atualizados automaticamente",
            tipoLabel: "Tipo de imóvel:",
            ordenarLabel: "Ordenar por preço:",
            ordenarAsc: "Menor preço primeiro",
            ordenarDesc: "Maior preço primeiro",
            shareText: "Confira os imóveis disponíveis em ",
            heroTag: "Imobiliária no litoral do Ceará",
            ctaVerImoveis: "Ver imóveis disponíveis",
            ctaWhatsapp: "Falar no WhatsApp",
            countLabel_one: "{{count}} imóvel disponível",
            countLabel_other: "{{count}} imóveis disponíveis",
            ctaBandQuestion: "Interessado em imóveis em",
            ctaBandSubtitle: "Nossa equipe apresenta as opções disponíveis e tira todas as suas dúvidas, sem compromisso."
          },
          buscaHome: { oQue: "O que você procura", placeholder: "Ex.: casa pé na areia, terreno, Preá…", buscar: "Buscar imóveis" },
          menuImoveis: {
            titulo: "Imóveis à venda",
            tituloCurto: "Imóveis",
            subtitulo: "Casas, terrenos e áreas frente mar no litoral oeste do Ceará",
            porRegiao: "Por região",
            porTipo: "Por tipo",
            verTodos: "Ver todos os imóveis",
            todasRegioes: "Todas as regiões",
            todosTipos: "Todos",
            regioes: { prea: "Preá", barrinha: "Barrinha", tatajuba: "Tatajuba", guriu: "Guriú", guajiru: "Ilha do Guajiru", icaraizinho: "Icaraizinho", curimas: "Curimãs" },
            tipos: { casas: "Casas", terrenos: "Terrenos", "frente-mar": "Frente mar", lancamentos: "Lançamentos", temporada: "Aluguel por temporada" }
          },
          categorias: {
            all: "Todas",
            venda: "Venda",
            lancamento: "Lançamento",
            temporada: "Temporada",
            investimento: "Investimento"
          },
          projetos: {
            badge: "Portfólio de Propriedades",
            title: "EXPLORE NOSSOS<br />PROJETOS EXCLUSIVOS"
          },
          condudu: {
            badge: "Exclusividade",
            title: "CASA ALTO PADRÃO 3 QUARTOS<br />A PASSOS DA PRAIA DO PREÁ",
            subtitle: "Vila Conduru III — 153 m² em condomínio de alto padrão no coração do Preá, em frente ao KiteLodge e ao GKC. Suíte master com varanda, área gourmet com churrasqueira e piscina.",
            tags: ["Piscina", "3 quartos", "Até 6 hóspedes", "A passos do mar", "Projeto Patricia Mureta"],
            priceNote: "consultar disponibilidade",
            cta: "RESERVAR"
          },
          cidades: {
            badge: "Litoral Cearense",
            title: "CIDADES ONDE<br />ESTAMOS PRESENTES",
            cards: {
              "1": { title: "Cumbuco, Ceará", desc: "Infraestrutura completa e proximidade estratégica com Fortaleza. Um mercado maduro, com liquidez imediata e fluxo constante de turistas internacionais o ano todo." },
              "2": { title: "Tatajuba, Ceará", desc: "Conexão profunda com a natureza e ventos lendários. Um destino exclusivo que atrai o público high-end em busca de privacidade e experiências autênticas à beira-mar." },
              "3": { title: "Ilha do Guajirú, Ceará", desc: "O paraíso das águas paradas e o destino técnico por excelência. Combinação única de ventos constantes com uma lagoa extensa, ideal for performance e hospitalidade." },
              "4": { title: "Icaraizinho de Amontada, Ceará", desc: "Um dos metros quadrados mais desejados do Ceará. Vila charmosa com gastronomia de alto padrão e uma baía segura, perfeita para o turismo de charme e esportes de vento." },
              "5": { title: "Preá, Ceará", desc: "Epicentro do kitesurf global com infraestrutura consolidada e demanda internacional constante." },
              "6": { title: "Flecheiras, Ceará", desc: "Infraestrutura de luxo consolidada e demanda internacional recorde. Onde o estilo de vida cosmopolita encontra a melhor janela de vento do planeta." },
              "7": { title: "Bitupitá, Ceará", desc: "Pé na areia intocado e o segredo mais bem guardado da Rota das Emoções. Oportunidade early stage com alto potencial de valorização e águas perfeitas para o kite e wingfoil." }
            }
          },
          estudo: {
            badge: "Pesquisa de Mercado",
            title: "PESQUISA<br />DE MERCADO",
            desc: "Lotes na Rota do Vento: quanto custa o m², quem está comprando e o que checar antes de investir. <strong>11 empreendimentos comparados entre o Ceará e o Piauí, dezembro de 2026.</strong>",
            stats: {
              "1": "empreendimentos comparados", "2": "m² mais comum na rota", "3": "lote vs. terra bruta no Preá", "4": "ocupação média de temporada em Cruz"
            },
            cta: "Baixar a pesquisa (PDF)",
            videoInfo: ["Fundador e CEO Terra Ventos", "Clique para assistir", "Reproduzir vídeo"],
            watchFull: "Assista o vídeo completo"
          },
          mapa: {
            title: "A ROTA DO VENTO PELO LITORAL DO CEARÁ",
            activateInstructions: "Clique para interagir com o mapa",
            deactivate: "Travar mapa para scroll"
          },
          assessoria: {
            badge: "Diferenciais da Terra Ventos",
            title: "ASSESSORIA COMPLETA<br/>DO INICIO AO FIM",
            items: {
              "1": { title: "Seleção Early Stage", text: "Identificação de ativos com alto potencial de valorização antes da exposição ao mercado aberto." },
              "2": { title: "Networking", text: "Acesso a uma rede seleta de investidores e atletas dos esportes de vento." },
              "3": { title: "Atendimento Concierge", text: "Assessoria personalizada em todas as etapas, garantindo uma jornada de investimento fluida e sofisticada." },
              "4": { title: "Valorização Real", text: "Histórico comprovado de rentabilidade nas regiões com maior crescimento do litoral cearense." },
              "5": { title: "Segurança Jurídica", text: "Due diligence rigoroso e auditoria fundiária para garantir a proteção integral do patrimônio." },
              "6": { title: "Suporte Global Multilíngue", text: "Atendimento especializado em Português, Inglês e Espanhol." }
            }
          },
          depoimentos: {
            badge: "Depoimentos",
            title: "VOZES DA<br />COMUNIDADE",
            subtitle: "Mais do que investidores, somos um ecossistema de visionários, atletas e entusiastas do litoral que escolheram o Ceará como o seu próximo marco de vida e patrimônio.",
            roles: ["Investidor Internacional", "Empresario e Kitesurfista", "Proprietaria de Casa de Veraneio", "Advogada e Investidora", "Designer e Kitesurfista", "CTO de Tech e Kitesurfista"],
            quotes: [
              "\"O que me atraiu na Terra Ventos foi a capacidade de antecipação. Eles não me ofereceram apenas um terreno, mas um posicionamento estratégico em Bitupitá antes da valorização explodir. A segurança jurídica e o suporte bilíngue foram fundamentais para eu investir com tranquilidade, mesmo morando fora.\"",
              "\"Como praticante de wingfoil, eu buscava um lugar onde o vento fosse constante e a comunidade vibrante. Na Terra Ventos, encontrei uma curadoria que entendeu o que um velejador precisa. O Estudo dos Ventos aplicado ao meu lote garantiu que minha casa fosse integrada à natureza e perfeita para o esporte.\"",
              "\"A assessoria concierge da Terra Ventos é o que realmente diferencia a marca. Eles cuidaram de tudo, do due diligence jurídico à conexão com os melhores arquitetos locais. Sentir que você faz parte de uma comunidade que preserva a essência rústica do Ceará, mas com um padrão internacional, é impagável.\"",
              "\"Como advogada, a minha prioridade sempre foi a segurança documental. No litoral, a informalidade assusta, mas a Terra Ventos entregou um due diligence impecável. Investi em uma propriedade na Praia dos Monteiros com a certeza de que estava a construir um patrimônio sólido e regularizado para a minha família. É uma tranquilidade que não tem preço.\"",
              "\"O que me conquistou foi o Estudo dos Ventos. Como designer, valorizo projetos que respeitam o meio ambiente. Ver como a Terra Ventos utiliza a ciência do clima para orientar a implantação das casas, garantindo frescor natural e luz perfeita, é fascinante. Não é apenas um terreno, é a base para uma arquitetura de alto padrão que conversa com a natureza.\"",
              "\"Sou movido por dados, e a Terra Ventos fala minha língua. O Estudo dos Ventos não é marketing — é ciência aplicada ao investimento imobiliário, com análise de vetores climáticos, escassez locacional e potencial de valorização. Como CTO, reconheço quando um tim domina o que faz. Investi no Ceará porque os números eram irrefutáveis.\""
            ]
          },
          form: {
            badge: "Receba as novidades",
            title: "VENTO SOPRA PRIMEIRO PARA<br />QUEM ESTA CONECTADO.",
            subtitle: "Junte-se à nossa lista prioritária e receba em primeira mão terrenos e casas antes de chegarem ao mercado aberto, além de dados de valorização do litoral cearense.",
            fields: { first: "Nome", last: "Sobrenome", email: "E-mail", phone: "Telefone" },
            message: "Como podemos ajudar?",
            submit: "Enviar Mensagem",
            success: "Mensagem recebida com sucesso! Em breve, um de nossos especialistas entrará em contato.",
            errors: {
              first: "Por favor, informe seu nome.",
              last: "Por favor, informe seu sobrenome.",
              email: "Por favor, informe um e-mail válido.",
              phone: "Por favor, informe seu telefone.",
              message: "Por favor, escreva sua mensagem."
            }
          },
          footer: { rights: "© Copyright 2026. Todos os direitos reservados." },
          institucional: {
            quemSomos: {
              title: "QUEM SOMOS",
              subtitle: "Imobiliária de casas de praia, terrenos e áreas frente mar no litoral oeste do Ceará.",
              p1: "A Terra Ventos é uma imobiliária especializada em imóveis de alto padrão e oportunidades de investimento no litoral oeste do Ceará: Icaraizinho, Ilha do Guajiru, Barrinha, Preá, Tatajuba, Guriú, Curimãs e Bitupitá.",
              p2: "Nossa missão é conectar pessoas apaixonadas pelo estilo de vida à beira-mar e investidores com visão de futuro a ativos imobiliários altamente valorizados. Combinamos a essência rústica local com os mais altos padrões de design internacional.",
              p3: "Com mais de 10 anos de experiência imobiliária no Ceará, oferecemos assessoria completa em todas as etapas: da seleção do imóvel e due diligence jurídico rigoroso até a auditoria fundiária e a escritura, com segurança patrimonial e transparência.",
              p4: "Seja para moradia, temporada no maior spot de kitesurf do mundo ou rentabilidade sustentável, a Terra Ventos é o seu porto seguro no litoral oeste cearense."
            },
            termos: {
              title: "TERMOS E CONDIÇÕES DE USO",
              subtitle: "Regras e diretrizes para navegação e serviços da Terra Ventos.",
              p1: "Estes termos regulam o uso do site e dos serviços fornecidos pela TERRAVENTOS EMPREENDIMENTOS E PARTICIPACOES LTDA, sob o CNPJ 60.726.249/0001-00. Ao navegar por este site, você declara estar ciente e concordar com os termos aqui dispostos.",
              p2: "A Terra Ventos atua na intermediação imobiliária (compra e venda), na divulgação de oportunidades de investimento e em hospedagens de temporada. As informações sobre valores, áreas e disponibilidade dos imóveis podem ser modificadas sem aviso prévio e devem ser confirmadas formalmente com nossos consultores.",
              p3: "O conteúdo deste site, incluindo fotos, vídeos, textos e marcas, é de propriedade exclusiva ou licenciado pela Terra Ventos. Qualquer reprodução não autorizada sem citação prévia da fonte é estritamente proibida.",
              p4: "A empresa não garante que as informações contidas no site estejam livres de imprecisões técnicas e não se responsabiliza por perdas e danos decorrentes de decisões tomadas com base exclusiva em materiais publicitários genéricos."
            },
            privacidade: {
              title: "POLÍTICA DE PRIVACIDADE",
              subtitle: "Como protegemos e respeitamos os seus dados pessoais.",
              p1: "A TERRAVENTOS EMPREENDIMENTOS E PARTICIPACOES LTDA (CNPJ 60.726.249/0001-00) assume o compromisso de proteger a privacidade de seus usuários, em total conformidade com a Lei Geral de Proteção de Dados (LGPD).",
              p2: "Os dados informados em nossos formulários de contato ou via WhatsApp (como nome, e-mail e telefone) são armazenados em ambiente seguro e utilizados unicamente para prestar os atendimentos solicitados, enviar portfólios de imóveis ou novidades selecionadas do litoral cearense.",
              p3: "A Terra Ventos assegura que não comercializa, aluga ou compartilha suas informações pessoais com terceiros para fins publicitários.",
              p4: "Você possui o direito de consultar, atualizar ou solicitar a exclusão total dos seus dados de nossa base a qualquer momento, bastando para isso enviar um e-mail para o endereço de contato informado no rodapé do site."
            },
            contato: {
              title: "FALE CONOSCO",
              subtitle: "Canais oficiais de atendimento da Terra Ventos.",
              cnpj: "CNPJ",
              razaoSocial: "Razão Social",
              telefone: "Telefone",
              email: "E-mail",
              endereco: "Endereço Oficial"
            }
          },
          blog: {
            badge: "Insights & Mercado",
            title: "ACOMPANHE<br />NOSSO BLOG",
            readMore: "Leia mais",
            viewAll: "Ver todos os artigos",
            pageTitle: "Blog",
            pageDescription: "Artigos sobre investimento imobiliário e o litoral do Ceará.",
            empty: "Ainda não há posts publicados.",
            loading: "Carregando…",
            publishedOn: "Publicado em",
            backToBlog: "Voltar para o blog",
            previousPage: "Anterior",
            nextPage: "Próxima",
            pageIndicator: "Página {{current}} de {{total}}"
          },
          pagina: {
            back: "Voltar",
            about: "Sobre a propriedade",
            infra: "Infra-estrutura",
            facilities: "Facilidades",
            contact: "Fale com um de nossos consultores",
            cta: "Entrar em contato",
            location: "Localização",
            videoGallery: "Galeria de Vídeos",
            downloadTitle: "Baixar Material",
            downloadDesc: "Acesse os arquivos oficiais do empreendimento.",
            viewPdf: "Visualizar PDF",
            downloadFile: "Baixar arquivo",
            openLink: "Abrir link",
            reservationNotice: "Faça a cotação direto na plataforma de reserva",
            bookAirbnb: "Link para o Airbnb",
            whatsapp: "Fale conosco",
            keyFacts: {
              deal: { venda: "À venda", temporada: "Aluguel de temporada", lancamento: "Lançamento", investimento: "Investimento" },
              bedrooms: "quartos",
              suites: "suítes",
              bathrooms: "banheiros",
              landArea: "terreno",
              builtArea: "construídos",
              openMap: "Abrir no Google Maps"
            }
          }
        }
      },
      en: {
        translation: {
          common: {
            share: "Share",
            linkCopied: "Link copied!",
            shareText: "Check out this property on Terra Ventos: ",
            shareSearch: "Share search",
            shareSearchText: "Check out the properties I found on Terra Ventos: "
          },
          seo: {
            intro: "Terra Ventos is a real estate agency specialized in the west coast of Ceará, Brazil, from Icaraizinho to Bitupitá. We sell beach houses, land and beachfront plots in Icaraizinho, Guajiru Island, Barrinha, Preá, Tatajuba, Guriú, Curimãs and Bitupitá, with full support from search to deed: title review, due diligence and negotiation. Constant wind, unspoiled beaches and growing infrastructure make the region one of the most sought-after by buyers from Brazil and abroad."
          },
          nav: { inicio: "Home", propriedades: "Properties", oportunidades: "Opportunities", projetos: "Projects", estudo: "Market Research", regioes: "Regions", contato: "Contact Us", whatsappCta: "Chat on WhatsApp", whatsappMensagem: "Hi! I found Terra Ventos on your website and would like to know more about your properties.", quemSomos: "About Us", termos: "Terms & Conditions", privacidade: "Privacy Policy", contato_dedicado: "Contact", comunidade: "Community" },
          hero: {
            cta: "View Projects",
            tags: ["Terra Ventos Launch", "Beachfront Opportunity", "Event Venue", "Investments on the coast of Ceará"],
            titles: ["WIND<br />STUDY", "INVEST IN<br />BITUPITÁ, CEARÁ", "DISCOVER<br />CASA TERRA<br />VENTOS IN PREÁ", "INVEST WITH THE<br />WIND IN YOUR FAVOR."],
            subtitles: ["Sports Tourism & Real Estate<br />Investment on Ceará's west coast", "Exclusive <b>beachfront</b> land projects<br />with estimated 20% per year appreciation.", "Experience beachfront excellence at the biggest<br />kitesurf & wingfoil spot in Ceará.", "Land, houses, and exclusive projects with legal<br />security, real appreciation, and full advisory."],
            card: { experience: "10+ years of real estate\nexperience in Ceará" },
            verImovel: "View property",
            saberMais: "Learn more"
          },
          oportunidades: {
            badge: "Exclusive Opportunities",
            title1: "FIND YOUR NEXT",
            title2: "PROPERTY ON CEARÁ'S COAST",
            title: "FOR SALE, INVESTMENTS AND EVENT VENUES IN CEARÁ",
            viewAllPhotos: "View all photos",
            viewAllVideos: "View all videos",
            videosCount_one: "{{count}} video",
            videosCount_other: "{{count}} videos",
            noResults: "No properties found."
          },
          regiao: {
            subtitle: "All available properties in this region, updated automatically",
            tipoLabel: "Property type:",
            ordenarLabel: "Sort by price:",
            ordenarAsc: "Lowest price first",
            ordenarDesc: "Highest price first",
            shareText: "Check out the available properties in ",
            heroTag: "Real estate on the Ceará coast",
            ctaVerImoveis: "View available properties",
            ctaWhatsapp: "Chat on WhatsApp",
            countLabel_one: "{{count}} property available",
            countLabel_other: "{{count}} properties available",
            ctaBandQuestion: "Interested in properties in",
            ctaBandSubtitle: "Our team walks you through the available options and answers every question, with no commitment."
          },
          buscaHome: { oQue: "What are you looking for", placeholder: "E.g. beachfront house, land, Preá…", buscar: "Search properties" },
          menuImoveis: {
            titulo: "Properties for sale",
            tituloCurto: "Properties",
            subtitulo: "Houses, land and beachfront plots on Ceará's west coast",
            porRegiao: "By region",
            porTipo: "By type",
            verTodos: "See all properties",
            todasRegioes: "All regions",
            todosTipos: "All",
            regioes: { prea: "Preá", barrinha: "Barrinha", tatajuba: "Tatajuba", guriu: "Guriú", guajiru: "Guajiru Island", icaraizinho: "Icaraizinho", curimas: "Curimãs" },
            tipos: { casas: "Houses", terrenos: "Land", "frente-mar": "Beachfront", lancamentos: "New developments", temporada: "Holiday rentals" }
          },
          categorias: {
            all: "All",
            venda: "For Sale",
            lancamento: "Launch",
            temporada: "Stay",
            investimento: "Investment"
          },
          projetos: {
            badge: "Property Portfolio",
            title: "EXPLORE OUR<br />EXCLUSIVE PROJECTS"
          },
          condudu: {
            badge: "Exclusive",
            title: "HIGH-END HOUSE 3 BEDROOMS<br />STEPS FROM PREÁ BEACH",
            subtitle: "Vila Conduru III — 153 m² in a high-end gated community in the heart of Preá, across from KiteLodge and GKC. Master suite with balcony, gourmet area with barbecue and pool.",
            tags: ["Pool", "3 Bedrooms", "Sleeps 6", "Steps from the sea", "Patricia Mureta Project"],
            priceNote: "consult availability",
            cta: "BOOK NOW"
          },
          cidades: {
            badge: "Ceará Coast",
            title: "CITIES WHERE<br />WE ARE PRESENT",
            cards: {
              "1": { title: "Cumbuco, Ceará", desc: "Complete infrastructure and strategic proximity to Fortaleza. A mature market, with immediate liquidity and a constant flow of international tourists all year round." },
              "2": { title: "Tatajuba, Ceará", desc: "Deep connection with nature and legendary winds. An exclusive destination that attracts a high-end public looking for privacy and authentic beachfront experiences." },
              "3": { title: "Ilha do Guajirú, Ceará", desc: "The paradise of flat waters and the technical destination par excellence. A unique combination of constant winds with an extensive lagoon, ideal for performance and hospitality." },
              "4": { title: "Icaraizinho de Amontada, Ceará", desc: "One of the most desired square meters in Ceará. Charming village with high-end gastronomy and a safe bay, perfect for charm tourism and wind sports." },
              "5": { title: "Preá, Ceará", desc: "Epicenter of global kitesurfing with consolidated infrastructure and constant international demand." },
              "6": { title: "Flecheiras, Ceará", desc: "Consolidated luxury infrastructure and record international demand. Where the cosmopolitan lifestyle meets the best wind window on the planet." },
              "7": { title: "Bitupitá, Ceará", desc: "Untouched beachfront and the best-kept secret of the Route of Emotions. Early stage opportunity with high appreciation potential and perfect waters for kite and wingfoil." }
            }
          },
          estudo: {
            badge: "Market Research",
            title: "MARKET<br />RESEARCH",
            desc: "Lots on the Wind Route: what a square metre costs, who is buying and what to check before investing. <strong>11 developments compared across Ceará and Piauí, December 2026.</strong>",
            stats: { "1": "developments compared", "2": "most common price per m²", "3": "lot vs. raw land in Preá", "4": "average short-term rental occupancy in Cruz" },
            cta: "Download the research (PDF, in Portuguese)",
            videoInfo: ["Founder and CEO Terra Ventos", "Click to watch", "Play video"],
            watchFull: "Watch full video"
          },
          mapa: {
            title: "THE WIND ROUTE ALONG THE CEARÁ COAST",
            activateInstructions: "Click to interact with the map",
            deactivate: "Lock map for scroll"
          },
          assessoria: {
            badge: "Terra Ventos Differentials",
            title: "COMPLETE ADVISORY<br/>FROM START TO FINISH",
            items: {
              "1": { title: "Early Stage Sourcing", text: "Identification of assets with high appreciation potential before exposure to the open market." },
              "2": { title: "Networking", text: "Access to a select network of investors and wind sports athletes." },
              "3": { title: "Concierge Service", text: "Personalized advice at all stages, ensuring a smooth and sophisticated investment journey." },
              "4": { title: "Real Appreciation", text: "Proven track record of profitability in the regions with the highest growth on the Ceará coast." },
              "5": { title: "Legal Security", text: "Rigorous due diligence and land auditing to ensure full protection of assets." },
              "6": { title: "Global Multilingual Support", text: "Specialized service in Portuguese, English, and Spanish." }
            }
          },
          depoimentos: {
            badge: "Testimonials",
            title: "VOICES OF THE<br />COMMUNITY",
            subtitle: "More than investors, we are an ecosystem of visionaries, athletes, and coastal enthusiasts who have chosen Ceará as their next life and wealth milestone.",
            roles: ["International Investor", "Businessman and Kitesurfer", "Vacation Home Owner", "Lawyer and Investor", "Designer and Kitesurfer", "Tech CTO and Kitesurfer"],
            quotes: [
              "\"What attracted me to Terra Ventos was the anticipation capability. They didn't just offer me land, but a strategic positioning in Bitupitá before the appreciation exploded. Legal security and bilingual support were fundamental for me to invest with peace of mind, even living abroad.\"",
              "\"As a wingfoil practitioner, I was looking for a place where the wind was constant and the community vibrant. At Terra Ventos, I found a curation that understood what a sailor needs. The Wind Study applied to my lot ensured my house was integrated with nature and perfect for the sport.\"",
              "\" Terra Ventos' concierge advisory is what really sets the brand apart. They took care of everything, from legal due diligence to connecting with the best local architects. Feeling part of a community that preserves the rustic essence of Ceará, but with an international standard, is priceless.\"",
              "\"As a lawyer, my priority has always been document security. On the coast, informality is frightening, but Terra Ventos delivered an impeccable due diligence. I invested in a property in Praia dos Monteiros with the certainty that I was building a solid and regularized patrimony for my family. It's an invaluable peace of mind.\"",
              "\"What conquered me was the Wind Study. As a designer, I value projects that respect the environment. Seeing how Terra Ventos uses climate science to guide the implementation of houses, ensuring natural freshness and perfect light, is fascinating. It's not just a plot, it's the basis for a high-end architecture that converses with nature.\"",
              "\"I'm driven by data, and Terra Ventos speaks my language. The Wind Study isn't marketing — it's applied science for real estate investment, with analysis of climate vectors, locational scarcity, and appreciation potential. As a CTO, I know when a team truly masters what they do. I invested in Ceará because the numbers were undeniable.\""
            ]
          },
          form: {
            badge: "Receive News",
            title: "THE WIND BLOWS FIRST FOR<br />THOSE WHO ARE CONNECTED.",
            subtitle: "Join our priority list and be the first to hear about land and houses before they reach the open market, plus appreciation data from the Ceará coast.",
            fields: { first: "First Name", last: "Last Name", email: "Email", phone: "Phone" },
            message: "How can we help you?",
            submit: "Send Message",
            success: "Message received successfully! One of our experts will contact you shortly.",
            errors: {
              first: "Please enter your first name.",
              last: "Please enter your last name.",
              email: "Please enter a valid email address.",
              phone: "Please enter your phone number.",
              message: "Please write your message."
            }
          },
          footer: { rights: "© Copyright 2026. All Rights Reserved." },
          institucional: {
            quemSomos: {
              title: "ABOUT US",
              subtitle: "Real estate agency for beach houses, land and beachfront plots on the west coast of Ceará.",
              p1: "Terra Ventos is a real estate agency specialized in high-end properties and investment opportunities on the west coast of Ceará: Icaraizinho, Guajiru Island, Barrinha, Preá, Tatajuba, Guriú, Curimãs and Bitupitá.",
              p2: "Our mission is to connect beachfront lifestyle enthusiasts and forward-thinking investors with high-appreciating real estate assets, merging local rustic charm with international design standards.",
              p3: "With over 10 years of real estate experience in Ceará, we provide full support at every stage: from property selection and rigorous legal due diligence to land title review and the deed, with asset security and transparency.",
              p4: "Whether you are looking for a beach home, a seasonal stay in the world's best kitesurfing spot, or sustainable appreciation, Terra Ventos is your trusted partner on Ceará's west coast."
            },
            termos: {
              title: "TERMS AND CONDITIONS",
              subtitle: "Rules and guidelines for browsing and using Terra Ventos services.",
              p1: "These terms regulate the use of this website and services provided by TERRAVENTOS EMPREENDIMENTOS E PARTICIPACOES LTDA, registered under CNPJ 60.726.249/0001-00. By browsing this site, you agree to comply with these terms.",
              p2: "Terra Ventos operates in real estate brokerage (sales and purchases), investment opportunities and seasonal vacation rentals. Price, area, and availability information are subject to change and must be verified with our consultants.",
              p3: "The contents of this website, including photographs, videos, copy, and logos, are the sole property of or licensed by Terra Ventos. Any unauthorized copy or usage is strictly prohibited.",
              p4: "We do not warrant that all site content is free of errors, and we accept no liability for losses or damages arising from decisions based solely on general promotional materials."
            },
            privacidade: {
              title: "PRIVACY POLICY",
              subtitle: "How we protect and respect your personal data.",
              p1: "TERRAVENTOS EMPREENDIMENTOS E PARTICIPACOES LTDA (CNPJ 60.726.249/0001-00) is committed to protecting user privacy, fully complying with General Data Protection Regulations.",
              p2: "Personal data entered into our contact forms or submitted via WhatsApp (such as name, email, and phone) are stored in secure environments and used solely to process your requests, share real estate portfolios, and send curated market updates.",
              p3: "Terra Ventos guarantees that we do not sell, rent, or share your personal data with third parties for marketing purposes.",
              p4: "You hold the right to access, update, or request the deletion of your personal data at any time by emailing us at the contact address shown in the website footer."
            },
            contato: {
              title: "CONTACT US",
              subtitle: "Official service channels for Terra Ventos.",
              cnpj: "Corporate Tax ID (CNPJ)",
              razaoSocial: "Company Name",
              telefone: "Phone",
              email: "Email",
              endereco: "Official Address"
            }
          },
          blog: {
            badge: "Insights & Market",
            title: "FOLLOW<br />OUR BLOG",
            readMore: "Read more",
            viewAll: "View all articles",
            pageTitle: "Blog",
            pageDescription: "Articles on real estate investment and the Ceará coast.",
            empty: "No posts published yet.",
            loading: "Loading…",
            publishedOn: "Published on",
            backToBlog: "Back to blog",
            previousPage: "Previous",
            nextPage: "Next",
            pageIndicator: "Page {{current}} of {{total}}"
          },
          pagina: {
            back: "Back",
            about: "About the property",
            infra: "Infrastructure",
            facilities: "Facilities",
            contact: "Talk to one of our consultants",
            cta: "Contact Us",
            location: "Location",
            videoGallery: "Video Gallery",
            downloadTitle: "Download Material",
            downloadDesc: "Access the official project files.",
            viewPdf: "View PDF",
            downloadFile: "Download file",
            openLink: "Open link",
            reservationNotice: "Make the quote directly on the booking platform",
            bookAirbnb: "Link to Airbnb",
            whatsapp: "Chat with us",
            keyFacts: {
              deal: { venda: "For sale", temporada: "Vacation rental", lancamento: "New development", investimento: "Investment" },
              bedrooms: "bedrooms",
              suites: "en-suites",
              bathrooms: "bathrooms",
              landArea: "lot",
              builtArea: "built",
              openMap: "Open in Google Maps"
            }
          }
        }
      },
      es: {
        translation: {
          common: {
            share: "Compartir",
            linkCopied: "¡Enlace copiado!",
            shareText: "Mira esta propiedad en Terra Ventos: ",
            shareSearch: "Compartir búsqueda",
            shareSearchText: "Mira los inmuebles que encontré en Terra Ventos: "
          },
          seo: {
            intro: "Terra Ventos es una inmobiliaria especializada en la costa oeste de Ceará, Brasil, de Icaraizinho a Bitupitá. Vendemos casas de playa, terrenos y áreas frente al mar en Icaraizinho, Isla de Guajiru, Barrinha, Preá, Tatajuba, Guriú, Curimãs y Bitupitá, con asesoría completa desde la búsqueda hasta la escritura: revisión de documentos, due diligence y negociación. Viento constante, playas preservadas e infraestructura en crecimiento hacen de la región una de las más buscadas por compradores de Brasil y del exterior."
          },
          nav: { inicio: "Inicio", propriedades: "Propiedades", oportunidades: "Oportunidades", projetos: "Proyectos", estudo: "Estudio de Mercado", regioes: "Regiones", contato: "Contáctenos", whatsappCta: "Hablar por WhatsApp", whatsappMensagem: "¡Hola! Vi el sitio de Terra Ventos y me gustaría saber más sobre los inmuebles.", quemSomos: "Quiénes Somos", termos: "Términos y Condiciones", privacidade: "Política de Privacidad", contato_dedicado: "Contacto", comunidade: "Comunidad" },
          hero: {
            cta: "Ver Proyectos",
            tags: ["Lanzamiento Terra Ventos", "Oportunidad Frente al Mar", "Lugar de Eventos", "Inversiones en la costa de Ceará"],
            titles: [
              "ESTUDIO DE<br />LOS VIENTOS",
              "INVIERTA EN<br />BITUPITÁ, CEARÁ",
              "DESCUBRA<br />LA CASA TERRA<br />VENTOS EN PREÁ",
              "INVIERTA CON EL<br />VIENTO A FAVOR."
            ],
            subtitles: [
              "Turismo Deportivo e Inversión<br />Inmobiliaria en la costa oeste de Ceará",
              "Proyectos exclusivos de terrenos <b>frente al mar</b><br />con apreciación estimada al 20% anual.",
              "Viva momentos exclusivos en el mayor punto de<br />kitesurf y wingfoil de Ceará.",
              "Terrenos, casas y proyectos exclusivos con seguridad<br />jurídica, apreciación real y asesoría completa."
            ],
            card: { experience: "10+ años de experiencia\nen Ceará" },
            verImovel: "Ver propiedad",
            saberMais: "Quiero saber más"
          },
          oportunidades: {
            badge: "Oportunidades exclusivas",
            title1: "ENCUENTRA TU PRÓXIMA",
            title2: "PROPIEDAD EN LA COSTA DE CEARÁ",
            title: "VENTA, INVERSIONES Y LUGARES DE EVENTOS IN EL LITORAL DE CEARA",
            viewAllPhotos: "Ver todas las fotos",
            viewAllVideos: "Ver todos los vídeos",
            videosCount_one: "{{count}} vídeo",
            videosCount_other: "{{count}} vídeos",
            noResults: "No se encontraron propiedades."
          },
          regiao: {
            subtitle: "Todos los inmuebles disponibles en esta región, actualizados automáticamente",
            tipoLabel: "Tipo de inmueble:",
            ordenarLabel: "Ordenar por precio:",
            ordenarAsc: "Menor precio primero",
            ordenarDesc: "Mayor precio primero",
            shareText: "Mira los inmuebles disponibles en ",
            heroTag: "Inmobiliaria en la costa de Ceará",
            ctaVerImoveis: "Ver inmuebles disponibles",
            ctaWhatsapp: "Hablar por WhatsApp",
            countLabel_one: "{{count}} inmueble disponible",
            countLabel_other: "{{count}} inmuebles disponibles",
            ctaBandQuestion: "¿Interesado en inmuebles en",
            ctaBandSubtitle: "Nuestro equipo presenta las opciones disponibles y responde todas tus preguntas, sin compromiso."
          },
          buscaHome: { oQue: "¿Qué buscas?", placeholder: "Ej.: casa frente al mar, terreno, Preá…", buscar: "Buscar inmuebles" },
          menuImoveis: {
            titulo: "Inmuebles en venta",
            tituloCurto: "Inmuebles",
            subtitulo: "Casas, terrenos y áreas frente al mar en la costa oeste de Ceará",
            porRegiao: "Por región",
            porTipo: "Por tipo",
            verTodos: "Ver todos los inmuebles",
            todasRegioes: "Todas las regiones",
            todosTipos: "Todos",
            regioes: { prea: "Preá", barrinha: "Barrinha", tatajuba: "Tatajuba", guriu: "Guriú", guajiru: "Isla de Guajiru", icaraizinho: "Icaraizinho", curimas: "Curimãs" },
            tipos: { casas: "Casas", terrenos: "Terrenos", "frente-mar": "Frente al mar", lancamentos: "Lanzamientos", temporada: "Alquiler vacacional" }
          },
          categorias: {
            all: "Todas",
            venda: "Venta",
            lancamento: "Lanzamiento",
            temporada: "Estancia",
            investimento: "Inversión"
          },
          projetos: {
            badge: "Portafolio de Propiedades",
            title: "EXPLORA NUESTROS<br />PROYECTOS EXCLUSIVOS"
          },
          condudu: {
            badge: "Exclusivo",
            title: "CASA DE ALTO ESTÁNDAR 3 HABITACIONES<br />A PASOS DE LA PLAYA DE PREÁ",
            subtitle: "Vila Conduru III — 153 m² en un condominio de alto nivel en el corazón de Preá, frente al KiteLodge y al GKC. Suite principal con balcón, área gourmet con parrilla y piscina.",
            tags: ["Piscina", "3 Habitaciones", "Hasta 6 huéspedes", "A pasos del mar", "Proyecto Patricia Mureta"],
            priceNote: "consultar disponibilidade",
            cta: "RESERVAR"
          },
          cidades: {
            badge: "Costa Cearense",
            title: "CIUDADES DONDE<br />ESTAMOS PRESENTES",
            cards: {
              "1": { title: "Cumbuco, Ceará", desc: "Infraestructura completa e proximidad estratégica con Fortaleza. Un mercado maduro, con liquidez inmediata y un flujo constante de turistas internacionales durante todo el año." },
              "2": { title: "Tatajuba, Ceará", desc: "Profunda conexión con la naturaleza y vientos legendarios. Un destino exclusivo que atrae a un público de alto nivel que busca privacidad y experiencias auténticas junto al mar." },
              "3": { title: "Ilha do Guajirú, Ceará", desc: "El paraíso de las aguas planas y el destino técnico por excelencia. Una combinación única de vientos constantes con una extensa laguna, ideal para el rendimiento y la hospitalidad." },
              "4": { title: "Icaraizinho de Amontada, Ceará", desc: "Uno de los metros cuadrados mais deseados de Ceará. Encantador pueblo con gastronomía de alta gama y una bahía segura, perfecto para turismo con encanto y deportes de viento." },
              "5": { title: "Preá, Ceará", desc: "Epicentro del kitesurf global con infraestructura consolidada y demanda internacional constante." },
              "6": { title: "Flecheiras, Ceará", desc: "Infraestructura de lujo consolidada y demanda internacional récord. Donde el estilo de vida cosmopolita se encuentra con la mejor ventana de viento del planeta." },
              "7": { title: "Bitupitá, Ceará", desc: "Frente al mar virgen y el secreto mejor guardado de la Ruta de las Emociones. Oportunidad en etapa temprana con alto potencial de apreciación y aguas perfectas para el kite y wingfoil." }
            }
          },
          estudo: {
            badge: "Estudio de Mercado",
            title: "ESTUDIO<br />DE MERCADO",
            desc: "Lotes en la Ruta del Viento: cuánto cuesta el m², quién está comprando y qué revisar antes de invertir. <strong>11 emprendimientos comparados entre Ceará y Piauí, diciembre de 2026.</strong>",
            stats: { "1": "emprendimientos comparados", "2": "precio del m² más común", "3": "lote vs. tierra bruta en Preá", "4": "ocupación media de alquiler temporario en Cruz" },
            cta: "Descargar el estudio (PDF, en portugués)",
            videoInfo: ["Fundador e CEO Terra Ventos", "Clic para ver", "Reproducir vídeo"],
            watchFull: "Ver el vídeo completo"
          },
          mapa: {
            title: "LA RUTA DEL VIENTO POR EL LITORAL DE CEARÁ",
            activateInstructions: "Haz clic para interactuar com o mapa",
            deactivate: "Bloquear mapa para scroll"
          },
          assessoria: {
            badge: "Diferenciales de Terra Ventos",
            title: "ASESORÍA COMPLETA<br/>DE PRINCIPIO A FIN",
            items: {
              "1": { title: "Selección Temprana", text: "Identificación de activos con alto potencial de apreciación antes de la exposición al mercado abierto." },
              "2": { title: "Networking", text: "Acceso a una selecta red de inversores y atletas de deportes de viento." },
              "3": { title: "Atención Concierge", text: "Asesoramiento personalizado en todas las etapas, garantizando un viaje de inversión fluido y sofisticado." },
              "4": { title: "Apreciación Real", text: "Historial comprobado de rentabilidad en las regiones de mayor crecimiento en la costa de Ceará." },
              "5": { title: "Seguridad Legal", text: "Debida diligencia rigurosa y auditoría de tierras para garantizar la protección total de los activos." },
              "6": { title: "Soporte Global Multilingüe", text: "Servicio especializado en portugués, inglés y español." }
            }
          },
          depoimentos: {
            badge: "Testimonios",
            title: "VOCES DE LA<br />COMMUNIDAD",
            subtitle: "Más que inversores, somos un ecosistema de visionarios, atletas y entusiastas costeros que han elegido Ceará como su próximo hito de vida y riqueza.",
            roles: ["Inversor Internacional", "Propietario de Negocio y Kitesurfista", "Propietaria de Casa de Vacaciones", "Abogada e Inversora", "Diseñadora y Kitesurfista", "CTO Técnico y Kitesurfista"],
            quotes: [
              "\"Lo que me atrajo de Terra Ventos fue su capacidad de anticipación. No solo me ofrecieron un terreno, sino un posicionamiento estratégico en Bitupitá antes de que explotara la apreciación. La seguridad legal y el soporte bilingüe fueron fundamentales para que pudiera invertir con tranquilidad, incluso viviendo en el extranjero.\"",
              "\"Como practicante de wingfoil, buscaba un lugar donde el viento fuera constante y la comunidad vibrante. En Terra Ventos, encontró una curaduría que entendió lo que necesita un navegante. El Estudio de Vientos aplicado a mi lote aseguró que mi casa estuviera integrada a la naturaleza y perfecta para el deporte.\"",
              "\"La asesoría concierge de Terra Ventos es lo que realmente diferencia a la marca. Se encargaron de todo, desde la debida diligencia legal hasta conectarme con los mejores arquitectos locales. Sentir que eres parte de una comunidad que conserva la esencia rústica de Ceará, mas con un estándar internacional, no tiene precio.\"",
              "\"Como abogada, mi prioridad siempre ha sido la seguridad de los documentos. En la costa, la informalidad asusta, mas Terra Ventos entregó un proceso impecable. Invertí en una propiedad en la Praia dos Monteiros con la certeza de que estaba construyendo un patrimonio sólido y regularizado para mi familia. Es una tranquilidad invaluable.\"",
              "\"Lo que me conquistó fue el Estudio de Vientos. Como diseñadora, valoro proyectos que respetan el medio ambiente. Ver cómo Terra Ventos utiliza la ciencia del clima para guiar la implementación de casas, garantizando frescura natural y luz perfecta, es fascinante. No es solo una parcela, es la base para una arquitectura de alta gama que dialoga con la naturaleza.\"",
              "\"Me mueven los datos, y Terra Ventos habla mi idioma. El Estudio de Vientos no es marketing — es ciencia aplicada a la inversión inmobiliaria, con análisis de vectores climáticos, escasez locacional y potencial de apreciación. Como CTO, reconheço quando um tim domina o que faz. Investi no Ceará porque los números eran irrefutáveis.\""
            ]
          },
          form: {
            badge: "Recibe Novedades",
            title: "EL VIENTO SOPLA PRIMERO PARA<br />LOS QUE ESTÁN CONECTADOS.",
            subtitle: "Únase a nuestra lista prioritaria y reciba en primera mano terrenos y casas antes de que lleguen al mercado abierto, además de datos de valorización de la costa de Ceará.",
            fields: { first: "Nombre", last: "Apellido", email: "Correo", phone: "Teléfono" },
            message: "¿En qué te podemos ayudar?",
            submit: "Enviar Mensaje",
            success: "¡Mensaje recibido con éxito! En breve uno de nuestros expertos se pondrá en contacto contigo.",
            errors: {
              first: "Por favor, ingrese su nombre.",
              last: "Por favor, ingrese su apellido.",
              email: "Por favor, ingrese un correo electrónico válido.",
              phone: "Por favor, ingrese su teléfono.",
              message: "Por favor, escriba su mensaje."
            }
          },
          footer: { rights: "© Copyright 2026. Todos os direitos reservados." },
          institucional: {
            quemSomos: {
              title: "QUIÉNES SOMOS",
              subtitle: "Inmobiliaria de casas de playa, terrenos y áreas frente al mar en la costa oeste de Ceará.",
              p1: "Terra Ventos es una inmobiliaria especializada en propiedades de alto nivel y oportunidades de inversión en la costa oeste de Ceará: Icaraizinho, Isla de Guajiru, Barrinha, Preá, Tatajuba, Guriú, Curimãs y Bitupitá.",
              p2: "Nuestra misión es conectar a los entusiastas del estilo de vida frente al mar y a los inversores visionarios con activos inmobiliarios de alta valorización, uniendo la esencia rústica local con estándares internacionales de diseño.",
              p3: "Con más de 10 años de experiencia inmobiliaria en Ceará, brindamos asesoría integral en todas las etapas: desde la selección del inmueble y una debida diligencia legal rigurosa hasta la auditoría de tierras y la escritura, con seguridad patrimonial y transparencia.",
              p4: "Ya sea para residencia, alquiler vacacional en la mejor zona de kitesurf del mundo o rentabilidad sostenible, Terra Ventos es su socio de confianza en la costa oeste de Ceará."
            },
            termos: {
              title: "TÉRMINOS Y CONDICIONES",
              subtitle: "Reglas y directrices para la navegación y servicios de Terra Ventos.",
              p1: "Estos términos regulan el uso del sitio web y los servicios de TERRAVENTOS EMPREENDIMENTOS E PARTICIPACOES LTDA (CNPJ 60.726.249/0001-00). Al navegar en este sitio, usted acepta cumplir con estos términos.",
              p2: "Terra Ventos actúa en la intermediación inmobiliaria (compra y venta), la promoción de inversiones y alquileres vacacionales. La información de precios, áreas y disponibilidad está sujeta a cambios y debe ser verificada con nuestros asesores.",
              p3: "El contenido de este sitio (fotos, videos, textos y marcas) es propiedad exclusiva o licenciado por Terra Ventos. Queda prohibida la reproducción no autorizada.",
              p4: "La empresa no garantiza la ausencia total de errores técnicos en el sitio y no se responsabiliza por decisiones de inversión basadas exclusivamente en contenidos de divulgación general."
            },
            privacidade: {
              title: "POLÍTICA DE PRIVACIDAD",
              subtitle: "Cómo protegemos y respetamos sus datos personales.",
              p1: "TERRAVENTOS EMPREENDIMENTOS E PARTICIPACOES LTDA (CNPJ 60.726.249/0001-00) tiene el compromiso de proteger la privacidad de sus usuarios, en conformidad con las regulaciones de protección de datos personales.",
              p2: "Los datos ingresados en nuestros formularios o compartidos vía WhatsApp (nombre, correo y teléfono) se guardan de forma segura y se usan únicamente para responder consultas y enviar portafolios de propiedades o novedades del mercado.",
              p3: "Terra Ventos garantiza que no vende, alquila ni comparte su información personal con terceros con fines publicitarios.",
              p4: "Usted tiene derecho a consultar, corregir o solicitar la eliminación completa de sus datos enviando un correo electrónico a la dirección de contacto que figura en el pie del sitio."
            },
            contato: {
              title: "CONTÁCTENOS",
              subtitle: "Canales oficiales de atención de Terra Ventos.",
              cnpj: "Identificación Fiscal (CNPJ)",
              razaoSocial: "Razón Social",
              telefone: "Teléfono",
              email: "Correo Electrónico",
              endereco: "Dirección Oficial"
            }
          },
          blog: {
            badge: "Insights y Mercado",
            title: "SIGA<br />NUESTRO BLOG",
            readMore: "Leer más",
            viewAll: "Ver todos los artículos",
            pageTitle: "Blog",
            pageDescription: "Artículos sobre inversión inmobiliaria y el litoral de Ceará.",
            empty: "Aún no hay posts publicados.",
            loading: "Cargando…",
            publishedOn: "Publicado el",
            backToBlog: "Volver al blog",
            previousPage: "Anterior",
            nextPage: "Siguiente",
            pageIndicator: "Página {{current}} de {{total}}"
          },
          pagina: {
            back: "Volver",
            about: "Sobre la propiedad",
            infra: "Infraestructura",
            facilities: "Instalaciones",
            contact: "Hable con uno de nuestros consultores",
            cta: "Contáctenos",
            location: "Ubicación",
            videoGallery: "Galería de Videos",
            downloadTitle: "Descargar Material",
            downloadDesc: "Acceda a los archivos oficiales del proyecto.",
            viewPdf: "Ver PDF",
            downloadFile: "Descargar archivo",
            openLink: "Abrir enlace",
            reservationNotice: "Realice la cotización directamente en la plataforma de reservas",
            bookAirbnb: "Link al Airbnb",
            whatsapp: "Hable con nosotros",
            keyFacts: {
              deal: { venda: "En venta", temporada: "Alquiler de temporada", lancamento: "Lanzamiento", investimento: "Inversión" },
              bedrooms: "habitaciones",
              suites: "suites",
              bathrooms: "baños",
              landArea: "terreno",
              builtArea: "construidos",
              openMap: "Abrir en Google Maps"
            }
          }
        }
      }
    },
    fallbackLng: "pt",
    interpolation: {
      escapeValue: false
    }
  });

// Textos de marca (chamadas/títulos/CTAs) por cima dos textos base.
for (const [lng, copy] of Object.entries(COPY_OVERRIDES)) {
  i18n.addResourceBundle(lng, 'translation', copy, true, true);
}

export default i18n;
