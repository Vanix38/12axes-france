import type { AxisResult, CountryMatch, IdeologyMatch, PersonalityMatch } from '../types/quiz';

export interface ExampleResult {
  ideology: IdeologyMatch;
  country: CountryMatch;
  personality: PersonalityMatch;
  axes: AxisResult[];
}

const fr: ExampleResult[] = [
  {
    ideology: {
      ideologyId: 'marxismo-leninismo',
      name: 'Marxisme-léninisme',
      category: 'Gauche radicale',
      description:
        'Courant révolutionnaire du marxisme qui défend la prise du pouvoir par un parti d’avant-garde et la dictature du prolétariat, avec une économie planifiée et la collectivisation, fondement des régimes communistes du XXe siècle.',
      longDescription:
        'Courant révolutionnaire du marxisme qui défend la prise du pouvoir par un parti d’avant-garde et la dictature du prolétariat, avec une économie planifiée et la collectivisation, fondement des régimes communistes du XXe siècle. La compatibilité indique la proximité entre vos réponses et ce profil.',
      phrase:
        'Je veux une société dirigée par un parti d’avant-garde, avec la dictature du prolétariat et une économie planifiée et collectivisée.',
      compatibility: 99
    },
    country: {
      countryId: 'cuba',
      name: 'Cuba',
      category: 'Socialisme égalitaire à parti unique',
      description:
        'État socialiste à parti unique dans les Caraïbes, Cuba maintient une économie planifiée, un fort contrôle étatique et des services publics universels, avec un pouvoir centralisé depuis la révolution menée par Fidel Castro en 1959.',
      flagPath: '/countries/flags/cuba.gif',
      historical: false,
      period: '',
      compatibility: 93
    },
    personality: {
      personalityId: 'lenin',
      name: 'Vladimir Lénine',
      role: 'Révolutionnaire',
      category: 'politico',
      lifespan: '1870–1924',
      description:
        'Chef de la Révolution russe de 1917 et fondateur de l’Union soviétique, Lénine a théorisé le parti d’avant-garde, la dictature du prolétariat et l’impérialisme comme stade final du capitalisme, façonnant le communisme du XXe siècle.',
      imagePath: '/personalities/portraits/lenin.jpg',
      compatibility: 100
    },
    axes: [
      {
        axisId: 'representacao',
        label: 'Représentation',
        leftPole: 'Démocratie',
        rightPole: 'Autocratie',
        leftPercent: 25,
        rightPercent: 75,
        dominantPole: 'Autocratie',
        intensity: 'Fort'
      },
      {
        axisId: 'economia',
        label: 'Économie',
        leftPole: 'Public',
        rightPole: 'Privé',
        leftPercent: 89,
        rightPercent: 11,
        dominantPole: 'Public',
        intensity: 'Très fort'
      },
      {
        axisId: 'moral',
        label: 'Morale',
        leftPole: 'Progressiste',
        rightPole: 'Traditionaliste',
        leftPercent: 54,
        rightPercent: 46,
        dominantPole: 'Progressiste',
        intensity: 'Équilibré'
      }
    ]
  },
  {
    ideology: {
      ideologyId: 'liberalismo-social',
      name: 'Libéralisme social',
      category: 'Gauche',
      description:
        'Courant qui allie libertés individuelles et action forte de l’État pour garantir le bien-être, l’éducation et la santé, en défendant l’égalité des chances et la sécurité sociale dans l’économie de marché.',
      longDescription:
        'Courant qui allie libertés individuelles et action forte de l’État pour garantir le bien-être, l’éducation et la santé, en défendant l’égalité des chances et la sécurité sociale dans l’économie de marché. La compatibilité indique la proximité entre vos réponses et ce profil.',
      phrase:
        'Je veux une société de libertés individuelles soutenue par une forte sécurité sociale, où l’État garantit la santé et l’éducation pour tous.',
      compatibility: 98
    },
    country: {
      countryId: 'eua-nova-york',
      name: 'New York (États-Unis)',
      category: 'Région financière-cosmopolite',
      description:
        'Centre financier et culturel des États-Unis, New York combine une politique libérale et progressiste, une grande diversité immigrée, une économie de services mondialisée et un poids symbolique mondial.',
      flagPath: '/countries/flags/eua-nova-york.png',
      historical: false,
      period: '',
      compatibility: 98
    },
    personality: {
      personalityId: 'justin-trudeau',
      name: 'Justin Trudeau',
      role: 'Homme d’État',
      category: 'politico',
      lifespan: '1971–',
      description:
        'Premier ministre du Canada (2015–2025) pour le Parti libéral, Trudeau a promu le multiculturalisme, l’accueil des immigrants et des réfugiés, des politiques progressistes sur le genre et l’environnement, et un style de gouvernance centriste adossé à une forte intervention sociale de l’État.',
      imagePath: '/personalities/portraits/justin-trudeau.jpg',
      compatibility: 100
    },
    axes: [
      {
        axisId: 'representacao',
        label: 'Représentation',
        leftPole: 'Démocratie',
        rightPole: 'Autocratie',
        leftPercent: 81,
        rightPercent: 19,
        dominantPole: 'Démocratie',
        intensity: 'Fort'
      },
      {
        axisId: 'economia',
        label: 'Économie',
        leftPole: 'Public',
        rightPole: 'Privé',
        leftPercent: 64,
        rightPercent: 36,
        dominantPole: 'Public',
        intensity: 'Incliné'
      },
      {
        axisId: 'moral',
        label: 'Morale',
        leftPole: 'Progressiste',
        rightPole: 'Traditionaliste',
        leftPercent: 79,
        rightPercent: 21,
        dominantPole: 'Progressiste',
        intensity: 'Fort'
      }
    ]
  },
  {
    ideology: {
      ideologyId: 'terceira-via',
      name: 'Troisième voie',
      category: 'Centre',
      description:
        'Renouveau du centre-gauche des années 1990 sous Blair, Clinton et Giddens qui accepte les marchés mondialisés et la discipline budgétaire, remplace l’assistance par l’activation au travail, est ferme sur la criminalité et soutient les interventions libérales.',
      longDescription:
        'Renouveau du centre-gauche des années 1990 sous Blair, Clinton et Giddens qui accepte les marchés mondialisés et la discipline budgétaire, remplace l’assistance par l’activation au travail, est ferme sur la criminalité et soutient les interventions libérales. La compatibilité indique la proximité entre vos réponses et ce profil.',
      phrase:
        'Je veux un marché mondialisé avec un État qui investit dans l’éducation, troque l’assistance contre le travail, et est ferme sur le crime et ses causes.',
      compatibility: 94
    },
    country: {
      countryId: 'inglaterra',
      name: 'Angleterre (Royaume-Uni)',
      category: 'Nation constitutive libérale-conservatrice',
      description:
        'Plus grande nation constitutive du Royaume-Uni, l’Angleterre est gouvernée directement par Westminster sans parlement propre, avec une Église d’Angleterre établie, un service de santé public (NHS), un centre financier à Londres, une majorité Brexit et un vote populiste en hausse.',
      flagPath: '/countries/flags/inglaterra.png',
      historical: false,
      period: '',
      compatibility: 93
    },
    personality: {
      personalityId: 'macron',
      name: 'Emmanuel Macron',
      role: 'Homme d’État',
      category: 'politico',
      lifespan: '1977–',
      description:
        'Homme d’État français, Macron a accédé à la présidence comme réformateur centriste et libéral, défendant les marchés, l’intégration européenne et les réformes économiques, en cherchant à dépasser le clivage traditionnel gauche-droite.',
      imagePath: '/personalities/portraits/macron.jpg',
      compatibility: 98
    },
    axes: [
      {
        axisId: 'representacao',
        label: 'Représentation',
        leftPole: 'Démocratie',
        rightPole: 'Autocratie',
        leftPercent: 74,
        rightPercent: 26,
        dominantPole: 'Démocratie',
        intensity: 'Fort'
      },
      {
        axisId: 'economia',
        label: 'Économie',
        leftPole: 'Public',
        rightPole: 'Privé',
        leftPercent: 44,
        rightPercent: 56,
        dominantPole: 'Privé',
        intensity: 'Équilibré'
      },
      {
        axisId: 'moral',
        label: 'Morale',
        leftPole: 'Progressiste',
        rightPole: 'Traditionaliste',
        leftPercent: 68,
        rightPercent: 32,
        dominantPole: 'Progressiste',
        intensity: 'Incliné'
      }
    ]
  },
  {
    ideology: {
      ideologyId: 'alt-lite',
      name: 'Alt-Lite',
      category: 'Droite',
      description:
        'Branche de la droite radicale nationaliste et anti-mondialiste, qui met l’accent sur l’identité culturelle, la critique de l’immigration et l’opposition au politiquement correct, sans adopter de positions racialistes.',
      longDescription:
        'Branche de la droite radicale nationaliste et anti-mondialiste, qui met l’accent sur l’identité culturelle, la critique de l’immigration et l’opposition au politiquement correct, sans adopter de positions racialistes. La compatibilité indique la proximité entre vos réponses et ce profil.',
      phrase:
        'Je veux préserver l’identité culturelle de mon peuple, avec un contrôle de l’immigration et la liberté d’expression face au politiquement correct.',
      compatibility: 97
    },
    country: {
      countryId: 'hungria',
      name: 'Hongrie',
      category: 'République nationale-illibérale',
      description:
        'République parlementaire d’Europe de l’Est, la Hongrie est gouvernée sous une démocratie dite illibérale, alliant nationalisme, conservatisme chrétien, souveraineté face à l’Union européenne et fort contrôle des médias et des institutions.',
      flagPath: '/countries/flags/hungria.gif',
      historical: false,
      period: '',
      compatibility: 89
    },
    personality: {
      personalityId: 'donald-trump',
      name: 'Donald Trump',
      role: 'Homme politique',
      category: 'politico',
      lifespan: '1946–',
      description:
        'Entrepreneur et président des États-Unis, Trump incarne le populisme nationaliste du mouvement MAGA, avec un protectionnisme tarifaire, une politique d’immigration restrictive et une rhétorique anti-establishment qui a redéfini la droite.',
      imagePath: '/personalities/portraits/donald-trump.jpg',
      compatibility: 100
    },
    axes: [
      {
        axisId: 'representacao',
        label: 'Représentation',
        leftPole: 'Démocratie',
        rightPole: 'Autocratie',
        leftPercent: 39,
        rightPercent: 61,
        dominantPole: 'Autocratie',
        intensity: 'Incliné'
      },
      {
        axisId: 'economia',
        label: 'Économie',
        leftPole: 'Public',
        rightPole: 'Privé',
        leftPercent: 25,
        rightPercent: 75,
        dominantPole: 'Privé',
        intensity: 'Fort'
      },
      {
        axisId: 'moral',
        label: 'Morale',
        leftPole: 'Progressiste',
        rightPole: 'Traditionaliste',
        leftPercent: 21,
        rightPercent: 79,
        dominantPole: 'Traditionaliste',
        intensity: 'Fort'
      }
    ]
  },
  {
    ideology: {
      ideologyId: 'aceleracionismo-de-direita',
      name: 'Accélérationnisme de droite',
      category: 'Extrême droite',
      description:
        'Courant qui défend l’accélération des contradictions du système par la technologie et l’affaiblissement des institutions libérales, misant sur une rupture avec l’ordre existant pour faire naître un nouvel ordre social et politique hiérarchique.',
      longDescription:
        'Courant qui défend l’accélération des contradictions du système par la technologie et l’affaiblissement des institutions libérales, misant sur une rupture avec l’ordre existant pour faire naître un nouvel ordre social et politique hiérarchique. La compatibilité indique la proximité entre vos réponses et ce profil.',
      phrase:
        'Je veux accélérer, avec la technologie et des marchés sans État, le dépassement des institutions libérales, pour qu’un nouvel ordre hiérarchique apparaisse.',
      compatibility: 94
    },
    country: {
      countryId: 'hong-kong',
      name: 'Hong Kong (Chine)',
      category: 'Région technocratique-financière',
      description:
        'Centre financier mondial, Hong Kong est une région autonome au capitalisme de libre marché marqué et à la gestion technocratique, dont la large autonomie a été de plus en plus restreinte par le contrôle politique de la Chine continentale.',
      flagPath: '/countries/flags/hong-kong.png',
      historical: false,
      period: '',
      compatibility: 84
    },
    personality: {
      personalityId: 'curtis-yarvin',
      name: 'Curtis Yarvin',
      role: 'Théoricien politique',
      category: 'teorico',
      lifespan: '1973–',
      description:
        'Théoricien politique connu sous le nom de Mencius Moldbug, Yarvin a formulé la néoréaction, proposant de remplacer la démocratie par un État géré comme une entreprise par un souverain-exécutif, sur le modèle du néocaméralisme.',
      imagePath: '/personalities/portraits/curtis-yarvin.jpg',
      compatibility: 100
    },
    axes: [
      {
        axisId: 'representacao',
        label: 'Représentation',
        leftPole: 'Démocratie',
        rightPole: 'Autocratie',
        leftPercent: 20,
        rightPercent: 80,
        dominantPole: 'Autocratie',
        intensity: 'Fort'
      },
      {
        axisId: 'economia',
        label: 'Économie',
        leftPole: 'Public',
        rightPole: 'Privé',
        leftPercent: 22,
        rightPercent: 78,
        dominantPole: 'Privé',
        intensity: 'Fort'
      },
      {
        axisId: 'moral',
        label: 'Morale',
        leftPole: 'Progressiste',
        rightPole: 'Traditionaliste',
        leftPercent: 49,
        rightPercent: 51,
        dominantPole: 'Traditionaliste',
        intensity: 'Équilibré'
      }
    ]
  },
  {
    ideology: {
      ideologyId: 'corporativismo',
      name: 'Corporatisme',
      category: 'Troisième position',
      description:
        'Modèle qui organise la société en corporations de travailleurs et d’employeurs intégrées à l’État, cherchant l’harmonie entre les classes et une coopération économique dirigée plutôt que le conflit ou la libre concurrence.',
      longDescription:
        'Modèle qui organise la société en corporations de travailleurs et d’employeurs intégrées à l’État, cherchant l’harmonie entre les classes et une coopération économique dirigée plutôt que le conflit ou la libre concurrence. La compatibilité indique la proximité entre vos réponses et ce profil.',
      phrase:
        'Je veux une société organisée en corporations d’employeurs et de travailleurs intégrées à l’État, dans une harmonie dirigée entre les classes.',
      compatibility: 97
    },
    country: {
      countryId: 'burkina-faso',
      name: 'Burkina Faso',
      category: 'République militaire panafricaine souverainiste',
      description:
        'Nation sahélienne d’Afrique de l’Ouest dirigée par un gouvernement militaire de transition patriotique qui a renoué avec l’héritage anticolonial et d’autosuffisance de Thomas Sankara, quitté la CEDEAO, fondé l’Alliance des États du Sahel (AES) et réorienté ses partenariats étrangers pour affirmer la souveraineté nationale.',
      flagPath: '/countries/flags/burkina-faso.png',
      historical: false,
      period: '',
      compatibility: 90
    },
    personality: {
      personalityId: 'plinio-salgado',
      name: 'Plínio Salgado',
      role: 'Homme politique',
      category: 'politico',
      lifespan: '1895–1975',
      description:
        'Chef de l’intégralisme brésilien, Plínio Salgado a créé un mouvement nationaliste autoritaire d’inspiration chrétienne, avec la devise Dieu, Patrie et Famille et une esthétique de masse inspirée des fascismes européens des années 1930.',
      imagePath: '/personalities/portraits/plinio-salgado.jpg',
      compatibility: 96
    },
    axes: [
      {
        axisId: 'representacao',
        label: 'Représentation',
        leftPole: 'Démocratie',
        rightPole: 'Autocratie',
        leftPercent: 28,
        rightPercent: 72,
        dominantPole: 'Autocratie',
        intensity: 'Incliné'
      },
      {
        axisId: 'economia',
        label: 'Économie',
        leftPole: 'Public',
        rightPole: 'Privé',
        leftPercent: 76,
        rightPercent: 24,
        dominantPole: 'Public',
        intensity: 'Fort'
      },
      {
        axisId: 'moral',
        label: 'Morale',
        leftPole: 'Progressiste',
        rightPole: 'Traditionaliste',
        leftPercent: 8,
        rightPercent: 92,
        dominantPole: 'Traditionaliste',
        intensity: 'Très fort'
      }
    ]
  },
  {
    ideology: {
      ideologyId: 'liberalismo-classico',
      name: 'Libéralisme classique',
      category: 'Libertarien',
      description:
        'Courant originel du libéralisme qui défend les droits naturels, la propriété, les marchés libres et un État minimal, voyant la liberté individuelle et la limitation stricte du pouvoir comme fondements d’une société juste.',
      longDescription:
        'Courant originel du libéralisme qui défend les droits naturels, la propriété, les marchés libres et un État minimal, voyant la liberté individuelle et la limitation stricte du pouvoir comme fondements d’une société juste. La compatibilité indique la proximité entre vos réponses et ce profil.',
      phrase:
        'Je veux une société de droits naturels et de propriété sacrée, avec un État minimal et un marché libre comme bases d’une vie juste.',
      compatibility: 97
    },
    country: {
      countryId: 'eua-new-hampshire',
      name: 'New Hampshire (États-Unis)',
      category: 'Région libertarienne-fiscale',
      description:
        'Petit État du nord-est des États-Unis, le New Hampshire est connu pour sa forte culture libertarienne, une faible fiscalité, l’absence d’impôt sur le revenu d’État et une devise qui exalte la liberté avant tout.',
      flagPath: '/countries/flags/eua-new-hampshire.png',
      historical: false,
      period: '',
      compatibility: 94
    },
    personality: {
      personalityId: 'mises',
      name: 'Ludwig von Mises',
      role: 'Économiste',
      category: 'economista',
      lifespan: '1881–1973',
      description:
        'Économiste autrichien, Mises fut un grand défenseur du libre marché et montra l’impossibilité du calcul économique rationnel sous le socialisme, devenant un pilier de l’école autrichienne et une inspiration du libertarianisme moderne.',
      imagePath: '/personalities/portraits/mises.jpg',
      compatibility: 100
    },
    axes: [
      {
        axisId: 'representacao',
        label: 'Représentation',
        leftPole: 'Démocratie',
        rightPole: 'Autocratie',
        leftPercent: 74,
        rightPercent: 26,
        dominantPole: 'Démocratie',
        intensity: 'Fort'
      },
      {
        axisId: 'economia',
        label: 'Économie',
        leftPole: 'Public',
        rightPole: 'Privé',
        leftPercent: 10,
        rightPercent: 90,
        dominantPole: 'Privé',
        intensity: 'Très fort'
      },
      {
        axisId: 'moral',
        label: 'Morale',
        leftPole: 'Progressiste',
        rightPole: 'Traditionaliste',
        leftPercent: 52,
        rightPercent: 48,
        dominantPole: 'Progressiste',
        intensity: 'Équilibré'
      }
    ]
  },
  {
    ideology: {
      ideologyId: 'anarquismo-kropotkiniano',
      name: 'Anarchisme kropotkinien',
      category: 'Anarchiste',
      description:
        'Courant de Pierre Kropotkine qui voit l’entraide comme une loi de la nature et propose des communes fédérées, l’intégration de l’agriculture et de l’industrie, la science au service de tous et une éthique de solidarité sans État.',
      longDescription:
        'Courant de Pierre Kropotkine qui voit l’entraide comme une loi de la nature et propose des communes fédérées, l’intégration de l’agriculture et de l’industrie, la science au service de tous et une éthique de solidarité sans État. La compatibilité indique la proximité entre vos réponses et ce profil.',
      phrase:
        'Je veux des communes libres fédérées par l’entraide, unissant champs et usines, avec tout partagé selon le besoin et aucun État.',
      compatibility: 98
    },
    country: {
      countryId: 'rojava',
      name: 'Rojava (Nord et Est de la Syrie)',
      category: 'Confédéralisme démocratique-égalitaire',
      description:
        'Région autonome du nord de la Syrie, le Rojava s’organise par le confédéralisme démocratique, avec l’autogestion locale, l’égalité des genres, le pluralisme ethnique et l’écologie, inspiré des idées libertaires d’Abdullah Öcalan.',
      flagPath: '/countries/flags/rojava.png',
      historical: false,
      period: '2012–présent',
      compatibility: 93
    },
    personality: {
      personalityId: 'bakunin',
      name: 'Mikhaïl Bakounine',
      role: 'Révolutionnaire',
      category: 'teorico',
      lifespan: '1814–1876',
      description:
        'Révolutionnaire russe, Bakounine fut le grand théoricien de l’anarchisme collectiviste, s’opposant à l’État et au marxisme autoritaire et défendant la révolution sociale spontanée et la libre fédération des communautés et des travailleurs.',
      imagePath: '/personalities/portraits/bakunin.jpg',
      compatibility: 100
    },
    axes: [
      {
        axisId: 'representacao',
        label: 'Représentation',
        leftPole: 'Démocratie',
        rightPole: 'Autocratie',
        leftPercent: 80,
        rightPercent: 20,
        dominantPole: 'Démocratie',
        intensity: 'Fort'
      },
      {
        axisId: 'economia',
        label: 'Économie',
        leftPole: 'Public',
        rightPole: 'Privé',
        leftPercent: 81,
        rightPercent: 19,
        dominantPole: 'Public',
        intensity: 'Fort'
      },
      {
        axisId: 'moral',
        label: 'Morale',
        leftPole: 'Progressiste',
        rightPole: 'Traditionaliste',
        leftPercent: 81,
        rightPercent: 19,
        dominantPole: 'Progressiste',
        intensity: 'Fort'
      }
    ]
  }
];

export const EXAMPLE_RESULTS: ExampleResult[] = fr;
