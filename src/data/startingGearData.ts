// Données d'équipements gratuits de départ par Profil (DRS Chroniques Oubliées Fantasy, Contemporain & Sorciers)
import { GameSystem, InventoryItem, WeaponItem } from '../types/chroniques';

export interface StartingPackage {
  armes: WeaponItem[];
  arm: string;
  bou: string;
  inventaire: InventoryItem[];
}

export const STARTING_PACKAGES_BY_PROFIL: Record<string, StartingPackage> = {
  barbare: {
    armes: [
      {
        n: 'Hache à 2 mains',
        t: 'Contact (2M)',
        dm: '2d6',
        crit: '20',
        por: 'Contact',
        props: 'À 2 mains, tranchant lourd',
        note: 'Arme de départ Barbare',
      },
      {
        n: 'Javelot',
        t: 'Distance / Jet',
        dm: '1d6',
        crit: '20',
        por: '20 m',
        props: 'Arme de jet',
        note: 'x2 javelots de lancer',
      },
      {
        n: 'Dague',
        t: 'Contact / Lancer',
        dm: '1d4',
        crit: '20',
        por: '5 m',
        props: 'Légère',
        note: 'Arme d\'appoint',
      },
    ],
    arm: 'Armure de cuir (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Armure de cuir', q: 1, desc: '+2 DEF (Armure légère)', note: 'Portée sur soi' },
      { n: 'Hache à 2 mains', q: 1, desc: 'DM 2d6, redoutable arme de choc', note: 'Équipée' },
      { n: 'Javelots de jet', q: 2, desc: 'DM 1d6, portée 20 m', note: 'Dans le dos' },
      { n: 'Dague de combat', q: 1, desc: 'DM 1d4, lame courte', note: 'À la ceinture' },
      { n: 'Sac à dos d\'aventurier', q: 1, desc: 'Toile solide et lanières de cuir', note: 'Équipement de départ' },
      { n: 'Gourde d\'eau pleine (1L)', q: 1, desc: 'Outre d\'eau fraîche', note: 'Consommable' },
      { n: 'Rations de voyage (5 jours)', q: 5, desc: 'Viande séchée et galettes', isConsumable: true, note: 'Subsistance' },
      { n: 'Torches', q: 3, desc: 'Éclairage 1 heure chacune', isConsumable: true, note: 'Bivouac' },
      { n: 'Briquet à amadou', q: 1, desc: 'Pour allumer un feu en 1 minute', note: 'Survie' },
      { n: 'Corde en chanvre (15 m)', q: 1, desc: 'Corde solide et grappin', note: 'Exploration' },
      { n: 'Bourse de pièces', q: 1, desc: '10 pièces d\'argent (10 PA)', note: 'Pécule initial' },
    ],
  },
  guerrier: {
    armes: [
      {
        n: 'Épée longue',
        t: 'Contact (1M)',
        dm: '1d8',
        crit: '19-20',
        por: 'Contact',
        props: 'Polyvalente',
        note: 'Arme militaire',
      },
      {
        n: 'Épée à 2 mains',
        t: 'Contact (2M)',
        dm: '2d6',
        crit: '20',
        por: 'Contact',
        props: 'À 2 mains',
        note: 'Frappe lourde',
      },
      {
        n: 'Dague',
        t: 'Contact',
        dm: '1d4',
        crit: '20',
        por: '5 m',
        props: 'Légère',
        note: 'Secours',
      },
    ],
    arm: 'Cotte de mailles (+4 DEF)',
    bou: 'Grand bouclier (+2 DEF)',
    inventaire: [
      { n: 'Cotte de mailles', q: 1, desc: '+4 DEF (Armure intermédiaire)', note: 'Portée' },
      { n: 'Grand bouclier en acier', q: 1, desc: '+2 DEF', note: 'Équipé en main gauche' },
      { n: 'Épée longue', q: 1, desc: 'DM 1d8, Crit 19-20', note: 'Au fourreau' },
      { n: 'Épée à 2 mains', q: 1, desc: 'DM 2d6, arme d\'hast militaire', note: 'Dans le dos' },
      { n: 'Sac à dos d\'aventurier', q: 1, desc: 'Sac de campagne', note: 'Équipement' },
      { n: 'Rations de voyage (5 jours)', q: 5, desc: 'Rations militaires', isConsumable: true },
      { n: 'Bourse de 10 pièces d\'argent', q: 1, desc: '10 PA', note: 'Pécule initial' },
    ],
  },
  chevalier: {
    armes: [
      {
        n: 'Épée bâtarde',
        t: 'Contact (1M/2M)',
        dm: '1d10',
        crit: '19-20',
        por: 'Contact',
        props: 'Noble',
        note: 'Arme de chevalerie',
      },
      {
        n: 'Lance d\'arçon',
        t: 'Contact / Charge',
        dm: '1d12',
        crit: '20',
        por: 'Allonge 3m',
        props: 'Spéciale monture',
        note: 'DM doublés en charge',
      },
      {
        n: 'Dague noble',
        t: 'Contact',
        dm: '1d4',
        crit: '20',
        por: '5 m',
        props: 'Légère',
      },
    ],
    arm: 'Demi-plaque (+5 DEF)',
    bou: 'Grand écu armorié (+2 DEF)',
    inventaire: [
      { n: 'Demi-plaque d\'acier', q: 1, desc: '+5 DEF (Armure lourde)', note: 'Portée' },
      { n: 'Grand écu armorié', q: 1, desc: '+2 DEF', note: 'Armoiries familiales' },
      { n: 'Épée bâtarde', q: 1, desc: 'DM 1d10, acier trempé', note: 'Au côté' },
      { n: 'Lance de joute et d\'arçon', q: 1, desc: 'DM 1d12 en charge équestre', note: 'Sur selle' },
      { n: 'Sac de voyage noble', q: 1, desc: 'Toile fine brodée', note: 'Équipement' },
      { n: 'Rations de voyage (5 jours)', q: 5, desc: 'Vivres nobles', isConsumable: true },
      { n: 'Bourse de 15 pièces d\'argent', q: 1, desc: '15 PA', note: 'Pécule initial' },
    ],
  },
  voleur: {
    armes: [
      {
        n: 'Rapière',
        t: 'Contact (1M)',
        dm: '1d6',
        crit: '19-20',
        por: 'Contact',
        props: 'Finesse (DEX)',
        note: 'Attaque sournoise',
      },
      {
        n: 'Dague de jet',
        t: 'Contact / Lancer',
        dm: '1d4',
        crit: '20',
        por: '10 m',
        props: 'Légère',
        note: 'x5 dagues',
      },
    ],
    arm: 'Armure de cuir souple (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Armure de cuir souple', q: 1, desc: '+2 DEF (Silencieuse, sans malus de DEX)', note: 'Portée' },
      { n: 'Rapière d\'escrime', q: 1, desc: 'DM 1d6, Crit 19-20, attaque sur DEX', note: 'Équipée' },
      { n: 'Dagues de jet équilibrées', q: 5, desc: 'DM 1d4, portées 10 m', note: 'Aux holsters' },
      { n: 'Outils de voleur (Crochets)', q: 1, desc: 'Jeu complet de crochets et limes de crochetage', note: 'Poche secrète' },
      { n: 'Corde en soie noire (15 m)', q: 1, desc: 'Silencieuse avec grappin pliant', note: 'Équipement' },
      { n: 'Bourse de 15 pièces d\'argent', q: 1, desc: '15 PA', note: 'Pécule initial' },
    ],
  },
  rodeur: {
    armes: [
      {
        n: 'Arc long',
        t: 'Distance (2M)',
        dm: '1d8',
        crit: '20',
        por: '50 m',
        props: 'À 2 mains, tir tendu',
        note: 'Carquois 20 flèches',
      },
      {
        n: 'Épée courte',
        t: 'Contact (1M)',
        dm: '1d6',
        crit: '19-20',
        por: 'Contact',
        props: 'Légère',
        note: 'Corps à corps',
      },
      {
        n: 'Dague de chasse',
        t: 'Contact',
        dm: '1d4',
        crit: '20',
        por: '5 m',
      },
    ],
    arm: 'Cuir renforcé (+3 DEF)',
    bou: '',
    inventaire: [
      { n: 'Cuir renforcé', q: 1, desc: '+3 DEF (Cuir bouilli renforcé de clous)', note: 'Portée' },
      { n: 'Arc long en if', q: 1, desc: 'DM 1d8, portée 50 m', note: 'En bandoulière' },
      { n: 'Carquois avec 20 flèches', q: 20, desc: 'Flèches de chasse empennées', note: 'Munitions' },
      { n: 'Épée courte', q: 1, desc: 'DM 1d6', note: 'Au flanc' },
      { n: 'Piège à mâchoires', q: 1, desc: 'Pour capturer gibier ou entraver', note: 'Survie' },
      { n: 'Couverture de laine et sac étanche', q: 1, desc: 'Camouflage forestier', note: 'Bivouac' },
      { n: 'Bourse de 10 pièces d\'argent', q: 1, desc: '10 PA', note: 'Pécule' },
    ],
  },
  arquebusier: {
    armes: [
      {
        n: 'Arquebuse (ou Mousquet)',
        t: 'Distance (2M)',
        dm: '1d10',
        crit: '19-20',
        por: '30 m',
        props: 'Arme à poudre, rechargement 1 tour',
        note: '20 balles + poudre',
      },
      {
        n: 'Pistolet à silex',
        t: 'Distance (1M)',
        dm: '1d8',
        crit: '19-20',
        por: '15 m',
        props: 'Arme à poudre de poche',
        note: 'Tir d\'appoint',
      },
      {
        n: 'Épée courte',
        t: 'Contact',
        dm: '1d6',
        crit: '19-20',
        por: 'Contact',
      },
    ],
    arm: 'Cuir souple (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Armure de cuir souple', q: 1, desc: '+2 DEF', note: 'Portée' },
      { n: 'Arquebuse lourde', q: 1, desc: 'DM 1d10, pénétration d\'armure', note: 'Équipée' },
      { n: 'Pistolet à silex', q: 1, desc: 'DM 1d8, coup d\'ouverture', note: 'Ceinture' },
      { n: 'Corne à poudre & 20 balles de plomb', q: 20, desc: 'Poudre noire et munitions', note: 'Essentiel' },
      { n: 'Trousse de nettoyage d\'arquebuse', q: 1, desc: 'Écouvillon, huile fine et chiffons' },
      { n: 'Bourse de 10 pièces d\'argent', q: 1, desc: '10 PA' },
    ],
  },
  barde: {
    armes: [
      {
        n: 'Rapière',
        t: 'Contact',
        dm: '1d6',
        crit: '19-20',
        por: 'Contact',
        props: 'Finesse',
      },
      {
        n: 'Dague d\'apparat',
        t: 'Contact',
        dm: '1d4',
        crit: '20',
        por: '5 m',
      },
    ],
    arm: 'Armure de cuir (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Armure de cuir ajustée', q: 1, desc: '+2 DEF', note: 'Portée' },
      { n: 'Luth d\'excellente facture', q: 1, desc: 'Instrument de musique à cordes ouvragé', note: 'Canalisateur de chants' },
      { n: 'Rapière ciselée', q: 1, desc: 'DM 1d6, Crit 19-20', note: 'Équipée' },
      { n: 'Vêtements de voyage raffinés', q: 1, desc: 'Pourpre et dorures' },
      { n: 'Flacon de parfum et carnet de poésie', q: 1, desc: 'Notes et chansons' },
      { n: 'Bourse de 15 pièces d\'argent', q: 1, desc: '15 PA' },
    ],
  },
  pretre: {
    armes: [
      {
        n: 'Masse d\'armes',
        t: 'Contact (1M)',
        dm: '1d6+1',
        crit: '20',
        por: 'Contact',
        props: 'Contondante sacrée',
        note: 'Arme rituelle',
      },
      {
        n: 'Fronde',
        t: 'Distance',
        dm: '1d4',
        crit: '20',
        por: '20 m',
        note: '20 billes',
      },
    ],
    arm: 'Chemise de mailles (+4 DEF)',
    bou: 'Bouclier moyen (+2 DEF)',
    inventaire: [
      { n: 'Chemise de mailles', q: 1, desc: '+4 DEF (Intermédiaire)', note: 'Portée' },
      { n: 'Bouclier béni', q: 1, desc: '+2 DEF avec symbole divin gravé', note: 'Équipé' },
      { n: 'Masse d\'armes en fer', q: 1, desc: 'DM 1d6+1', note: 'Équipée' },
      { n: 'Symbole saint en argent', q: 1, desc: 'Focus divin sacré', note: 'Autour du cou' },
      { n: 'Eau bénite', q: 2, desc: 'Brûle les morts-vivants (2d6 DM)', isConsumable: true },
      { n: 'Bourse de 10 pièces d\'argent', q: 1, desc: '10 PA' },
    ],
  },
  druide: {
    armes: [
      {
        n: 'Bâton de chêne',
        t: 'Contact (1M/2M)',
        dm: '1d6',
        crit: '20',
        por: 'Contact',
        props: 'Bois durci au feu',
      },
      {
        n: 'Serpe druidique (Dague)',
        t: 'Contact',
        dm: '1d4',
        crit: '20',
        por: '5 m',
        props: 'Récolte et combat',
      },
      {
        n: 'Fronde',
        t: 'Distance',
        dm: '1d4',
        crit: '20',
        por: '20 m',
      },
    ],
    arm: 'Armure de cuir souple (+2 DEF)',
    bou: 'Targe en bois (+1 DEF)',
    inventaire: [
      { n: 'Armure de cuir tanné à l\'écorce', q: 1, desc: '+2 DEF', note: 'Portée' },
      { n: 'Targe en chêne sculpté', q: 1, desc: '+1 DEF (Aucun métal)', note: 'Équipée' },
      { n: 'Bâton druidique', q: 1, desc: 'DM 1d6, focus naturel' },
      { n: 'Serpe de gui en argent', q: 1, desc: 'DM 1d4, récolte rituelle' },
      { n: 'Pochette d\'herbes médicinales', q: 3, desc: 'Pansements d\'urgence (+2 PV)', isConsumable: true },
      { n: 'Bourse de 10 pièces d\'argent', q: 1, desc: '10 PA' },
    ],
  },
  magicien: {
    armes: [
      {
        n: 'Bâton arcanique',
        t: 'Contact (2M)',
        dm: '1d6',
        crit: '20',
        por: 'Contact',
        props: 'Focus arcanique',
      },
      {
        n: 'Dague de jet',
        t: 'Contact / Lancer',
        dm: '1d4',
        crit: '20',
        por: '5 m',
        props: 'Légère',
      },
    ],
    arm: '',
    bou: '',
    inventaire: [
      { n: 'Robe de mage érudit', q: 1, desc: 'Tissu fin orné de runes (0 DEF physique)', note: 'Portée' },
      { n: 'Grimoire arcanique relié cuir', q: 1, desc: 'Contient les formules magiques apprises', note: 'Indispensable' },
      { n: 'Bâton de magicien sculpté', q: 1, desc: 'DM 1d6, orné d\'un cristal au sommet' },
      { n: 'Dague cérémonielle', q: 1, desc: 'DM 1d4' },
      { n: 'Fiole d\'encre arcanique & 5 parchemins vierges', q: 1, desc: 'Pour copier sorts et notes' },
      { n: 'Potion de soins légers (1d8 PV)', q: 1, desc: 'Consommable de secours', isConsumable: true },
      { n: 'Bourse de 15 pièces d\'argent', q: 1, desc: '15 PA' },
    ],
  },
  ensorceleur: {
    armes: [
      {
        n: 'Bâton féerique',
        t: 'Contact',
        dm: '1d6',
        crit: '20',
        por: 'Contact',
      },
      {
        n: 'Dague effilée',
        t: 'Contact',
        dm: '1d4',
        crit: '20',
        por: '5 m',
      },
    ],
    arm: '',
    bou: '',
    inventaire: [
      { n: 'Tunique brodée de fils d\'argent', q: 1, desc: '0 DEF physique', note: 'Portée' },
      { n: 'Amulette de sang draconique', q: 1, desc: 'Focus inné pour canaliser la puissance', note: 'Collier' },
      { n: 'Bâton de voyage', q: 1, desc: 'DM 1d6' },
      { n: 'Dague effilée', q: 1, desc: 'DM 1d4' },
      { n: 'Fiole de philtre vivifiant (+1d6 PV)', q: 1, desc: 'Potion de secours', isConsumable: true },
      { n: 'Bourse de 12 pièces d\'argent', q: 1, desc: '12 PA' },
    ],
  },
  necromancien: {
    armes: [
      {
        n: 'Bâton en bois noir d\'if',
        t: 'Contact',
        dm: '1d6',
        crit: '20',
        por: 'Contact',
      },
      {
        n: 'Dague rituelle en os',
        t: 'Contact',
        dm: '1d4',
        crit: '20',
        por: '5 m',
      },
    ],
    arm: '',
    bou: '',
    inventaire: [
      { n: 'Robe de deuil à capuchon noir', q: 1, desc: '0 DEF physique', note: 'Portée' },
      { n: 'Dague rituelle en os gravée', q: 1, desc: 'DM 1d4, sacrificielle' },
      { n: 'Grimoire des morts et des ombres', q: 1, desc: 'Traité sur l\'au-delà et les âmes' },
      { n: 'Poussière de tombe & craie rituelle', q: 1, desc: 'Composantes pour cercles de protection' },
      { n: 'Bourse de 10 pièces d\'argent', q: 1, desc: '10 PA' },
    ],
  },
  forgesort: {
    armes: [
      {
        n: 'Marteau de guerre léger',
        t: 'Contact (1M)',
        dm: '1d8',
        crit: '20',
        por: 'Contact',
        props: 'Outil et arme',
      },
      {
        n: 'Arbalète légère',
        t: 'Distance',
        dm: '1d8',
        crit: '19-20',
        por: '30 m',
        note: '10 carreaux',
      },
      {
        n: 'Dague d\'artisan',
        t: 'Contact',
        dm: '1d4',
        crit: '20',
        por: '5 m',
      },
    ],
    arm: 'Armure de cuir robuste (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Tablier et armure de cuir renforcé', q: 1, desc: '+2 DEF', note: 'Portée' },
      { n: 'Trousse complète d\'outils d\'artisan', q: 1, desc: 'Pinces, marteaux, limes pour forger et graver runes' },
      { n: 'Marteau de maître forgesort', q: 1, desc: 'DM 1d8, arme et outil de forge' },
      { n: 'Arbalète de précision', q: 1, desc: 'DM 1d8, 10 carreaux d\'acier' },
      { n: 'Élixir alchimique réactif', q: 2, desc: 'Composant alchimique instable', isConsumable: true },
      { n: 'Bourse de 15 pièces d\'argent', q: 1, desc: '15 PA' },
    ],
  },
  moine: {
    armes: [
      {
        n: 'Poings & Pieds d\'acier',
        t: 'Contact (Mains nues)',
        dm: '1d6',
        crit: '20',
        por: 'Contact',
        props: 'Frappe à mains nues martiale',
      },
      {
        n: 'Bâton ferré',
        t: 'Contact (1M/2M)',
        dm: '1d6',
        crit: '20',
        por: 'Contact',
      },
    ],
    arm: '',
    bou: '',
    inventaire: [
      { n: 'Tunique simple d\'ascète', q: 1, desc: '0 DEF (Bénéficie de la DEF par Sagesse)', note: 'Portée' },
      { n: 'Bandelettes de lin pour poignets', q: 2, desc: 'Protection des articulations de frappe' },
      { n: 'Bâton ferré équilibré', q: 1, desc: 'DM 1d6' },
      { n: 'Chapelet de méditation en bois de santal', q: 1, desc: 'Canalisateur de Ki' },
      { n: 'Bourse de 5 pièces d\'argent', q: 1, desc: '5 PA (Vœu de pauvreté relative)' },
    ],
  },
};

export const ARMOR_RESTRICTIONS_BY_PROFIL: Record<
  string,
  { allowedArmors: string; allowedShields: string; note: string }
> = {
  barbare: {
    allowedArmors: 'Armure de cuir max (+2 DEF)',
    allowedShields: 'Boucliers légers autorisés (+1 ou +2 DEF)',
    note: 'Pas d\'armure métallique (chemise de mailles, plaques interdites). Préfère la mobilité sauvage.',
  },
  guerrier: {
    allowedArmors: 'Toutes armures jusqu\'à Demi-plaque (+5 DEF)',
    allowedShields: 'Tous boucliers (Rondache, Écu, Grand bouclier)',
    note: 'Maître d\'armes le plus polyvalent, armures lourdes sans restriction.',
  },
  chevalier: {
    allowedArmors: 'Toutes les armures lourdes (Plaque complète, Demi-plaque)',
    allowedShields: 'Tous boucliers (Grand écu)',
    note: 'Rempart inébranlable, conçu pour porter les protections les plus lourdes.',
  },
  voleur: {
    allowedArmors: 'Armure de cuir souple max (+2 DEF)',
    allowedShields: 'Aucun bouclier autorisé',
    note: 'Les armures rigides ou lourdes annulent la discrétion et le crochetage.',
  },
  rodeur: {
    allowedArmors: 'Cuir renforcé max (+3 DEF)',
    allowedShields: 'Aucun bouclier autorisé',
    note: 'Nécessite deux mains libres pour manier arc et traquer en forêt.',
  },
  arquebusier: {
    allowedArmors: 'Chemise de mailles max (+4 DEF)',
    allowedShields: 'Aucun bouclier autorisé',
    note: 'L\'utilisation d\'armes à poudre à 2 mains exclut le port du bouclier.',
  },
  barde: {
    allowedArmors: 'Cuir renforcé max (+3 DEF)',
    allowedShields: 'Aucun bouclier autorisé',
    note: 'Doit pouvoir jouer d\'un instrument de musique sans encombre.',
  },
  pretre: {
    allowedArmors: 'Chemise de mailles (+4 DEF)',
    allowedShields: 'Tous boucliers en métal ou bois',
    note: 'Guerrier saint capable d\'encaisser au front.',
  },
  druide: {
    allowedArmors: 'Armure de cuir uniquement (+2 DEF)',
    allowedShields: 'Bouclier en bois uniquement (Pas de métal !)',
    note: 'Tabou druidique absolu : le contact du métal forgé coupe la connexion aux esprits de la Terre.',
  },
  magicien: {
    allowedArmors: 'Aucune armure physique',
    allowedShields: 'Aucun bouclier',
    note: 'Le port de toute armure empêche d\'effectuer les gestes complexes d\'incantation profane.',
  },
  ensorceleur: {
    allowedArmors: 'Aucune armure physique',
    allowedShields: 'Aucun bouclier',
    note: 'Les armures entravent le flux de la magie innée (sauf don spécial de Gnome).',
  },
  necromancien: {
    allowedArmors: 'Aucune armure physique',
    allowedShields: 'Aucun bouclier',
    note: 'Robe de tissu uniquement pour ne pas interférer avec les flux nécromantiques.',
  },
  forgesort: {
    allowedArmors: 'Armure de cuir uniquement (+2 DEF)',
    allowedShields: 'Aucun bouclier',
    note: 'Mains libres requises pour manipuler outils d\'artisanat et élixirs.',
  },
  moine: {
    allowedArmors: 'Aucune armure physique',
    allowedShields: 'Aucun bouclier',
    note: 'Défense calculée grâce à la maîtrise corporelle et la Sagesse (+SAG en DEF).',
  },
};

export const RACIAL_ARMOR_NOTES: Record<string, string> = {
  halfelin: 'Morphologie petite : Ne peut porter aucune armure lourde ni manier d\'arme à 2 mains.',
  gnome: 'Morphologie petite : Armures adaptées à sa taille requises, pas d\'armes lourdes à 2 mains.',
  nain: 'Robuste : Ignore les malus de mouvement liés aux armures lourdes.',
  elfe: 'Agile : Privilégie le cuir souple et les cotillons elfiques légers.',
};

export const COC_STARTING_PACKAGES_BY_PROFIL: Record<string, StartingPackage> = {
  detective: {
    armes: [
      { n: 'Pistolet 9mm (Glock 19)', t: 'Arme à feu', dm: '1d8', crit: '20', por: '25 m', props: 'Chargeur 15 coups, arme de service' },
      { n: 'Matraque télescopique', t: 'Contact', dm: '1d6', crit: '20', por: '-', props: 'Contondante, dissimulable' },
    ],
    arm: 'Gilet pare-balles léger (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Gilet pare-balles léger', q: 1, desc: '+2 DEF sous vêtement', note: 'Équipé' },
      { n: 'Smartphone crypté', q: 1, desc: 'GPS, photo 4K, réseau sécurisé' },
      { n: 'Lampe torche LED tactique', q: 1, desc: '1200 lumens, étanche' },
      { n: 'Kit médico-légal / Empreintes', q: 1, desc: 'Poudre, lampes UV, prélèvements' },
      { n: 'Trousse de premiers secours', q: 1, desc: 'Garrot, compresses', isConsumable: true },
    ],
  },
  soldat: {
    armes: [
      { n: 'Fusil d’assaut (M4 / FAMAS)', t: 'Arme à feu', dm: '2d6', crit: '19-20', por: '80 m', props: 'Deux mains, rafale' },
      { n: 'Pistolet 9mm (Glock 19)', t: 'Arme à feu', dm: '1d8', crit: '20', por: '25 m', props: 'Arme secondaire' },
      { n: 'Couteau tactique', t: 'Contact', dm: '1d4', crit: '20', por: '-', props: 'Lame utilitaire' },
    ],
    arm: 'Gilet tactique Kevlar (+4 DEF)',
    bou: '',
    inventaire: [
      { n: 'Gilet tactique Kevlar', q: 1, desc: '+4 DEF balistique', note: 'Équipé' },
      { n: 'Radio tactique cryptée', q: 1, desc: 'Portée 5 km sans réseau' },
      { n: 'Pack Matériel d’Intervention', q: 1, desc: 'Menottes, lampe LED, gants tactiques' },
      { n: 'Trousse de premiers secours', q: 1, desc: 'Garrot et pansement hémostatique', isConsumable: true },
    ],
  },
  espion: {
    armes: [
      { n: 'Pistolet à silencieux', t: 'Arme à feu', dm: '1d6', crit: '19-20', por: '20 m', props: '-5 Perception pour entendre le tir' },
      { n: 'Couteau tactique', t: 'Contact', dm: '1d4', crit: '20', por: '-', props: 'Dissimulé' },
    ],
    arm: 'Veste en cuir renforcée (+1 DEF)',
    bou: '',
    inventaire: [
      { n: 'Faux papiers d’identité', q: 1, desc: 'Passeport et couverture complète' },
      { n: 'Kit de crochetage moderne', q: 1, desc: '+2 aux tests de Crochetage' },
      { n: 'Smartphone crypté', q: 1, desc: 'Messagerie chiffrée et traceur' },
      { n: 'Brouilleur RF portable', q: 1, desc: 'Rayon 15 m' },
    ],
  },
  journaliste: {
    armes: [
      { n: 'Bombe lacrymogène', t: 'Arme spéciale', dm: '0', crit: '-', por: '3 m', props: 'Aveugle 1d4 tours (CON diff 12 annule)' },
      { n: 'Taser de contact', t: 'Contact', dm: '1d4', crit: '20', por: '-', props: 'Non-létal, Étourdi 1 tour' },
    ],
    arm: '',
    bou: '',
    inventaire: [
      { n: 'Carte de presse & dictaphone', q: 1, desc: 'Accréditation et enregistreur longue durée' },
      { n: 'Smartphone crypté', q: 1, desc: 'Caméra HD et upload cloud' },
      { n: 'Ordinateur portable durci', q: 1, desc: 'Montage, base de données, contacts' },
      { n: 'Lampe torche LED tactique', q: 1, desc: '1200 lumens' },
    ],
  },
  medecin: {
    armes: [
      { n: 'Taser de contact', t: 'Contact', dm: '1d4', crit: '20', por: '-', props: 'Auto-défense non-létale' },
    ],
    arm: '',
    bou: '',
    inventaire: [
      { n: 'Mallette d’urgentiste complète', q: 1, desc: '+3 aux tests de Premiers Soins & Chirurgie', note: 'Équipé' },
      { n: 'Trousse de premiers secours', q: 2, desc: 'Garrots, perfusions, antibiotiques', isConsumable: true },
      { n: 'Smartphone crypté', q: 1, desc: 'Dossiers médicaux, lampe' },
      { n: 'Lampe frontale médicale', q: 1, desc: 'Mains libres' },
    ],
  },
  hacker: {
    armes: [
      { n: 'Taser de contact', t: 'Contact', dm: '1d4', crit: '20', por: '-', props: 'Non-létal' },
      { n: 'Couteau tactique', t: 'Contact', dm: '1d4', crit: '20', por: '-', props: 'Outil de terrain' },
    ],
    arm: 'Veste en cuir renforcée (+1 DEF)',
    bou: '',
    inventaire: [
      { n: 'Ordinateur portable durci', q: 1, desc: 'Suite Kali / intrusion réseau', note: 'Équipé' },
      { n: 'Drone de reconnaissance', q: 1, desc: 'Caméra HD + vision nocturne 300 m' },
      { n: 'Brouilleur RF portable', q: 1, desc: 'Rayon 15 m' },
      { n: 'Smartphone crypté', q: 1, desc: 'Accès VPN et clés NFC' },
    ],
  },
  bandit: {
    armes: [
      { n: 'Pistolet 9mm (Glock 19)', t: 'Arme à feu', dm: '1d8', crit: '20', por: '25 m', props: 'Semi-auto dissimulable' },
      { n: 'Pied-de-biche', t: 'Contact', dm: '1d6', crit: '20', por: '-', props: '+2 FOR pour forcer portes' },
      { n: 'Couteau tactique', t: 'Contact', dm: '1d4', crit: '20', por: '-', props: 'Discret' },
    ],
    arm: 'Veste en cuir renforcée (+1 DEF)',
    bou: '',
    inventaire: [
      { n: 'Kit de crochetage moderne', q: 1, desc: '+2 aux tests de Crochetage' },
      { n: 'Lampe torche LED tactique', q: 1, desc: '1200 lumens' },
      { n: 'Smartphone prépayé anonyme', q: 1, desc: 'Ligne jetable non traçable' },
      { n: 'Sac de sport discret', q: 1, desc: 'Transport de matériel' },
    ],
  },
  pilote: {
    armes: [
      { n: 'Revolver .357 Magnum', t: 'Arme à feu', dm: '1d10', crit: '20', por: '25 m', props: 'Barillet 6 coups, fiable' },
      { n: 'Matraque télescopique', t: 'Contact', dm: '1d6', crit: '20', por: '-' },
    ],
    arm: 'Veste en cuir renforcée (+1 DEF)',
    bou: '',
    inventaire: [
      { n: 'Gants de conduite & outils', q: 1, desc: 'Caisse à outils mécanique d’urgence' },
      { n: 'Radio tactique cryptée', q: 1, desc: 'Portée 5 km' },
      { n: 'Jumelles vision nocturne', q: 1, desc: 'Portée 150 m' },
      { n: 'Trousse de premiers secours', q: 1, desc: 'Secours routier', isConsumable: true },
    ],
  },
  occultiste: {
    armes: [
      { n: 'Dague rituelle / Couteau', t: 'Contact', dm: '1d4', crit: '20', por: '-', props: 'Gravée de symboles protecteurs' },
      { n: 'Pistolet 9mm (Glock 19)', t: 'Arme à feu', dm: '1d8', crit: '20', por: '25 m', props: 'Chargeur 15 coups' },
    ],
    arm: 'Veste en cuir renforcée (+1 DEF)',
    bou: '',
    inventaire: [
      { n: 'Grimoire & carnet ésotérique', q: 1, desc: 'Notes sur les rituels et entités' },
      { n: 'Sel consacré & bougies', q: 5, desc: 'Cercle de protection et bannissement', isConsumable: true },
      { n: 'Lampe torche LED tactique', q: 1, desc: 'Indispensable en sous-sols' },
      { n: 'Amulette protectrice', q: 1, desc: 'Symbole occulte personnel' },
    ],
  },
  erudit: {
    armes: [
      { n: 'Bombe lacrymogène', t: 'Arme spéciale', dm: '0', crit: '-', por: '3 m', props: 'Aveugle 1d4 tours' },
      { n: 'Couteau de poche', t: 'Contact', dm: '1d4', crit: '20', por: '-' },
    ],
    arm: '',
    bou: '',
    inventaire: [
      { n: 'Ordinateur portable durci', q: 1, desc: 'Archives historiques & scientifiques' },
      { n: 'Ouvrages de référence anciens', q: 2, desc: '+2 aux recherches documentaires' },
      { n: 'Kit médico-légal / Empreintes', q: 1, desc: 'Loupe UV, prélèvements' },
      { n: 'Smartphone crypté', q: 1, desc: 'Traducteur et bases universitaires' },
    ],
  },
};

export const COC_ARMOR_RESTRICTIONS_BY_PROFIL: Record<
  string,
  { allowedArmors: string; allowedShields: string; note: string }
> = {
  detective: {
    allowedArmors: 'Veste cuir (+1) ou Gilet léger dissimulé (+2 DEF)',
    allowedShields: 'Aucun bouclier en civil',
    note: 'Privilégie les protections dissimulables sous un manteau ou costume.',
  },
  soldat: {
    allowedArmors: 'Toutes protections balistiques (jusqu’au Gilet Kevlar +4 DEF)',
    allowedShields: 'Bouclier balistique autorisé (+3 DEF)',
    note: 'Formé au port prolongé des gilets tactiques et équipements d’assaut.',
  },
  espion: {
    allowedArmors: 'Tenue discrète ou Gilet léger (+2 DEF max)',
    allowedShields: 'Aucun bouclier',
    note: 'Toute armure lourde ou visible compromet l’infiltration et les couvertures.',
  },
  journaliste: {
    allowedArmors: 'Vêtements civils ou Gilet presse léger (+2 DEF max)',
    allowedShields: 'Aucun bouclier',
    note: 'Zone de conflit : peut revêtir un gilet pare-balles léger identifiable.',
  },
  medecin: {
    allowedArmors: 'Tenue médicale ou Veste renforcée (+1 DEF)',
    allowedShields: 'Aucun bouclier',
    note: 'A besoin de garder les mains libres et agiles pour les soins d’urgence.',
  },
  hacker: {
    allowedArmors: 'Tenue urbaine ou Veste cuir (+1 DEF)',
    allowedShields: 'Aucun bouclier',
    note: 'Mobilité et discrétion privilégiées pour travailler sur terminal ou drone.',
  },
  bandit: {
    allowedArmors: 'Veste cuir (+1 DEF) ou Gilet léger (+2 DEF)',
    allowedShields: 'Aucun bouclier',
    note: 'Les armures lourdes ralentissent les fuites et les acrobaties.',
  },
  pilote: {
    allowedArmors: 'Veste cuir renforcée (+1 DEF) ou Gilet léger (+2 DEF)',
    allowedShields: 'Aucun bouclier',
    note: 'Le cockpit et les cascades exigent une liberté totale de mouvement.',
  },
  occultiste: {
    allowedArmors: 'Veste cuir (+1 DEF) ou Gilet léger (+2 DEF)',
    allowedShields: 'Aucun bouclier',
    note: 'Mains et gestuelle libres recommandées pour les cercles et rituels.',
  },
  erudit: {
    allowedArmors: 'Tenue civile ou Veste renforcée (+1 DEF)',
    allowedShields: 'Aucun bouclier',
    note: 'Profil intellectuel peu entraîné au port d’équipements tactiques lourds.',
  },
};

export const HP_STARTING_PACKAGES_BY_PROFIL: Record<string, StartingPackage> = {
  'eleve-polyvalent': {
    armes: [
      { n: 'Baguette magique sur mesure', t: 'Focus magique', dm: '1d4', crit: '20', por: '15 m', props: 'Canalise les sortilèges de Poudlard' },
      { n: 'Sortilège de Stupéfixion (Stupéfix)', t: 'Sort offensif', dm: '1d6', crit: '20', por: '20 m', props: 'Assomme sur Critique' },
    ],
    arm: 'Robes de Poudlard (+0 DEF)',
    bou: '',
    inventaire: [
      { n: 'Robes scolaires de Poudlard (3 jeux)', q: 1, desc: 'Écusson de maison brodé', note: 'Portée' },
      { n: 'Chaudron en étain (taille 2)', q: 1, desc: 'Indispensable en cours de Potions' },
      { n: 'Lot de manuels de 1re année', q: 1, desc: 'Sortilèges, Métamorphose, Botanique, Potions' },
      { n: 'Plume à encre, parchemins & longue-vue en laiton', q: 1, desc: 'Nécessaire d’étude et d’astronomie' },
      { n: 'Potion Wiggenweld', q: 1, desc: 'Restaure 1d8 PV', isConsumable: true },
    ],
  },
  'eleve-duelliste': {
    armes: [
      { n: 'Baguette de duel nerveuse', t: 'Focus magique', dm: '1d6', crit: '19-20', por: '20 m', props: 'Réactive en duel' },
      { n: 'Batte de Batteur / Malice aérienne', t: 'Contact', dm: '1d6', crit: '20', por: '-', props: 'Utilisée sur balai' },
    ],
    arm: 'Tenue de Quidditch renforcée (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Tenue de Quidditch renforcée', q: 1, desc: '+2 DEF, protège-bras en cuir', note: 'Équipée' },
      { n: 'Balai de vol (Comète 260)', q: 1, desc: 'Vitesse de vol rapide sur terrain', note: 'Remise à balais' },
      { n: 'Kit d’entretien de balai', q: 1, desc: 'Cire pour manche et ciseaux à brindilles' },
      { n: 'Potion Wiggenweld', q: 1, desc: 'Restaure 1d8 PV', isConsumable: true },
    ],
  },
  'eleve-erudit': {
    armes: [
      { n: 'Baguette d’étude précise', t: 'Focus magique', dm: '1d4', crit: '20', por: '15 m', props: '+1 aux tests de Métamorphose et Runes' },
    ],
    arm: 'Robe de laboratoire & gants dragon (+1 DEF)',
    bou: '',
    inventaire: [
      { n: 'Gants en peau de dragon', q: 1, desc: '+1 DEF, protège des brûlures et plantes', note: 'Équipés' },
      { n: 'Balance en laiton & jeu de fioles en cristal', q: 1, desc: 'Dosage précis des potions' },
      { n: 'Chaudron en cuivre & dictionnaire de Runes', q: 1, desc: '+2 en Arithmancie et Runes anciennes' },
      { n: 'Antidote aux poisons courants', q: 1, desc: 'Neutralise toxines mineures', isConsumable: true },
    ],
  },
  auror: {
    armes: [
      { n: 'Baguette de combat d’Auror', t: 'Focus magique', dm: '1d8', crit: '19-20', por: '25 m', props: 'Sortilèges de duel & contre-sorts' },
      { n: 'Dague en argent (anti-créatures)', t: 'Contact', dm: '1d4+1', crit: '19-20', por: '-', props: 'Efficace contre lycanthropes' },
    ],
    arm: 'Manteau d’Auror enchanté (+3 DEF)',
    bou: '',
    inventaire: [
      { n: 'Manteau d’Auror enchanté', q: 1, desc: '+3 DEF contre sortilèges et chocs', note: 'Équipé' },
      { n: 'Scrutoscope de poche', q: 1, desc: 'Siffle et s’illumine si quelqu’un dissimule une menace' },
      { n: 'Poudre de Cheminette (3 doses)', q: 3, desc: 'Voyage rapide entre cheminées', isConsumable: true },
      { n: 'Menottes anti-Transplanage', q: 1, desc: 'Entrave les mages noirs' },
    ],
  },
  medicomage: {
    armes: [
      { n: 'Baguette de Sainte-Mangouste', t: 'Focus magique', dm: '1d4', crit: '20', por: '15 m', props: '+2 aux tests de soins magiques' },
    ],
    arm: 'Blouse de Médicomage enchantée (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Blouse de Médicomage', q: 1, desc: '+2 DEF, résistante aux éclaboussures acides', note: 'Équipée' },
      { n: 'Trousse de Sainte-Mangouste', q: 1, desc: 'Essence de dictame, pansements auto-serrants' },
      { n: 'Potion Wiggenweld', q: 2, desc: 'Restaure 1d8 PV', isConsumable: true },
      { n: 'Bézoard', q: 1, desc: 'Antidote universel contre la plupart des poisons', isConsumable: true },
    ],
  },
  professeur: {
    armes: [
      { n: 'Baguette magistrale', t: 'Focus magique', dm: '1d6+1', crit: '19-20', por: '25 m', props: 'Canalisateur de sortilèges avancés' },
    ],
    arm: 'Robe de Professeur enchantée (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Robe de Professeur', q: 1, desc: '+2 DEF, tissée de runes protectrices', note: 'Équipée' },
      { n: 'Passe-partout du château & carte des couloirs', q: 1, desc: 'Accès aux salles de classe et réserves' },
      { n: 'Grimoires de référence & craie enchantée', q: 1, desc: 'Matériel pédagogique' },
      { n: 'Poudre de Cheminette', q: 2, desc: 'Réseau des cheminées', isConsumable: true },
    ],
  },
  magizoologiste: {
    armes: [
      { n: 'Baguette naturaliste', t: 'Focus magique', dm: '1d6', crit: '20', por: '20 m', props: 'Sortilèges d’entrave et apaisement' },
    ],
    arm: 'Manteau de cuir & gants en peau de dragon (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Valise Magizoologique (Extension)', q: 1, desc: 'Habitats miniatures intégrés pour créatures fantastiques', note: 'Indispensable' },
      { n: 'Manteau de cuir & gants en peau de dragon', q: 1, desc: '+2 DEF, résistant aux griffes et feu mineur', note: 'Équipé' },
      { n: 'Carnet d’observation « Vie et Habitat »', q: 1, desc: '+2 aux tests d’identification de créatures' },
      { n: 'Viande séchée & baies apaisantes', q: 4, desc: 'Appâts pour créatures', isConsumable: true },
    ],
  },
  'langue-de-plomb': {
    armes: [
      { n: 'Baguette du Département des Mystères', t: 'Focus magique', dm: '1d6', crit: '19-20', por: '20 m', props: 'Silence incantatoire favorisé' },
    ],
    arm: 'Robe sombre des Mystères (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Robe sombre des Mystères', q: 1, desc: '+2 DEF, protège contre les altérations psychiques', note: 'Équipée' },
      { n: 'Sablier arcanique chiffré', q: 1, desc: 'Mesure les distorsions temporelles' },
      { n: 'Laissez-passer niveau 9', q: 1, desc: 'Accès aux salles des prophéties et du temps' },
      { n: 'Fiole de poussière d’oubli', q: 2, desc: 'Brouille les pistes', isConsumable: true },
    ],
  },
  'briseur-de-sorts': {
    armes: [
      { n: 'Baguette d’expédition renforcée', t: 'Focus magique', dm: '1d6', crit: '19-20', por: '20 m', props: '+2 pour dissiper runes et pièges' },
      { n: 'Dague de gobelin en acier forgé', t: 'Contact', dm: '1d6', crit: '19-20', por: '-', props: 'Imprégnée de ce qu’elle absorbe' },
    ],
    arm: 'Veste de cuir runique de Gringotts (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Veste de cuir runique', q: 1, desc: '+2 DEF, protège contre pièges anciens', note: 'Équipée' },
      { n: 'Détecteur de malédictions & crochet d’argent', q: 1, desc: 'Repère les enchantements dissimulés' },
      { n: 'Sacoche en peau de Murlap', q: 1, desc: 'Résiste à l’eau et au feu' },
      { n: 'Tentacules de Murlap marinés', q: 2, desc: 'Soigne les morsures et malédictions légères', isConsumable: true },
    ],
  },
  'joueur-quidditch': {
    armes: [
      { n: 'Baguette légère d’athlète', t: 'Focus magique', dm: '1d6', crit: '20', por: '20 m', props: 'Maniable à une main en vol' },
      { n: 'Batte de Batteur pro', t: 'Contact', dm: '1d8', crit: '20', por: '-', props: 'Renvoie Cognards et projectiles' },
    ],
    arm: 'Armure souple de Quidditch pro (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Balai de compétition (Nimbo 2001 / Éclair)', q: 1, desc: 'Vitesse et agilité aérienne de ligue pro', note: 'Équipé' },
      { n: 'Armure souple de Quidditch', q: 1, desc: '+2 DEF', note: 'Portée' },
      { n: 'Lunettes de vol anti-pluie', q: 1, desc: 'Vision claire par temps d’orage' },
      { n: 'Potion tonique des sportifs', q: 2, desc: 'Dissipe la fatigue', isConsumable: true },
    ],
  },
  'fonctionnaire-ministere': {
    armes: [
      { n: 'Baguette diplomatique', t: 'Focus magique', dm: '1d4', crit: '20', por: '15 m', props: '+2 aux sortilèges d’oubli et persuasion' },
    ],
    arm: 'Costume sorcier enchanté (+1 DEF)',
    bou: '',
    inventaire: [
      { n: 'Laissez-passer officiel du Ministère', q: 1, desc: 'Autorité auprès des services magiques et moldus' },
      { n: 'Plume à autocitation & bloc-notes officiel', q: 1, desc: 'Rédige rapports et procès-verbaux' },
      { n: 'Poudre de Cheminette (3 doses)', q: 3, desc: 'Déplacements officiels', isConsumable: true },
      { n: 'Portoloin d’urgence (usage unique)', q: 1, desc: 'Téléportation planifiée', isConsumable: true },
    ],
  },
  'marchand-alchimiste': {
    armes: [
      { n: 'Baguette d’artisan polyvalente', t: 'Focus magique', dm: '1d4', crit: '20', por: '15 m', props: 'Idéale pour l’alchimie et l’enchantement' },
    ],
    arm: 'Tablier en peau de dragon (+1 DEF)',
    bou: '',
    inventaire: [
      { n: 'Établi alchimique portable & chaudron pliable', q: 1, desc: 'Prépare potions et farces sur la route' },
      { n: 'Poudre d’Obscurité instantanée du Pérou', q: 2, desc: 'Écran de fumée opaque 3 tours', isConsumable: true },
      { n: 'Leurres explosifs & Billes puantes', q: 3, desc: 'Diversion instantanée', isConsumable: true },
      { n: 'Registre de Gringotts (30 Gallions)', q: 1, desc: 'Fonds commerciaux' },
    ],
  },
  'mage-noir': {
    armes: [
      { n: 'Baguette d’if / sureau sombre', t: 'Focus magique', dm: '1d8', crit: '19-20', por: '25 m', props: 'Amplifie les sortilèges offensifs et malédictions' },
      { n: 'Dague d’obsidienne maudite', t: 'Contact', dm: '1d6', crit: '19-20', por: '-', props: 'Blessures difficiles à guérir' },
    ],
    arm: 'Cape d’ombre tissée (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Cape d’ombre tissée', q: 1, desc: '+2 DEF, +2 Discrétion nocturne', note: 'Équipée' },
      { n: 'Main de la Gloire', q: 1, desc: 'Bougie qui n’éclaire que celui qui la porte' },
      { n: 'Fiole de poison nocturne', q: 2, desc: 'Enduit arme ou boisson', isConsumable: true },
      { n: 'Poudre d’Obscurité du Pérou', q: 1, desc: 'Fuite rapide', isConsumable: true },
    ],
  },
  'agent-macusa': {
    armes: [
      { n: 'Baguette enregistrée du MACUSA', t: 'Focus magique', dm: '1d8', crit: '19-20', por: '25 m', props: 'Sortilèges de duel & arrestation' },
      { n: 'Matraque de détective dissimulée', t: 'Contact', dm: '1d6', crit: '20', por: '-', props: 'Combat rapproché non-létal' },
    ],
    arm: 'Manteau long renforcé du MACUSA (+2 DEF)',
    bou: '',
    inventaire: [
      { n: 'Badge & Permis de Baguette du MACUSA', q: 1, desc: 'Accréditation fédérale américaine' },
      { n: 'Manteau long des années 20 enchanté', q: 1, desc: '+2 DEF', note: 'Équipé' },
      { n: 'Poudre de voyage transatlantique', q: 2, desc: 'Liaisons New York / Paris / Londres', isConsumable: true },
      { n: 'Venin de Démonzémerveille dilué (1 dose)', q: 1, desc: 'Efface les souvenirs traumatiques', isConsumable: true },
    ],
  },
  'gardien-reserve': {
    armes: [
      { n: 'Baguette en bois de frêne renforcée', t: 'Focus magique', dm: '1d6', crit: '20', por: '20 m', props: 'Résiste à la chaleur et aux chocs' },
      { n: 'Épieu à dragon / Harpon enchanté', t: 'Contact', dm: '1d10', crit: '20', por: '3 m', props: 'Repousse les créatures colossales' },
    ],
    arm: 'Armure en peau de dragon ignifugée (+3 DEF)',
    bou: '',
    inventaire: [
      { n: 'Armure en peau de dragon ignifugée', q: 1, desc: '+3 DEF, résistance au feu des dragons', note: 'Équipée' },
      { n: 'Valise de soin & chaîne enchantée', q: 1, desc: 'Pour soigner ou contenir bêtes blessées' },
      { n: 'Onguent anti-brûlures de dragon', q: 2, desc: 'Soigne 1d8 PV après flammes', isConsumable: true },
      { n: 'Viande crue & phéromones d’Éruptif', q: 2, desc: 'Capture pacifique', isConsumable: true },
    ],
  },
};

export const HP_ARMOR_RESTRICTIONS_BY_PROFIL: Record<
  string,
  { allowedArmors: string; allowedShields: string; note: string }
> = {
  'eleve-polyvalent': { allowedArmors: 'Robes de Poudlard ou Cape enchantée (+1 DEF max)', allowedShields: 'Aucun', note: 'Les élèves privilégient la souplesse de mouvement pour les gestes de baguette.' },
  'eleve-duelliste': { allowedArmors: 'Tenue de Quidditch ou Cape de duel (+2 DEF max)', allowedShields: 'Aucun', note: 'Protège contre les Cognards et chutes de balai.' },
  'eleve-erudit': { allowedArmors: 'Robe de laboratoire & gants peau de dragon (+1 DEF)', allowedShields: 'Aucun', note: 'Protection alchimique contre vapeurs et morsures de plantes.' },
  auror: { allowedArmors: 'Manteau d’Auror enchanté (+3 DEF max)', allowedShields: 'Aucun (Protego remplace le bouclier)', note: 'Tissé de sortilèges boucliers permanents.' },
  medicomage: { allowedArmors: 'Blouse enchantée de Sainte-Mangouste (+2 DEF)', allowedShields: 'Aucun', note: 'Mains libres pour soins d’urgence et décoctions.' },
  professeur: { allowedArmors: 'Robe magistrale enchantée (+2 DEF)', allowedShields: 'Aucun', note: 'Tenue sobre de Poudlard renforcée par sortilèges.' },
  magizoologiste: { allowedArmors: 'Manteau cuir & gants peau de dragon (+2 DEF)', allowedShields: 'Aucun', note: 'Résiste aux morsures, venins et intempéries.' },
  'langue-de-plomb': { allowedArmors: 'Robe des Mystères (+2 DEF)', allowedShields: 'Aucun', note: 'Isolée contre les chocs magiques et psychiques.' },
  'briseur-de-sorts': { allowedArmors: 'Veste runique de Gringotts (+2 DEF)', allowedShields: 'Aucun', note: 'Légère pour escalader tombeaux et caveaux.' },
  'joueur-quidditch': { allowedArmors: 'Armure souple de Quidditch (+2 DEF)', allowedShields: 'Aucun', note: 'Poids minimal indispensable pour le vol.' },
  'fonctionnaire-ministere': { allowedArmors: 'Costume sorcier enchanté (+1 DEF)', allowedShields: 'Aucun', note: 'Tenue de ville discrète au milieu des Moldus.' },
  'marchand-alchimiste': { allowedArmors: 'Tablier peau de dragon (+1 DEF)', allowedShields: 'Aucun', note: 'Protège des explosions de chaudron.' },
  'mage-noir': { allowedArmors: 'Cape d’ombre tissée (+2 DEF)', allowedShields: 'Aucun', note: 'Dissimule le sorcier dans la pénombre.' },
  'agent-macusa': { allowedArmors: 'Manteau long du MACUSA (+2 DEF)', allowedShields: 'Aucun', note: 'Tenue années 20 dissimulant les charmes défensifs.' },
  'gardien-reserve': { allowedArmors: 'Armure en peau de dragon ignifugée (+3 DEF)', allowedShields: 'Bouclier ignifugé (+1 DEF)', note: 'Conçue pour encaisser flammes et charges de dragons.' },
};

function normalizeSystemArg(sysOrIsCoc: GameSystem | boolean): GameSystem {
  if (typeof sysOrIsCoc === 'boolean') return sysOrIsCoc ? 'coc' : 'cof';
  return sysOrIsCoc;
}

export function getStartingPackageForProfil(profilId: string, sysOrIsCoc: GameSystem | boolean): StartingPackage {
  const sys = normalizeSystemArg(sysOrIsCoc);
  if (sys === 'hp') {
    return HP_STARTING_PACKAGES_BY_PROFIL[profilId] || HP_STARTING_PACKAGES_BY_PROFIL['eleve-polyvalent'];
  }
  if (sys === 'coc') {
    return COC_STARTING_PACKAGES_BY_PROFIL[profilId] || COC_STARTING_PACKAGES_BY_PROFIL.detective;
  }
  return STARTING_PACKAGES_BY_PROFIL[profilId] || STARTING_PACKAGES_BY_PROFIL.barbare;
}

export function getArmorRestrictionForProfil(
  profilId: string,
  sysOrIsCoc: GameSystem | boolean
): { allowedArmors: string; allowedShields: string; note: string } {
  const sys = normalizeSystemArg(sysOrIsCoc);
  const map =
    sys === 'hp'
      ? HP_ARMOR_RESTRICTIONS_BY_PROFIL
      : sys === 'coc'
      ? COC_ARMOR_RESTRICTIONS_BY_PROFIL
      : ARMOR_RESTRICTIONS_BY_PROFIL;
  return (
    map[profilId] || {
      allowedArmors: 'Protections selon profil',
      allowedShields: 'Selon profil',
      note: 'Consultez la fiche du profil.',
    }
  );
}

