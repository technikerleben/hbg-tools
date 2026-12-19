// Alle Texte des Spiels an einem Ort: Sprechertexte, gesprochene Zeilen, Gegenstände.
// Gesprochene Zeilen brauchen eine Datei assets/audio/stimmen/<id>.mp3.

// ================= Sprechertexte =================
export const NAMES = { funkel: 'Funkel', nk: 'Hauptmann von Knackwitz', me: '' };
export const LINES = {
  stern_intro: ['funkel', '[verzweifelt] Oh nein, oh nein, oh nein! Es ist Heiligabend – und sieh dir diesen Baum an! Kahl! Nackt! Ich bin der einzige Schmuck hier oben. [seufzt] Die Glocke, die Glaskugel, der Strohstern und der Zapfen … alle verschwunden! Bitte hilf mir, sie zu finden. Und wenn du nicht weiterweißt: Tipp mich einfach an.'],
  stern_leerlauf: ['funkel', '[flüstert] Psst. Ich bin noch hier oben. Nur falls du einen Tipp brauchst.'],
  stern_tipp_glocke_1: ['funkel', 'Die Katze liegt da aber sehr gemütlich. Auffällig gemütlich. Liegt sie vielleicht auf etwas Glänzendem?'],
  stern_tipp_glocke_2: ['funkel', 'Katzen kann man nicht wegschieben. Das weiß jeder. Aber sie rennen allem hinterher, was rollt.'],
  stern_tipp_glocke_3: ['funkel', 'Im Nähkorb neben dem Sessel liegt ein Wollknäuel. Wirf es der Katze hin!'],
  stern_tipp_kugel_1: ['funkel', 'Oben auf dem Schrank funkelt etwas! [seufzt] Leider viel zu hoch für dich.'],
  stern_tipp_kugel_2: ['funkel', 'Du brauchst etwas Langes. Mit einem Haken vorne dran. Schau dich mal im Flur um.'],
  stern_tipp_kugel_3: ['funkel', 'Bieg den Kleiderbügel von der Garderobe auf und befestige ihn am Besen aus der Abstellkammer.'],
  stern_tipp_strohstern_1: ['funkel', 'Hast du die Spieluhr mal geschüttelt? Da klappert was drin!'],
  stern_tipp_strohstern_2: ['funkel', 'Ohne Kurbel spielt sie nicht – und ohne Musik geht sie nicht auf. Wer hier im Raum hält sich eigentlich für etwas Besseres?'],
  stern_tipp_strohstern_3: ['funkel', 'Der Nussknacker auf dem Kamin hat die Kurbel. Er ist furchtbar eitel. Sieh dir mal seinen Bart ganz genau an …'],
  stern_tipp_zapfen_1: ['funkel', 'Vorhin hat es unter dem Sofa geklonkt. Ganz deutlich: Klonk.'],
  stern_tipp_zapfen_2: ['funkel', 'Unter dem Sofa ist es dunkel wie im Kohlenkeller. Ein bisschen Licht wäre gut.'],
  stern_tipp_zapfen_3: ['funkel', 'Die Taschenlampe in der Abstellkammer braucht Batterien. Und wer schaut an Heiligabend schon fern?'],
  stern_tipp_aufhaengen: ['funkel', 'Du hast etwas Schönes in der Tasche! Häng es an den Baum, los, los!'],
  stern_glocke: ['funkel', '[begeistert] Klingeling! Hörst du das? Das ist keine Glocke, das ist Musik!'],
  stern_glaskugel: ['funkel', 'Meine Glaskugel! Ich kann mich darin spiegeln. [kichert] Ich sehe fantastisch aus.'],
  stern_strohstern: ['funkel', 'Oh – ein Kollege! Na gut, ein kleiner Kollege. Aus Stroh. Aber herzlich willkommen!'],
  stern_zapfen: ['funkel', 'Der Zapfen! Ein bisschen staubig, aber das macht nichts. Wir sind ja unter uns.'],
  stern_zurueck: ['funkel', 'Da bist du ja wieder! Schnell, weiter geht\'s!'],
  stern_noch_drei: ['funkel', 'Noch drei!'],
  stern_noch_zwei: ['funkel', 'Noch zwei! Wir schaffen das!'],
  stern_noch_einer: ['funkel', '[aufgeregt] Nur noch einer! Ich halte das kaum aus!'],
  stern_finale: ['funkel', '[aufgeregt] Alle da! Alle, alle da! Achtung … Licht … an!'],
  stern_abschied: ['funkel', '[gerührt] Frohe Weihnachten! Und danke. Ohne dich wäre ich heute der traurigste Stern der Welt gewesen.'],
  nk_begruessung: ['nk', '[streng] Halt! Wer wagt es, sich dem Kaminsims zu nähern? Ich bin Hauptmann Kasimir von Knackwitz. Wächter des Kamins. Held der Holzschnitzkunst. Sie dürfen jetzt staunen.'],
  nk_kurbel: ['nk', 'Eine Kurbel? [hüstelt] Vielleicht. Vielleicht auch nicht. Ein Hauptmann händigt seine Schätze nicht an jeden dahergelaufenen Besucher aus. Man müsste sich … meiner schon würdig erweisen.'],
  nk_wache: ['nk', 'Ich wache. Seit dreiundvierzig Jahren. Ohne Urlaub. Ohne Dank. [schnaubt] Ohne auch nur ein einziges Kompliment.'],
  nk_tschuess: ['nk', '[seufzt] Ja, ja. Gehen Sie nur. Alle gehen immer.'],
  nk_hut: ['nk', 'Hut? HUT?! Das ist ein Tschako! Paradeausführung! [schnaubt] Banause.'],
  nk_holzklotz: ['nk', '[empört] Unerhört! Wache! Wache! … [Pause] Ach so. Ich bin ja die Wache.'],
  nk_haus: ['nk', 'Im ganzen Haus? [seufzt] Ich bin der EINZIGE Nussknacker im ganzen Haus. Das ist kein Kompliment, das ist Statistik.'],
  nk_schnurrbart: ['nk', '[gerührt] Sie … Sie haben es bemerkt. Niemand bemerkt je den Schnurrbart. Dreiundvierzig Jahre Pflege! Jeden Morgen gebürstet, jeden Abend gezwirbelt … [räuspert sich] Nun gut. Hier. Nehmen Sie die Kurbel. Und erzählen Sie allen vom Schnurrbart.'],
  nk_danach: ['nk', 'Der Schnurrbart lässt Sie herzlich grüßen.'],
  nk_nein: ['nk', 'Nehmen Sie das sofort weg. Ich bin im Dienst!'],
  nk_strumpf: ['nk', '[verblüfft] Ein Strumpf? Am Kaminsims? … [räuspert sich] Nun. Das ist … korrekt. Sehr korrekt. Das hat seit dreiundvierzig Jahren niemand mehr gemacht. Respekt.'],
  stern_strumpf: ['funkel', 'Ein Strumpf am Kamin! Das hat hier noch keiner entdeckt. Du bist ja ein richtiger Profi!'],
  stern_schwindel_1: ['funkel', 'Hui! Hör auf! Mir wird ganz schwindelig … Dreht sich die Welt, oder bin das ich?'],
  stern_schwindel_2: ['funkel', 'Nicht schon wieder! Ich bin ein Christbaumstern, kein Karussell!'],
};

// Nur diese Zeilen werden gesprochen (Aufnahme oder Gerätestimme). Alles andere erscheint als Sprechblase.
export const VOICED = new Set([
  'stern_intro', 'stern_finale', 'stern_abschied',
  'stern_tipp_glocke_1', 'stern_tipp_glocke_2', 'stern_tipp_glocke_3', 'stern_tipp_kugel_1', 'stern_tipp_kugel_2', 'stern_tipp_kugel_3',
  'stern_tipp_strohstern_1', 'stern_tipp_strohstern_2', 'stern_tipp_strohstern_3', 'stern_tipp_zapfen_1', 'stern_tipp_zapfen_2', 'stern_tipp_zapfen_3',
  'stern_tipp_aufhaengen', 'stern_leerlauf', 'stern_zurueck', 'stern_strumpf', 'stern_schwindel_1', 'stern_schwindel_2',
  'stern_glocke', 'stern_glaskugel', 'stern_strohstern', 'stern_zapfen', 'stern_noch_drei', 'stern_noch_zwei', 'stern_noch_einer',
  'nk_begruessung', 'nk_schnurrbart', 'nk_kurbel', 'nk_wache', 'nk_tschuess', 'nk_hut', 'nk_holzklotz', 'nk_haus', 'nk_danach', 'nk_nein', 'nk_strumpf',
]);

// ================= Gegenstände =================
export const ITEMS = {
  wollknaeuel: { name: 'Wollknäuel', emoji: '🧶', look: 'Ein rotes Wollknäuel. Rollt gern weg. Katzen finden das unwiderstehlich.' },
  kleiderbuegel: { name: 'Kleiderbügel', emoji: '🪝', look: 'Ein Drahtbügel. Schon ziemlich verbogen. Noch ein bisschen mehr fällt nicht auf.' },
  kleiderbuegel_haken: { name: 'Drahthaken', emoji: '🪝', look: 'Ein langer Draht mit Haken. Fast schon eine Angel. Nur viel zu kurz.' },
  besen: { name: 'Besen', emoji: '🧹', look: 'Ein alter Besen. Lang. Sehr lang. Lang genug für etwas Hohes?' },
  besen_haken: { name: 'Hakenbesen', emoji: '🧹', look: 'Mein Meisterwerk: der Hakenbesen. Patent angemeldet.' },
  kurbel: { name: 'Kurbel', emoji: '🔑', look: 'Eine kleine Messingkurbel. Passt bestimmt in etwas Kleines, Musikalisches.' },
  fernbedienung: { name: 'Fernbedienung', emoji: '📺', look: 'Die Fernbedienung. Hinten ist ein Batteriefach.' },
  batterien: { name: 'Batterien', emoji: '🔋', look: 'Zwei Batterien. Noch voll. Hoffentlich.' },
  taschenlampe: { name: 'Taschenlampe (leer)', emoji: '🔦', look: 'Eine Taschenlampe. Ich drücke den Schalter. Nichts. Keine Batterien drin.' },
  taschenlampe_an: { name: 'Taschenlampe', emoji: '🔦', img: 'taschenlampe', look: 'Die Taschenlampe leuchtet! Ich bin bereit für dunkle Ecken.' },
  glocke: { name: 'Glocke', emoji: '🔔', look: 'Die goldene Glocke! Die gehört an den Baum.' },
  glaskugel: { name: 'Glaskugel', emoji: '🔴', look: 'Die rote Glaskugel. Ganz heil geblieben! Ab an den Baum damit.' },
  strohstern: { name: 'Strohstern', emoji: '✴️', look: 'Ein Strohstern. Leicht wie eine Feder. Der gehört an den Baum.' },
  socke: { name: 'Strumpf', emoji: '🧦', look: 'Ein langer, gestreifter Strumpf. Viel zu groß für einen Fuß. Genau richtig für einen Kamin.' },
  zapfen: { name: 'Zapfen', emoji: '🌲', look: 'Ein gläserner Zapfen. Etwas staubig, aber er glänzt noch.' },
};
