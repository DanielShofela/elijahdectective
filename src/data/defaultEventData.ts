import type { QuestionWithSolution, QuizEvent } from '../types/quiz';

export const DEFAULT_EVENT_ID = 'bible-detective-week-jour-7';

export const DEFAULT_HERO_POSTER_URL =
  '/assets/aistudio/bible_detective_poster_web.jpg';

export const DEFAULT_EVENT: QuizEvent = {
  id: DEFAULT_EVENT_ID,
  isPublished: true,
  eventName: 'BIBLE DETECTIVE WEEK — JOUR 7 : GRAND QUIZ RÉCAPITULATIF',
  programTitleFr: 'LA SEMAINE DES DÉTECTIVES BIBLIQUES',
  programTitleEn: 'BIBLE DETECTIVE WEEK',
  titleFr: 'GRAND QUIZ RÉCAPITULATIF',
  titleEn: 'GRAND RECAP QUIZ',
  subtitleFr: 'Jour 7 · Communauté des Jeunes — Elijah Baptist Church',
  subtitleEn: 'Day 7 · Youth Fellowship — Elijah Baptist Church',
  taglineFr: 'Six personnages, une semaine de découvertes. As-tu tout retenu ?',
  taglineEn: 'Six characters, one week of discoveries. Did you remember everything?',
  descriptionFr:
    'Tout au long de la semaine, nous avons suivi les indices de six grands témoins des Écritures : Moïse, Ruth, David, Daniel, Esther et Paul. Ce défi final rassemble dix énigmes bibliques chronométrées pour tester ton discernement, ta mémoire des textes et ta fidélité aux détails.',
  descriptionEn:
    'Throughout the week, we followed clues from six remarkable witnesses of Scripture: Moses, Ruth, David, Daniel, Esther, and Paul. This final challenge brings together ten timed biblical mysteries to test your discernment, recall, and attention to detail.',
  confirmationMessageFr:
    'Ta participation a bien été enregistrée pour le classement de Bible Detective Week — Jour 7. Merci d’avoir relevé le défi avec la jeunesse d’Elijah Baptist Church !',
  confirmationMessageEn:
    'Your participation has been officially recorded for the Bible Detective Week — Day 7 standings. Thank you for taking on the challenge with Elijah Baptist Church Youth!',
  primaryColor: '#B50912',
  secondaryColor: '#4A3025',
  darkBgColor: '#281A15',
  goldColor: '#D6A354',
  ivoryColor: '#F3E9D9',
  churchLogoUrl: '',
  programLogoUrl: '',
  backgroundImageUrl: '',
  heroPosterUrl: DEFAULT_HERO_POSTER_URL,
  openAt: '',
  closeAt: '2026-12-09T23:59',
  closeOnEndDate: true,
  registrationsOpen: true,
  quizActive: true,
  maxAttemptsPerName: 1,
  immediateCorrections: true,
  publishCorrections: true,
  leaderboardPublic: true,
  leaderboardUnlocked: false,
  leaderboardShowPerformance: true,
  leaderboardShowNames: false,
  leaderboardShowPhotos: false,
  leaderboardShowScores: true,
  leaderboardShowTimes: true,
  timerEnabled: true,
  timerMode: 'total',
  timerDurationSeconds: 420,
  autoAdvanceSeconds: 0,
  questionCount: 10,
  totalPossiblePoints: 120,
};

export const DEFAULT_QUESTIONS: QuestionWithSolution[] = [
  {
    id: 'bdw-q01',
    eventId: DEFAULT_EVENT_ID,
    order: 1,
    published: true,
    characterTag: 'Moïse · Jour 1',
    questionFr:
      'Quel signe précis Dieu a-t-il donné à Moïse au buisson ardent pour prouver qu’Il l’envoyait vraiment auprès des Israélites ?',
    questionEn:
      'Which specific sign did God give Moses at the burning bush to prove He was truly sending him to the Israelites?',
    optionsFr: [
      'Sa verge changée en serpent puis redevenue verge',
      'Une pluie de feu descendant sur le mont Sinaï',
      'La séparation immédiate des eaux du Jourdain',
      'Un rouleau d’or gravé de dix commandements',
    ],
    optionsEn: [
      'His staff turning into a snake and back into a staff',
      'A rain of fire falling upon Mount Sinai',
      'The immediate parting of the Jordan River waters',
      'A golden scroll engraved with ten commandments',
    ],
    points: 10,
    correctIndex: 0,
    explanationFr:
      'À Horeb, l’Éternel demanda à Moïse de jeter sa verge à terre ; elle devint un serpent, puis redevint une verge lorsqu’il le saisit par la queue.',
    explanationEn:
      'At Horeb, the Lord told Moses to throw his staff on the ground; it became a snake and turned back into a staff when he grasped its tail.',
    reference: 'Exode 4:1-5',
  },
  {
    id: 'bdw-q02',
    eventId: DEFAULT_EVENT_ID,
    order: 2,
    published: true,
    characterTag: 'Moïse · Jour 1',
    questionFr:
      'Qui soutenait les mains de Moïse sur le sommet de la colline pendant la bataille d’Israël contre Amalek à Rephidim ?',
    questionEn:
      'Who held up Moses’ hands on top of the hill during Israel’s battle against Amalek at Rephidim?',
    optionsFr: [
      'Josué et Caleb',
      'Aaron et Hur',
      'Jéthro et Éliézer',
      'Miriam et Phinées',
    ],
    optionsEn: [
      'Joshua and Caleb',
      'Aaron and Hur',
      'Jethro and Eliezer',
      'Miriam and Phinehas',
    ],
    points: 10,
    correctIndex: 1,
    explanationFr:
      'Lorsque les mains de Moïse s’alourdissaient, Aaron et Hur prirent une pierre pour qu’il s’assoie et soutinrent ses mains, l’un d’un côté, l’autre de l’autre, jusqu’au coucher du soleil.',
    explanationEn:
      'When Moses’ hands grew heavy, Aaron and Hur placed a stone under him and held up his hands, one on each side, until sunset.',
    reference: 'Exode 17:10-12',
  },
  {
    id: 'bdw-q03',
    eventId: DEFAULT_EVENT_ID,
    order: 3,
    published: true,
    characterTag: 'Ruth · Jour 2',
    questionFr:
      'Dans le champ de qui Ruth la Moabite s’est-elle rendue à Bethléhem pour glaner des épis après son retour avec Naomi ?',
    questionEn:
      'In whose field did Ruth the Moabite go to glean grain in Bethlehem after returning with Naomi?',
    optionsFr: [
      'Obed, le juge de Juda',
      'Boaz, parent proche d’Élimélec',
      'Isaï, le père de David',
      'Machlon, l’ancien de la porte',
    ],
    optionsEn: [
      'Obed, the judge of Judah',
      'Boaz, a close relative of Elimelech',
      'Jesse, the father of David',
      'Mahlon, the elder at the gate',
    ],
    points: 10,
    correctIndex: 1,
    explanationFr:
      'Sans le savoir au départ, Ruth arriva sur la parcelle appartenant à Boaz, homme riche et intègre de la famille d’Élimélec, qui lui accorda protection et abondance.',
    explanationEn:
      'Without knowing it at first, Ruth came upon the field belonging to Boaz, a worthy relative of Elimelech who showed her kindness and protection.',
    reference: 'Ruth 2:1-8',
  },
  {
    id: 'bdw-q04',
    eventId: DEFAULT_EVENT_ID,
    order: 4,
    published: true,
    characterTag: 'David · Jour 3',
    questionFr:
      'Combien de pierres polies David a-t-il choisies dans le torrent avant d’affronter Goliath dans la vallée des Térébinthes ?',
    questionEn:
      'How many smooth stones did David pick from the stream before facing Goliath in the Valley of Elah?',
    optionsFr: [
      'Trois pierres polies',
      'Cinq pierres polies',
      'Sept pierres polies',
      'Douze pierres polies',
    ],
    optionsEn: [
      'Three smooth stones',
      'Five smooth stones',
      'Seven smooth stones',
      'Twelve smooth stones',
    ],
    points: 10,
    correctIndex: 1,
    explanationFr:
      'David choisit dans le torrent cinq pierres polies qu’il mit dans sa gibecière de berger, même s’il n’eut besoin que d’une seule fronde avec la foi en l’Éternel.',
    explanationEn:
      'David chose five smooth stones from the stream and placed them in his shepherd’s pouch, though a single stone struck Goliath down.',
    reference: '1 Samuel 17:40',
  },
  {
    id: 'bdw-q05',
    eventId: DEFAULT_EVENT_ID,
    order: 5,
    published: true,
    characterTag: 'David · Jour 3',
    questionFr:
      'Quelle attitude remarquable David a-t-il choisie dans la caverne d’En-Guédi lorsque le roi Saül était sans défense devant lui ?',
    questionEn:
      'What remarkable choice did David make in the cave of En Gedi when King Saul was defenseless right in front of him?',
    optionsFr: [
      'Il coupa seulement un pan du manteau de Saül et épargna sa vie',
      'Il le fit prisonnier jusqu’à son couronnement à Hébron',
      'Il s’empara de sa couronne d’or et s’enfuit vers Gath',
      'Il demanda à Joab de proclamer immédiatement la révolte',
    ],
    optionsEn: [
      'He only cut off a corner of Saul’s robe and spared his life',
      'He took him prisoner until his coronation at Hebron',
      'He seized his golden crown and fled to Gath',
      'He ordered Joab to proclaim an immediate rebellion',
    ],
    points: 10,
    correctIndex: 0,
    explanationFr:
      'Malgré les encouragements de ses hommes, David refusa de porter la main sur l’oint de l’Éternel et ressentit même du remords d’avoir coupé le pan du manteau royal.',
    explanationEn:
      'Despite his men urging him on, David refused to harm the Lord’s anointed and felt conscience-stricken even for cutting the corner of Saul’s robe.',
    reference: '1 Samuel 24:4-7',
  },
  {
    id: 'bdw-q06',
    eventId: DEFAULT_EVENT_ID,
    order: 6,
    published: true,
    characterTag: 'Daniel · Jour 4',
    questionFr:
      'À quelle fréquence Daniel priait-il à genoux devant ses fenêtres ouvertes en direction de Jérusalem malgré le décret du roi Darius ?',
    questionEn:
      'How often did Daniel kneel and pray by his open windows facing Jerusalem despite King Darius’s decree?',
    optionsFr: [
      'Une fois par semaine, le jour du sabbat',
      'Deux fois par jour, à l’aube et à minuit',
      'Trois fois par jour, comme il le faisait auparavant',
      'Uniquement lors de la fête des Pains sans levain',
    ],
    optionsEn: [
      'Once a week, on the Sabbath day',
      'Twice a day, at dawn and at midnight',
      'Three times a day, just as he had done before',
      'Only during the Feast of Unleavened Bread',
    ],
    points: 10,
    correctIndex: 2,
    explanationFr:
      'Dès que Daniel sut que le décret était écrit, il entra dans sa maison et, trois fois par jour, se mit à genoux pour prier et louer son Dieu comme à l’accoutumée.',
    explanationEn:
      'When Daniel learned the decree was signed, he went home and knelt down three times a day to pray and give thanks to God, just as he had always done.',
    reference: 'Daniel 6:10',
  },
  {
    id: 'bdw-q07',
    eventId: DEFAULT_EVENT_ID,
    order: 7,
    published: true,
    characterTag: 'Esther · Jour 5',
    questionFr:
      'Quel jeûne Esther a-t-elle demandé à Mardochée et aux Juifs de Suse d’observer avant qu’elle ne se présente devant le roi Assuérus ?',
    questionEn:
      'What fast did Esther ask Mordecai and the Jews in Susa to observe before she approached King Xerxes?',
    optionsFr: [
      'Un jeûne partiel de légumes pendant dix jours',
      'Trois jours sans manger ni boire, nuit et jour',
      'Quarante jours de silence au parvis intérieur',
      'Sept jours de prière sans pain ni huile',
    ],
    optionsEn: [
      'A partial fast of vegetables for ten days',
      'Three days without eating or drinking, night or day',
      'Forty days of silence in the inner court',
      'Seven days of prayer without bread or oil',
    ],
    points: 15,
    correctIndex: 1,
    explanationFr:
      'Esther répondit à Mardochée : « Jeûnez pour moi, sans manger ni boire pendant trois jours, ni la nuit ni le jour », puis déclara : « Si je dois périr, je périrai ! »',
    explanationEn:
      'Esther told Mordecai, “Do not eat or drink for three days, night or day,” and resolved, “If I perish, I perish.”',
    reference: 'Esther 4:15-16',
  },
  {
    id: 'bdw-q08',
    eventId: DEFAULT_EVENT_ID,
    order: 8,
    published: true,
    characterTag: 'Paul · Jour 6',
    questionFr:
      'Dans quelle ville Paul et Silas chantaient-ils des louanges vers minuit lorsqu’un grand tremblement de terre ouvrit toutes les portes de la prison ?',
    questionEn:
      'In which city were Paul and Silas singing hymns at midnight when a great earthquake shook open all the prison doors?',
    optionsFr: [
      'Corinthe',
      'Éphèse',
      'Philippes',
      'Thessalonique',
    ],
    optionsEn: [
      'Corinth',
      'Ephesus',
      'Philippi',
      'Thessalonica',
    ],
    points: 15,
    correctIndex: 2,
    explanationFr:
      'Emprisonnés à Philippes avec les pieds dans les ceps, Paul et Silas priaient et chantaient les louanges de Dieu ; le geôlier et toute sa famille crurent cette nuit-là.',
    explanationEn:
      'Imprisoned in Philippi with their feet fastened in stocks, Paul and Silas prayed and sang hymns; the jailer and his entire household believed that night.',
    reference: 'Actes 16:22-34',
  },
  {
    id: 'bdw-q09',
    eventId: DEFAULT_EVENT_ID,
    order: 9,
    published: true,
    characterTag: 'Esther & Ruth · Synthèse',
    questionFr:
      'Quel point commun relie directement l’histoire de Ruth la Moabite et celle de la reine Esther dans l’histoire du salut ?',
    questionEn:
      'Which key theme directly connects the story of Ruth the Moabite and Queen Esther in Scripture?',
    optionsFr: [
      'Toutes deux ont reçu la mission de bâtir le second temple',
      'Leurs actes de fidélité et de courage ont préservé la lignée et le peuple de Dieu au moment décisif',
      'Elles étaient toutes deux sœurs de prophètes en Samarie',
      'Elles ont rédigé ensemble les psaumes de la montée',
    ],
    optionsEn: [
      'Both were commissioned to rebuild the second temple',
      'Their faithful courage preserved God’s people and covenant line at a decisive moment',
      'Both were sisters of prophets serving in Samaria',
      'Together they authored the Songs of Ascents',
    ],
    points: 15,
    correctIndex: 1,
    explanationFr:
      'Ruth devint l’arrière-grand-mère de David (lignée du Messie), et Esther fut placée « pour un temps comme celui-ci » afin de sauver tout Israël de l’extermination.',
    explanationEn:
      'Ruth became King David’s great-grandmother in the Messianic lineage, and Esther was positioned “for such a time as this” to save Israel from destruction.',
    reference: 'Ruth 4:17 · Esther 4:14',
  },
  {
    id: 'bdw-q10',
    eventId: DEFAULT_EVENT_ID,
    order: 10,
    published: true,
    characterTag: 'Grand Récapitulatif · Jour 7',
    questionFr:
      'En regroupant les 6 détectives de la semaine (Moïse, Ruth, David, Daniel, Esther, Paul), quel duo a dû faire face à un complot impérial en exil perse ou babylonien ?',
    questionEn:
      'Looking across all 6 characters of the week (Moses, Ruth, David, Daniel, Esther, Paul), which pair stood firm against an imperial plot during Persian or Babylonian exile?',
    optionsFr: [
      'Moïse et Paul',
      'Daniel et Esther',
      'Ruth et David',
      'Moïse et Ruth',
    ],
    optionsEn: [
      'Moses and Paul',
      'Daniel and Esther',
      'Ruth and David',
      'Moses and Ruth',
    ],
    points: 15,
    correctIndex: 1,
    explanationFr:
      'Daniel servit sous les empires babylonien et médo-perse (fosse aux lions), et Esther vécut à Suse dans l’empire perse (complot d’Haman). Tous deux témoignèrent d’une foi inébranlable.',
    explanationEn:
      'Daniel served in Babylon and Medo-Persia (the lions’ den), while Esther lived in Susa in the Persian Empire (Haman’s plot). Both stood firm with unwavering faith.',
    reference: 'Daniel 6 · Esther 3-7',
  },
];
