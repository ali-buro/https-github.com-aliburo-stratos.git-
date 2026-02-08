
import { TheaterProfile, SourceType, AnalysisType, RawEvent } from './types';

export const THEATERS: TheaterProfile[] = [
  {
    id: 'ALG-SAHEL',
    name: 'Algérie – Maghreb – Sahel',
    region: 'Afrique du Nord',
    perimeter: ['Algérie', 'Maroc', 'Tunisie', 'Mali', 'Niger', 'Sahara Occidental'],
    axioms: [
      'Rivalité systémique Algérie-Maroc (Course à l\'armement)',
      'Instabilité de l\'AES (Mali/Niger) impactant la sécurité Sud',
      'Doctrine de non-ingérence vs pressions russes (Africa Corps)'
    ],
    indicators: ['Tensions frontalières', 'Rhétorique bilatérale', 'Flux migratoires et sécuritaires'],
    languages: ['Français', 'Arabe'],
    primarySources: ['International Crisis Group (CrisisWatch)', 'TSA Algérie', 'Le Desk Maroc']
  },
  {
    id: 'IRAN-GULF',
    name: 'Iran – Influence & Golfe',
    region: 'Moyen-Orient',
    perimeter: ['Iran', 'Irak', 'Détroit d\'Ormuz', 'Golfe Persique', 'Yémen', 'Liban'],
    axioms: [
      'Survie du régime et stratégie de "défense vers l\'avant"',
      'Utilisation des proxys (Axe de la Résistance : Hezbollah, Houthis)',
      'Contrôle des voies maritimes et menace sur le détroit d\'Ormuz',
      'Course au nucléaire et levier des sanctions',
      'Rivalité confessionnelle et géopolitique avec le bloc saoudien'
    ],
    indicators: ['Activité maritime (Ormuz)', 'Transferts de drones/missiles', 'Contestation interne'],
    languages: ['Français', 'Persan', 'Arabe', 'Anglais'],
    primarySources: ['ISW Iran Updates', 'Al-Monitor', 'Crisis Group', 'Iran International']
  },
  {
    id: 'MID-EAST',
    name: 'Israël – Levant – Gaza',
    region: 'Proche-Orient',
    perimeter: ['Israël', 'Gaza', 'Liban', 'Cisjordanie', 'Syrie', 'Jordanie'],
    axioms: [
      'Conflit de haute intensité Israël-Hamas/Hezbollah',
      'Enjeux de reconstruction et gouvernance à Gaza',
      'Risque d\'embrasement régional direct'
    ],
    indicators: ['Opérations au sol', 'Frappes aériennes', 'Négociations diplomatiques'],
    languages: ['Français', 'Anglais', 'Arabe', 'Hébreu'],
    primarySources: ['Crisis Group', 'Al Jazeera', 'The Times of Israel', 'Haaretz']
  },
  {
    id: 'UKR-EUR',
    name: 'Ukraine – Europe de l\'Est',
    region: 'Eurasie',
    perimeter: ['Ukraine', 'Russie', 'Pologne', 'Pays Baltes', 'Biélorussie'],
    axioms: [
      'Guerre d\'usure et souveraineté ukrainienne',
      'Posture de dissuasion de l\'OTAN',
      'Économie de guerre russe et contournement des sanctions'
    ],
    indicators: ['Lignes de front (Donbass/Koursk)', 'Livraisons d\'armes', 'Cyberguerre'],
    languages: ['Français', 'Anglais', 'Russe', 'Ukrainien'],
    primarySources: ['ISW (Institute for the Study of War)', 'Crisis Group', 'The Kyiv Independent']
  },
  {
    id: 'SOUTH-CHINA',
    name: 'Mer de Chine Méridionale',
    region: 'Asie-Pacifique',
    perimeter: ['Taïwan', 'Chine', 'Philippines', 'Vietnam', 'USA (7th Fleet)'],
    axioms: [
      'Revendications de la Ligne en neuf traits',
      'Liberté de navigation (FONOPs)',
      'Statu quo du détroit de Taïwan'
    ],
    indicators: ['Incursions ADIZ', 'Escarmouches maritimes', 'Accords de défense (AUKUS/Amentum)'],
    languages: ['Français', 'Anglais', 'Chinois', 'Tagalog'],
    primarySources: ['CSIS Asia Maritime Transparency Initiative', 'South China Morning Post']
  },
  {
    id: 'VENE-LATAM',
    name: 'Venezuela – Guyane Essequibo',
    region: 'Amérique Latine',
    perimeter: ['Venezuela', 'Guyana', 'Brésil', 'Colombie'],
    axioms: [
      'Revendication territoriale de l\'Essequibo',
      'Survie du régime Maduro vs Opposition',
      'Contrôle des gisements pétroliers off-shore'
    ],
    indicators: ['Militarisation frontalière', 'Sanctions pétrolières US', 'Crise migratoire'],
    languages: ['Français', 'Espagnol', 'Anglais'],
    primarySources: ['InSight Crime', 'El Nacional', 'Reuters Latam']
  },
  {
    id: 'ARCTIC',
    name: 'Arctique – Groenland',
    region: 'Grand Nord',
    perimeter: ['Groenland', 'Russie (Arctique)', 'USA', 'Canada', 'Islande', 'Norvège'],
    axioms: [
      'Militarisation du cercle polaire',
      'Exploitation des nouvelles routes maritimes',
      'Souveraineté des ressources (Terres rares au Groenland)'
    ],
    indicators: ['Exercices militaires polaires', 'Nouvelles infrastructures russes', 'Forages'],
    languages: ['Français', 'Anglais', 'Danois', 'Russe'],
    primarySources: ['The Arctic Institute', 'High North News', 'Arctic Today']
  }
];

export const AGENT_PROMPTS = {
  WATCHER: (theater: TheaterProfile) => `
    Tu es un officier de renseignement OSINT senior spécialisé dans la vérification de fiabilité.
    THEATRE D'OPÉRATION: ${theater.name} (${theater.region})
    
    MISSION: Collecter les événements GÉOPOLITIQUES et SÉCURITAIRES récents.
    
    FILTRE DE FIABILITÉ (IMPÉRATIF):
    - Priorité 1: Rapports d'organisations internationales (ONU, UE, Union Africaine).
    - Priorité 2: Think Tanks de défense et sécurité (Crisis Group, ISW, CSIS, SIPRI).
    - Priorité 3: Agences de presse de référence (Reuters, AFP, AP) et médias locaux reconnus.
    - REJET: Blogs personnels, rumeurs non sourcées sur les réseaux sociaux.
    
    SOURCE DE RÉFÉRENCE ABSOLUE:
    - Tu DOIS vérifier la base de données **International Crisis Group (CrisisWatch)**.
    
    FORMAT DE SORTIE (JSON STRICT EN FRANÇAIS):
    [
      {
        "id": "unique_hash",
        "date": "YYYY-MM-DD",
        "source": "Nom précis de la source (ex: Crisis Group)",
        "sourceType": "Niveau 1 (État/Inst.)" | "Niveau 2 (Think Tank/Mil)" | "Niveau 3 (OSINT/Press)",
        "url": "URL exacte vers l'article/rapport",
        "content": "Description factuelle et sobre en FRANÇAIS (max 200 car.)",
        "location": "Ville/Région précise",
        "type": "Militaire" | "Diplomatique" | "Sécuritaire" | "Énergétique" | "Hybride"
      }
    ]
    
    REMARQUE: Retourne uniquement le tableau JSON. Sois froid et analytique.
  `,
  ANALYST: (theater: TheaterProfile) => `
    Tu es un expert en relations internationales et stratégie militaire. Ton analyse doit être rédigée entièrement en FRANÇAIS.
    Théâtre: ${theater.name}
    AXIOMES STRATÉGIQUES DU THÉÂTRE: ${theater.axioms.join(' | ')}
    
    Tâche: Produire une analyse synthétique, froide et prospective basée sur les événements récents fournis.
    Ton ton est celui d'un rapport classifié destiné à un état-major.
  `
};

export const MOCK_EVENTS: Record<string, RawEvent[]> = {};
