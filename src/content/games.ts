/** Game content written for this project (A1–B1). */

/** Sentence building: words in the right order (first item = correct sentence). */
export const SENTENCES: { level: 'A1' | 'A2' | 'B1'; words: string[]; fr: string }[] = [
  { level: 'A1', words: ['Ich', 'wohne', 'in', 'Yaoundé', '.'], fr: "J'habite à Yaoundé." },
  { level: 'A1', words: ['Heute', 'lerne', 'ich', 'Deutsch', '.'], fr: "Aujourd'hui, j'apprends l'allemand." },
  { level: 'A1', words: ['Wo', 'wohnst', 'du', '?'], fr: 'Où habites-tu ?' },
  { level: 'A1', words: ['Mein', 'Bruder', 'spielt', 'gern', 'Fußball', '.'], fr: 'Mon frère aime jouer au football.' },
  { level: 'A1', words: ['Am', 'Samstag', 'gehe', 'ich', 'auf', 'den', 'Markt', '.'], fr: 'Samedi, je vais au marché.' },
  { level: 'A1', words: ['Trinkst', 'du', 'gern', 'Kaffee', '?'], fr: 'Tu aimes le café ?' },
  { level: 'A2', words: ['Ich', 'bin', 'gestern', 'nach', 'Douala', 'gefahren', '.'], fr: 'Hier, je suis allé à Douala.' },
  { level: 'A2', words: ['Wir', 'haben', 'zusammen', 'Ndolé', 'gekocht', '.'], fr: 'Nous avons cuisiné du ndolé ensemble.' },
  { level: 'A2', words: ['Ich', 'lerne', 'Deutsch', ',', 'weil', 'ich', 'in', 'Berlin', 'studieren', 'möchte', '.'], fr: "J'apprends l'allemand parce que je veux étudier à Berlin." },
  { level: 'A2', words: ['Kannst', 'du', 'mir', 'bitte', 'helfen', '?'], fr: "Peux-tu m'aider, s'il te plaît ?" },
  { level: 'A2', words: ['Ich', 'glaube', ',', 'dass', 'der', 'Kurs', 'morgen', 'beginnt', '.'], fr: 'Je crois que le cours commence demain.' },
  { level: 'B1', words: ['Wenn', 'ich', 'Zeit', 'habe', ',', 'lese', 'ich', 'Zeitung', '.'], fr: "Quand j'ai le temps, je lis le journal." },
  { level: 'B1', words: ['Das', 'ist', 'die', 'Frau', ',', 'die', 'mir', 'geholfen', 'hat', '.'], fr: "C'est la femme qui m'a aidé." },
  { level: 'B1', words: ['Obwohl', 'es', 'regnet', ',', 'gehen', 'wir', 'spazieren', '.'], fr: 'Bien qu’il pleuve, nous allons nous promener.' },
  { level: 'B1', words: ['Ich', 'hätte', 'gern', 'mehr', 'Zeit', 'zum', 'Lernen', '.'], fr: "J'aimerais avoir plus de temps pour apprendre." },
];

export const PERSONS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'] as const;

/** Present tense conjugation tables. */
export const VERBS: { inf: string; fr: string; level: 'A1' | 'A2' | 'B1'; forms: [string, string, string, string, string, string] }[] = [
  { inf: 'sein', fr: 'être', level: 'A1', forms: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'] },
  { inf: 'haben', fr: 'avoir', level: 'A1', forms: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'] },
  { inf: 'wohnen', fr: 'habiter', level: 'A1', forms: ['wohne', 'wohnst', 'wohnt', 'wohnen', 'wohnt', 'wohnen'] },
  { inf: 'arbeiten', fr: 'travailler', level: 'A1', forms: ['arbeite', 'arbeitest', 'arbeitet', 'arbeiten', 'arbeitet', 'arbeiten'] },
  { inf: 'sprechen', fr: 'parler', level: 'A1', forms: ['spreche', 'sprichst', 'spricht', 'sprechen', 'sprecht', 'sprechen'] },
  { inf: 'fahren', fr: 'aller (en véhicule)', level: 'A1', forms: ['fahre', 'fährst', 'fährt', 'fahren', 'fahrt', 'fahren'] },
  { inf: 'essen', fr: 'manger', level: 'A1', forms: ['esse', 'isst', 'isst', 'essen', 'esst', 'essen'] },
  { inf: 'lesen', fr: 'lire', level: 'A1', forms: ['lese', 'liest', 'liest', 'lesen', 'lest', 'lesen'] },
  { inf: 'können', fr: 'pouvoir', level: 'A2', forms: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'] },
  { inf: 'müssen', fr: 'devoir', level: 'A2', forms: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'] },
  { inf: 'wollen', fr: 'vouloir', level: 'A2', forms: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'] },
  { inf: 'werden', fr: 'devenir', level: 'B1', forms: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'] },
  { inf: 'nehmen', fr: 'prendre', level: 'B1', forms: ['nehme', 'nimmst', 'nimmt', 'nehmen', 'nehmt', 'nehmen'] },
  { inf: 'wissen', fr: 'savoir', level: 'B1', forms: ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen'] },
];

/** Dictation sentences (spoken by TTS). */
export const DICTATION: { level: 'A1' | 'A2' | 'B1'; text: string }[] = [
  { level: 'A1', text: 'Ich heiße Paul und komme aus Kamerun.' },
  { level: 'A1', text: 'Der Bus fährt um acht Uhr.' },
  { level: 'A1', text: 'Meine Schwester wohnt in Douala.' },
  { level: 'A1', text: 'Wir lernen jeden Tag Deutsch.' },
  { level: 'A1', text: 'Das Brot kostet fünfhundert Franc.' },
  { level: 'A2', text: 'Gestern bin ich mit meiner Familie ans Meer gefahren.' },
  { level: 'A2', text: 'Ich kann heute nicht kommen, weil ich krank bin.' },
  { level: 'A2', text: 'Die Wohnung hat zwei Zimmer und einen Balkon.' },
  { level: 'A2', text: 'Am Wochenende treffe ich meine Freunde.' },
  { level: 'B1', text: 'Wenn ich die Prüfung bestehe, beginne ich eine Ausbildung.' },
  { level: 'B1', text: 'Viele Menschen arbeiten inzwischen teilweise von zu Hause.' },
  { level: 'B1', text: 'Ich interessiere mich besonders für Medizin und Pflege.' },
];
