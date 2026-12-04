// The Portuguese dictionary defines the shape every locale must follow.
export const pt = {
  metadata: {
    title: "LockMX",
    // The short description of the client, without its emoji.
    description:
      "A tua loja online de motocross. Descobre os produtos exclusivos LockMX, pneus, peças, acessórios e tudo o que precisas para elevar a tua experiência dentro e fora da pista.",
  },
  comingSoon: {
    logoAlt: "LockMX Modular System",
    message: "Em breve",
  },
  languageSwitcher: {
    label: "Idioma",
  },
  navigation: {
    main: "Principal",
    footer: "Rodapé",
    home: "Início",
    modularSystem: "Sistema modular",
    merchandise: "Merchandise",
    contact: "Contactos",
    shop: "Loja",
    cart: "Carrinho",
  },
  header: {
    skipToContent: "Saltar para o conteúdo",
    logoAlt: "LockMX, página inicial",
    menu: "Menu",
  },
  footer: {
    logoAlt: "LockMX Modular System",
    tagline: "Lock it, send it!",
    navigationTitle: "Navegação",
    legalTitle: "Legal",
    complaintsBook: "Livro de Reclamações",
    cookieSettings: "Definições de cookies",
    // {year} is replaced by the current year.
    copyright: "LockMX © {year}. Todos os direitos reservados.",
    credits: {
      lead: "Desenvolvido por",
      name: "Ricardo Rato",
      newTab: "(abre num novo separador)",
    },
  },
  modularSystem: {
    eyebrow: "Sistema modular LockMX",
    title: "Um quartel-general sobre rodas",
    systemText: "Criado para aventureiros, riders e todos os que respiram desportos de ação, o sistema modular LockMX foi pensado para acompanhar o teu ritmo — sem compromissos. Transforma a tua campervan, motovan ou carrinha num verdadeiro quartel-general sobre rodas, totalmente funcional e pronto para qualquer missão.",
    partsText: "Com suportes dedicados para capacetes, botas, cabides e prateleiras modulares, cada peça encaixa num sistema inteligente que maximiza o espaço, mantém o equipamento no sítio certo e resiste ao uso duro da estrada, do pó e da lama. Tudo com um design clean, técnico e cheio de atitude.",
    helmets: {
      title: "Suportes para capacetes",
      text: "Suportes dedicados para os teus capacetes.",
    },
    boots: {
      title: "Suportes para botas",
      text: "Suportes dedicados para as tuas botas.",
    },
    hangers: {
      title: "Cabides",
      text: "Para pendurar o equipamento no sítio certo.",
    },
    shelves: {
      title: "Prateleiras modulares",
      text: "Prateleiras que encaixam no sistema.",
    },
    // The name of the page in the browser tab and in search results.
    pageTitle: "Sistema modular",
    description: "O sistema modular LockMX organiza o teu equipamento dentro da carrinha: suportes para capacetes e botas, cabides e prateleiras modulares.",
    why: {
      eyebrow: "Porquê LockMX",
      title: "Mais tempo a rodar",
      space: {
        title: "Maximiza o espaço",
        text: "Cada peça encaixa num sistema inteligente que maximiza o espaço.",
      },
      place: {
        title: "Equipamento no sítio certo",
        text: "O sistema mantém o teu equipamento no sítio certo.",
      },
      tough: {
        title: "Feito para o uso duro",
        text: "Resiste ao uso duro da estrada, do pó e da lama.",
      },
      time: {
        title: "Menos tempo a arrumar",
        text: "Menos tempo perdido a procurar e a arrumar. Mais tempo a rodar, a explorar e a enviar.",
      },
      action: "Fala connosco",
    },
  },
  // The contact page (spec 005, decision 14).
  contact: {
    eyebrow: "LockMX",
    title: "Contactos",
    text: "Tens uma pergunta? Escreve-nos ou segue-nos.",
    description: "Fala com a LockMX por email ou segue-nos no Instagram.",
    emailTitle: "E-mail",
    socialTitle: "Redes Sociais",
    // The names of the links, also for the icons of the footer.
    email: "E-mail",
    instagram: "Instagram",
    facebook: "Facebook",
  },
  home: {
    hero: {
      eyebrow: "Sistema modular LockMX",
      // The tagline of the brand, in English in both locales.
      titleLead: "Lock it,",
      titleAccent: "send it!",
      text: "Um sistema modular que organiza o teu equipamento dentro da carrinha.",
      primaryAction: "Ver a loja",
      secondaryAction: "Conhece o sistema",
      imageAlt: "Placa preta com o logótipo LockMX Modular System numa parede de pedra.",
    },
  },
  // The shop (spec 005).
  shop: {
    home: {
      eyebrow: "LockMX",
      title: "Loja",
      // Above the title of the large cards of the shop sections, on the home page.
      sectionsEyebrow: "Explora por secção",
    },
    cart: {
      title: "Carrinho",
      empty: "O teu carrinho está vazio.",
      action: "Ir para a loja",
      lines: "Artigos no carrinho",
      quantity: "Quantidade",
      decrease: "Diminuir a quantidade",
      increase: "Aumentar a quantidade",
      remove: "Remover",
      subtotal: "Subtotal",
      total: "Total estimado",
      settledAtCheckout: "Os impostos e o envio são calculados no checkout.",
      checkout: "Finalizar compra",
      warnings: {
        "not-enough-stock": "Um artigo não tem stock suficiente: a quantidade foi ajustada.",
        "out-of-stock": "Um artigo esgotou e foi retirado.",
        "unavailable-here": "Um artigo não está disponível para Portugal.",
        other: "A loja alterou o carrinho.",
      },
      failures: {
        "not-found": "O carrinho expirou.",
        "invalid-item": "Não foi possível alterar este artigo.",
        "too-many": "Podes ter no máximo 10 unidades de cada produto.",
        unavailable: "Não foi possível falar com a loja. Tenta outra vez.",
      },
      // Where "Finalizar compra" leads while the store is not connected.
      exampleCheckout: {
        title: "Compra de exemplo",
        text: "Este carrinho é de exemplo: a loja ainda não está ligada, por isso nenhuma encomenda é feita.",
        back: "Voltar ao carrinho",
      },
    },
    featured: {
      eyebrow: "Escolhidos para ti",
      title: "Destaques",
      carousel: "Produtos em destaque",
      empty: "Ainda não há produtos em destaque.",
      // On every card of an example product, until the catalogue exists.
      example: "Exemplo",
    },
    // The sections of the example shop (spec 005, decision 5).
    sections: {
      racks: "Suportes LockMX",
      tyres: "Pneus",
      merchandise: "Merchandise",
    },
    listing: {
      eyebrow: "Loja",
      // The link of the filters that shows every section.
      all: "Todos",
      filters: "Filtros",
      sections: "Secções",
      availability: "Disponibilidade",
      apply: "Aplicar",
      clear: "Limpar filtros",
      // The name of the grid, for assistive technology.
      products: "Produtos",
      empty: "Nenhum produto corresponde aos filtros.",
      // Shown when a search of the shop finds nothing.
      noMatch: "Nenhum produto corresponde à pesquisa.",
    },
    product: {
      inStock: "Em stock",
      outOfStock: "Esgotado",
      // Read before each amount of a reduced price.
      compareAt: "Antes",
      current: "Agora",
    },
    // The payment methods the shop takes, in this order (owner, 2026-11-30).
    paymentMethods: ["Shop Pay", "Visa", "Mastercard", "Apple Pay", "Google Pay", "Klarna", "MB WAY", "Multibanco", "Transferência bancária"],
    // The product opened in a panel over the page (spec 007).
    panel: {
      close: "Fechar",
    },
    // The product page and its panel (spec 007, T3).
    productPage: {
      // Before the price of a product whose variants do not all cost the same.
      from: "Desde",
      sku: "Ref. {sku}",
      stock: {
        "in-stock": { title: "Pronto a enviar", line: "Em stock" },
        "on-order": { title: "Sem stock de momento", line: "Disponível para envio brevemente" },
        unavailable: { title: "Sem stock previsto", line: "Sem stock" },
      },
      highlights: "Características principais",
      description: "Descrição",
      specifications: "Especificações",
      photos: "Fotografias",
      // A photo without its own description.
      photo: "{title}, fotografia {index} de {total}",
      // The photos opened large (T5). {photo} is the name of a photo.
      enlarge: "Ver em grande: {photo}",
      // The buying controls (T8).
      buy: {
        quantity: "Quantidade",
        decrease: "Diminuir a quantidade",
        increase: "Aumentar a quantidade",
        add: "Adicionar ao carrinho",
        added: "Adicionado ao carrinho",
        viewCart: "Ver carrinho",
        close: "Fechar",
        notifications: "Notificações",
        // {option} is the name of the choice, for example "Medida".
        choose: "Escolhe: {option}",
        noCombination: "Esta combinação não existe.",
        notForSale: "Esta opção não está à venda.",
        vehicle: "Qual a tua viatura?",
        otherVehicle: "Outra viatura",
        payment: "Pagamento",
        // Written by the team on 2026-11-30, for the client to change (open point 5).
        // DL 24/2014, art. 17.º: no withdrawal for goods made to the consumer's
        // specifications; art. 4.º, n.º 1: say so before the contract. The current
        // wording is checked in the Diário da República before launch (spec 007, T10).
        noWithdrawal:
          "Feito à medida: por ser fabricado segundo as especificações da viatura, este produto não tem direito de livre resolução (artigo 17.º do Decreto-Lei n.º 24/2014).",
        failures: {
          "not-found": "O carrinho expirou. Tenta outra vez.",
          "invalid-item": "Este produto não pode ser adicionado ao carrinho.",
          "too-many": "Podes ter no máximo 10 unidades de cada produto.",
          unavailable: "Não foi possível falar com a loja. Tenta outra vez.",
        },
      },
      // "Outra viatura" (T10): the quote is a prepared email.
      quote: {
        intro: "Ainda não fizemos este produto para a tua viatura. Diz-nos qual é e preparamos um orçamento.",
        make: "Marca",
        model: "Modelo",
        year: "Ano",
        notes: "Notas",
        required: "Obrigatório",
        // {fields} lists what is missing.
        missing: "Falta preencher: {fields}",
        prepare: "Preparar email",
        prepared: "O teu email está pronto. Se não abriu, copia o texto e envia-o para {to}:",
        copy: "Copiar texto",
        copied: "Copiado",
        email: {
          subject: "Pedido de orçamento: {product}",
          product: "Produto",
          sku: "Ref.",
          make: "Marca",
          model: "Modelo",
          year: "Ano",
          notes: "Notas",
        },
      },
      viewer: {
        name: "Fotografias de {title}",
        counter: "{index} de {total}",
        previous: "Fotografia anterior",
        next: "Fotografia seguinte",
        thumbnails: "Miniaturas",
        close: "Fechar",
      },
    },
    search: {
      label: "Pesquisar produtos",
      submit: "Pesquisar",
      placeholder: "Pneus, suportes",
      list: "Sugestões",
      // {count} is replaced by the number of suggestions.
      results: { one: "{count} sugestão", other: "{count} sugestões" },
      noResults: "Sem sugestões",
      // Beside a suggestion that is a section of the shop.
      section: "Secção",
    },
    carousel: {
      // Said in place of "region" and "group" by assistive technology.
      roleDescription: "carrossel",
      slideRoleDescription: "diapositivo",
      // {index} and {total} are replaced by the position of the slide.
      slide: "{index} de {total}",
      pause: "Pausar rotação",
      play: "Retomar rotação",
      previous: "Anterior",
      next: "Seguinte",
    },
  },
  // The pages of the legal column of the footer. The privacy policy, the terms
  // and the return policy have their text; the others wait for the client.
  legal: {
    company: "Informação da empresa",
    privacy: "Política de privacidade",
    privacyDescription: "A política de privacidade da LockMX.",
    cookies: "Política de cookies",
    cookiesDescription: "A política de cookies da LockMX.",
    terms: "Termos e condições",
    termsDescription: "Os termos e condições da LockMX.",
    returns: "Política de devolução",
    returnsDescription: "A política de devolução da LockMX.",
    pending: "Em implementação",
    home: "Voltar ao início",
  },
  cookieConsent: {
    title: "Cookies neste site",
    text: "Usamos os cookies de que o site precisa para funcionar. Com a sua autorização, guardamos também o seu carrinho durante 30 dias. Pode mudar a sua escolha quando quiser, em «Definições de cookies», no rodapé.",
    policyLink: "Política de cookies",
    acceptAll: "Aceitar todos",
    refuseAll: "Recusar todos",
    choose: "Escolher",
    save: "Guardar escolha",
    purposes: {
      necessary: {
        label: "Necessários",
        description: "Para o site e o carrinho funcionarem. Estão sempre ativos.",
      },
      cart: {
        label: "Lembrar o carrinho",
        description:
          "Guarda o carrinho durante 30 dias, mesmo depois de fechar o navegador. Sem esta opção, o carrinho dura até fechar o navegador.",
      },
    },
  },
  notFound: {
    title: "Página não encontrada",
    message: "O endereço que abriste não existe ou mudou.",
    home: "Voltar ao início",
  },
  error: {
    title: "Ocorreu um erro",
    message: "Não foi possível mostrar esta página. Tenta novamente daqui a pouco.",
    retry: "Tentar novamente",
    home: "Voltar ao início",
    reference: "Referência:",
  },
};

type DeepString<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>;
};

export type Messages = DeepString<typeof pt>;
