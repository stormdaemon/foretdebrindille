// Note definitions - story content for La Cabane de Brindille
// Each note is from a different perspective/era, revealing new information

export const NOTES = [
  {
    id: 'note_1',
    title: 'Carnet de construction — 14 Juin 1923',
    content: `<p><em>Archives de la commune de Brindille</em></p>
    <p>Construction de la cabane terminee ce jour. Les fondations posent probleme —
    les ouvriers rapportent un reseau de racines anormalement dense sous le terrain.
    Impossible de creuser au-dela de deux metres.</p>
    <p>Le chef de chantier, M. Fournier, refuse de continuer. Il pretend que les
    racines "bougent la nuit". J'ai du le remplacer.</p>
    <p>Note personnelle : les dimensions interieures ne correspondent pas aux
    plans. La cabane mesure 7m x 7m de l'exterieur, mais j'ai mesure
    9m dans le salon ce matin. Je dois refaire mes calculs.</p>
    <p><em>— Architecte P. Duval</em></p>`,
    room: 'salon',
    x: 0, y: 0.85, z: 0
  },
  {
    id: 'note_2',
    title: 'Lettre a Maman — Noel 1945',
    content: `<p><em>L'ecriture est celle d'un enfant, les lettres maladroites :</em></p>
    <p>Chere Maman,</p>
    <p>Papa dit qu'on restera dans la cabane jusqu'au printemps.
    J'aime pas dormir ici. Les murs font des bruits la nuit,
    comme si quelqu'un marchait dedans.</p>
    <p>Hier j'ai trouve une porte dans la cuisine qui etait
    pas la avant. Papa dit que je me trompe mais je suis SUR
    qu'elle etait pas la. Derriere c'est tout noir et ca sent
    la terre mouillee.</p>
    <p>Mon ami imaginaire dit qu'il faut pas aller en bas.
    Mais c'est pas un ami imaginaire maman.
    Il est dans les murs.</p>
    <p><em>— Sophie, 8 ans</em></p>`,
    room: 'cuisine',
    x: -6, y: 0.92, z: -1.5
  },
  {
    id: 'note_3',
    title: 'Rapport de gendarmerie — 22 Mars 1962',
    content: `<p><strong>GENDARMERIE NATIONALE — BRIGADE DE BRINDILLE</strong></p>
    <p><em>Rapport d'intervention n°62-0347</em></p>
    <p>Suite aux disparitions signalees (ref. dossier 62-0298), une equipe
    de quatre gendarmes a ete depechee sur les lieux le 20 mars 1962.</p>
    <p>La cabane a ete localisee apres 6 heures de recherche, bien que les
    coordonnees GPS ne correspondent pas a la carte. L'interieur presente
    des anomalies architecturales : un couloir de 15 metres dans une
    structure qui n'en fait que 7 de large.</p>
    <p>Le caporal Renard a signale des griffures recentes sur les murs
    interieurs — analyse ADN : humain, correspondance avec deux des
    randonneurs disparus.</p>
    <p>DECISION : Perimetre de securite 500m. Acces interdit au public.</p>
    <p><em>— Capitaine J. Moreau</em></p>`,
    room: 'chambre',
    x: 0.6, y: 0.6, z: -7.5
  },
  {
    id: 'note_4',
    title: 'Carnet de terrain — Dr. Verne, 1978',
    content: `<p><em>Universite de Lyon — Departement de Botanique</em></p>
    <p><strong>Expedition Brindille — Jour 12</strong></p>
    <p>Les resultats sont sans precedent. Le reseau racinaire sous la cabane
    forme un systeme nerveux primitif. Les impulsions electriques que nous
    mesurons sont trop regulieres pour etre naturelles.</p>
    <p>Decouverte majeure : les racines reagissent a la presence humaine.
    Quand je m'approche du noeud central (sous-sol), l'activite electrique
    TRIPLE. Comme si l'organisme nous... detectait.</p>
    <p>Theorie : la foret de Brindille est un organisme unique. Les arbres sont
    ses membres. La cabane est son estomac. Et les racines sont son cerveau.</p>
    <p>Mon assistant a deserte hier soir. Il dit avoir entendu les racines
    murmurer son nom.</p>
    <p><em>— Dr. L. Verne, botaniste</em></p>`,
    room: 'couloir',
    x: 8, y: 0.1, z: 0
  },
  {
    id: 'note_5',
    title: 'Temoignage du survivant — 1985',
    content: `<p><em>Enregistrement retranscrit — Hopital psychiatrique de Lyon</em></p>
    <p><strong>Patient : M. Alain Torres, 34 ans</strong></p>
    <p>"Je suis entre dans la cabane le 3 novembre. J'en suis sorti le
    7 novembre. Mais les medecins disent qu'on est en fevrier.
    Trois mois. J'ai perdu trois mois."</p>
    <p>"La cabane change. Pas comme une maison qui se degrade — elle
    GRANDIT. J'ai vu un mur pousser dans la nuit. Comme un os qui sort
    de la chair."</p>
    <p>"Le pire c'est les voix. Elles viennent des murs, du sol.
    Des gens qui sont la depuis longtemps. Ils ne crient pas.
    Ils chuchotent. Ils disent : reste avec nous."</p>
    <p>"Quand j'ai reussi a sortir... les arbres m'ont regarde partir.
    Je sais que ca a pas de sens. Mais ils m'ont REGARDE."</p>
    <p><em>Diagnostic : stress post-traumatique severe,
    hallucinations persistantes.</em></p>`,
    room: 'sdb',
    x: 21.5, y: 0.62, z: -1
  },
  {
    id: 'note_6',
    title: 'Avertissement du gardien — 1993',
    content: `<p><em>Ecrit a la hate sur du papier dechire :</em></p>
    <p>A qui trouvera ce message,</p>
    <p>Je suis le dernier gardien de la cabane de Brindille. Ca fait
    10 ans que je surveille cet endroit pour empecher les curieux d'entrer.</p>
    <p>La cabane a ENCORE change. La semaine derniere, une serre est apparue
    a l'ouest. Envahie de vegetation comme si elle existait depuis 50 ans.
    Elle n'etait PAS LA il y a 7 jours.</p>
    <p>J'ai compte les pieces : 10 maintenant. C'etait 4 en 1983 quand
    j'ai commence. La cabane grossit. Et plus elle grossit, plus la foret
    s'agite.</p>
    <p>Je quitte mon poste. Que Dieu protege celui qui entre apres moi.</p>
    <p>NE DORMEZ PAS DANS LA CABANE.</p>
    <p><em>— Henri Beaumont, gardien</em></p>`,
    room: 'serre',
    x: -11, y: 0.3, z: 1
  },
  {
    id: 'note_7',
    title: 'Inscription sur le cercle de pierre',
    content: `<p><em>Les lettres sont gravees dans la pierre, mais elles ne ressemblent
    a aucun alphabet connu. Pourtant, vous pouvez les lire :</em></p>
    <p style="text-align:center; font-size: 1.1em; letter-spacing: 2px; line-height: 2.2;">
    JE SUIS LA PREMIERE RACINE<br>
    JE SUIS ICI DEPUIS AVANT VOS MOTS<br>
    CHAQUE AME QUI ENTRE NOURRIT MON BOIS<br>
    CHAQUE VOIX QUI SE TAIT REJOINT MON SILENCE</p>
    <p style="text-align:center; margin-top: 20px;">
    <em>Les racines autour de l'inscription pulsent lentement.
    Vous sentez le sol vibrer sous vos pieds, comme un coeur
    immense qui bat quelque part en dessous.</em></p>
    <p style="text-align:center; margin-top: 15px; color: #884422;">
    VOUS ETES DEJA EN MOI<br>
    VOUS L'AVEZ TOUJOURS ETE</p>`,
    room: 'sous_sol',
    x: -6, y: 0.05, z: 5.75
  },
  {
    id: 'note_8',
    title: '??? — Votre propre ecriture',
    content: `<p><em>C'est votre carnet. Votre ecriture. Mais vous ne vous souvenez
    pas avoir ecrit ces mots :</em></p>
    <p>Je sais maintenant pourquoi je suis venu ici. Ce n'etait pas un hasard.
    Ce n'etait pas une randonnee. La foret m'a appele. Comme elle a appele
    les autres avant moi.</p>
    <p>Sophie, Alain, Henri, le Dr. Verne, le capitaine Moreau — ils sont
    tous encore la. Dans les murs. Dans les racines. Leurs souvenirs
    nourrissent cet endroit.</p>
    <p>Mais je suis different. Je suis le temoin. Celui que la foret
    attendait pour raconter son histoire.</p>
    <p>Il y a trois facons de quitter cet endroit :<br>
    <strong>Fuir</strong> — mais Elle vous suivra dans vos reves.<br>
    <strong>Ceder</strong> — et rejoindre les voix pour toujours.<br>
    <strong>Comprendre</strong> — et porter leur memoire vers la lumiere.</p>
    <p><em>La derniere ligne est ecrite d'une encre differente,
    plus sombre, comme du sang seche :</em></p>
    <p style="text-align:center; font-size: 1.1em;">LA PORTE EST OUVERTE. CHOISIS.</p>`,
    room: 'piece_cachee',
    x: -1, y: 0.05, z: 5.75
  }
];
