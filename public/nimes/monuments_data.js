/* Single swappable site config & monument manifest for Nîmes en l'an 150.
   - Set showFilmScreen to false to remove the "Le film" screen cleanly in one place.
   - When a new 3D render arrives, replace website/assets/3d/<id>.jpg
     and change `is3d: true` + `mediaLabel: "reconstitution 3d"` on that one entry.
*/
window.NIMES_SITE_CONFIG = {
  showFilmScreen: false
};

window.NIMES_MONUMENTS = [
  {
    id: "arenes",
    file: "arenes.html",
    archPlace: "arena",
    name: "Les Arènes",
    heroLine1: "les",
    heroLine2: "arènes",
    img: "assets/3d/arenes.jpg",
    is3d: true,
    mediaLabel: "reconstitution 3d",
    archPos: "82% 45%",
    heroPos: "50% 45%",
    heroPosMob: "22% 100%",
    titleTone: "ink",
    titleAlign: "left",
    closeTone: "ink",
    deskWordSize: "min(5.0vw, 8.0svh)",
    mobWordSize: "10.0vw",
    nextId: "fontaine",
    history: [
      {
        num: "vers 100",
        text: "Construites entre 90 et 120, peu après le Colisée de Rome."
      },
      {
        num: "24 000",
        text: "C’est le nombre de places, au plus, selon les estimations."
      },
      {
        num: "120",
        text: "Pierres percées pour tenir les mâts de la grande toile. Beaucoup y sont encore."
      }
    ],
    docs: [
      {
        img: "assets/docs/arenes_1861_baldus.webp",
        year: "1861",
        author: "Édouard Baldus",
        title: "Les Arènes de Nîmes, vue de la façade",
        licence: "CC0 1.0, The Met",
        url: "https://www.metmuseum.org/art/collection/search/287345",
        col: "left"
      },
      {
        img: "assets/docs/arenes_1804_clerisseau.webp",
        year: "1804",
        author: "Charles-Louis Clérisseau",
        title: "Élévation de la porte nord des Arènes",
        licence: "Domaine public",
        url: "https://commons.wikimedia.org/wiki/File:Ar%C3%A8nes_de_N%C3%AEmes_-_extrait_de_Cl%C3%A9risseau_1804.jpg",
        col: "right"
      },
      {
        img: "assets/docs/arenes_1778_bnf.webp",
        year: "1778",
        author: "Auteur inconnu",
        title: "Amphithéâtre de Nîmes levé en 1778, attique et consoles",
        licence: "Domaine public, BnF",
        url: "https://commons.wikimedia.org/wiki/File:Amphith%C3%A9%C3%A2tre_de_N%C3%AEmes_en_Languedoc,_lev%C3%A9_en_1778_-_btv1b53063316b.jpg",
        col: "left"
      },
      {
        img: "assets/docs/arenes_1818_seynes.webp",
        year: "1818",
        author: "Alphonse de Seynes",
        title: "Plan de l’amphithéâtre antique de Nîmes",
        licence: "Domaine public",
        url: "https://commons.wikimedia.org/wiki/File:Plan_de_l%27amphith%C3%A9%C3%A2tre_antique_de_N%C3%AEmes.jpg",
        col: "wide"
      },
      {
        img: "assets/docs/arenes_1819_pl11.webp",
        year: "1819",
        author: "Grangent, Durand et Durant",
        title: "Planche XI, plan composé des soixante travées",
        licence: "Domaine public, 1819",
        url: "https://archive.org/details/gri_33125012208993",
        col: "wide"
      }
    ]
  },
  {
    id: "fontaine",
    file: "fontaine.html",
    archPlace: "sanctuary",
    name: "La Fontaine",
    heroLine1: "",
    heroLine2: "la fontaine",
    img: "assets/3d/fontaine.jpg",
    is3d: true,
    mediaLabel: "reconstitution 3d",
    archPos: "50% 40%",
    heroPos: "50% 0%",
    heroPosMob: "50% 0%",
    titleTone: "ink",
    titleAlign: "left",
    closeTone: "bone",
    deskWordSize: "min(7.2vw, 10.6svh)",
    mobWordSize: "9.4vw",
    nextId: "tour-magne",
    history: [
      {
        num: "nemausus",
        text: "Le dieu de la source. La ville porte son nom."
      },
      {
        num: "11 m",
        text: "La profondeur du gouffre d’où sort l’eau."
      },
      {
        num: "diane",
        text: "Ce n’était pas un temple de Diane. Peut-être une salle de culte, peut-être une bibliothèque."
      }
    ],
    docs: [
      {
        img: "assets/docs/fontaine_1744_mareschal.webp",
        year: "1744",
        author: "Jacques-Philippe Mareschal",
        title: "Plan des ouvrages à faire à la fontaine de Nîmes",
        licence: "Domaine public, BnF",
        url: "https://commons.wikimedia.org/wiki/File:Plan_des_ouvrages_a_faire_a_la_fontaine_de_Nismes_suivant_le_projet_de_M.r_Mareschal_-_btv1b10102119f.jpg",
        col: "wide"
      },
      {
        img: "assets/docs/fontaine_1783_robert.webp",
        year: "1783",
        author: "Hubert Robert",
        title: "Intérieur du temple de Diane à Nîmes",
        licence: "Domaine public, Musée du Louvre",
        url: "https://commons.wikimedia.org/wiki/File:Int%C3%A9rieur_du_Temple_de_Diane_%C3%A0_N%C3%AEmes_-_Hubert_Robert_-_Mus%C3%A9e_du_Louvre_Peintures_INV_7649.jpg",
        col: "left"
      },
      {
        img: "assets/docs/fontaine_1788_clerisseau.webp",
        year: "1788",
        author: "Charles-Louis Clérisseau",
        title: "Le temple de Diane, Antiquités de la France",
        licence: "Domaine public",
        url: "https://commons.wikimedia.org/wiki/File:Charles-Louis_Cl%C3%A9risseau,_Temple_de_Diane_a_N%C3%AEmes,_etching_by_Poulleau_from_the_book_Antiquit%C3%A9s_de_la_France,_1788.jpg",
        col: "right"
      },
      {
        img: "assets/docs/fontaine_1819_pl27.webp",
        year: "1819",
        author: "Grangent, Durand et Durant",
        title: "Planche XXVII, intérieur du temple de Diane en ruine",
        licence: "Domaine public, 1819",
        url: "https://archive.org/details/gri_33125012208993",
        col: "left"
      },
      {
        img: "assets/docs/fontaine_1856_viollet.webp",
        year: "1856",
        author: "Eugène Viollet-le-Duc",
        title: "Coupe de la voûte du temple de Diane",
        licence: "Domaine public",
        url: "https://commons.wikimedia.org/wiki/File:Voute.Bains.Diane.Nimes.png",
        col: "right"
      }
    ]
  },
  {
    id: "tour-magne",
    file: "tour-magne.html",
    archPlace: "tour_magne",
    name: "Tour Magne",
    heroLine1: "tour",
    heroLine2: "magne",
    img: "assets/3d/tour-magne.jpg",
    is3d: true,
    mediaLabel: "reconstitution 3d",
    archPos: "48% 42%",
    heroPos: "50% 50%",
    heroPosMob: "38% 55%",
    titleTone: "ink",
    titleAlign: "left",
    closeTone: "bone",
    deskWordSize: "min(5.8vw, 9.2svh)",
    mobWordSize: "8.2vw",
    nextId: "maison-carree",
    history: [
      {
        num: "2 tours",
        text: "Les Romains ont bâti la leur autour d’une tour gauloise plus ancienne."
      },
      {
        num: "35 m",
        text: "Sa hauteur en 150, selon les estimations."
      },
      {
        num: "1601",
        text: "François Traucat perce la base et vide l’intérieur."
      }
    ],
    docs: [
      {
        img: "assets/docs/magne_1804_clerisseau.webp",
        year: "1804",
        author: "Charles-Louis Clérisseau",
        title: "La tour Magne en ruine avant restauration",
        licence: "Domaine public",
        url: "https://commons.wikimedia.org/wiki/File:Tourmagne02.jpg",
        col: "left"
      },
      {
        img: "assets/docs/magne_1819_pl03.webp",
        year: "1819",
        author: "Grangent, Durand et Durant",
        title: "Planche III, vue de la tour Magne",
        licence: "Domaine public, 1819",
        url: "https://archive.org/details/gri_33125012208993",
        col: "right"
      },
      {
        img: "assets/docs/magne_1853_baldus.webp",
        year: "1853",
        author: "Édouard Baldus",
        title: "La tour Magne",
        licence: "CC0 1.0, The Met",
        url: "https://www.metmuseum.org/art/collection/search/285452",
        col: "left"
      }
    ]
  },
  {
    id: "maison-carree",
    file: "maison-carree.html",
    archPlace: "maison_carree",
    name: "Maison Carrée",
    heroLine1: "maison",
    heroLine2: "carrée",
    img: "assets/3d/maison-carree.jpg",
    is3d: true,
    mediaLabel: "reconstitution 3d",
    archPos: "52% 48%",
    heroPos: "50% 35%",
    heroPosMob: "52% 45%",
    titleTone: "ink",
    titleAlign: "right",
    closeTone: "ink",
    deskWordSize: "min(5.0vw, 8.0svh)",
    mobWordSize: "9.4vw",
    nextId: "porte-auguste",
    history: [
      {
        num: "2 princes",
        text: "Dédiée à Caius et Lucius César, fils adoptifs d’Auguste."
      },
      {
        num: "30",
        text: "Colonnes. Dix sont libres, vingt sont prises dans les murs."
      },
      {
        num: "1758",
        text: "Séguier retrouve le texte disparu grâce aux trous des lettres de bronze."
      }
    ],
    docs: [
      {
        img: "assets/docs/carree_1853_baldus.webp",
        year: "1853",
        author: "Édouard Baldus",
        title: "La Maison Carrée à Nîmes",
        licence: "CC0 1.0, The Met",
        url: "https://www.metmuseum.org/art/collection/search/287344",
        col: "left"
      },
      {
        img: "assets/docs/carree_1819_pl21.webp",
        year: "1819",
        author: "Grangent, Durand et Durant",
        title: "Planche XXI, vue de la Maison Carrée",
        licence: "Domaine public, 1819",
        url: "https://archive.org/details/gri_33125012208993",
        col: "right"
      },
      {
        img: "assets/docs/carree_1760_seguier.webp",
        year: "1760",
        author: "Jean-François Séguier",
        title: "Reconstitution de l’inscription de la Maison Carrée",
        licence: "Domaine public",
        url: "https://commons.wikimedia.org/wiki/File:Reconstitution_de_l%E2%80%99inscription_de_la_Maison_Carr%C3%A9e_detail.jpg",
        col: "wide"
      }
    ]
  },
  {
    id: "porte-auguste",
    file: "porte-auguste.html",
    archPlace: "porte_auguste",
    name: "Porte d’Auguste",
    heroLine1: "porte",
    heroLine2: "d’auguste",
    img: "assets/3d/porte-auguste.jpg",
    is3d: false,
    mediaLabel: "photo ancienne",
    archPos: "46% 50%",
    heroPos: "50% 56%",
    heroPosMob: "50% 55%",
    titleTone: "ink",
    titleAlign: "right",
    closeTone: "ink",
    deskWordSize: "4.6vw",
    mobWordSize: "10.0vw",
    nextId: "arenes",
    history: [
      {
        num: "auguste",
        text: "Son nom est gravé sur la porte. Il offre à la ville ses portes et ses murs, vers 15 avant notre ère."
      },
      {
        num: "4 arches",
        text: "Deux grandes pour les chars, deux petites pour les piétons."
      },
      {
        num: "6 km",
        text: "La longueur du rempart autour de la ville."
      }
    ],
    docs: [
      {
        img: "assets/docs/portes_1819_pl06.webp",
        year: "1819",
        author: "Grangent, Durand et Durant",
        title: "Planche VI, vue de la porte d’Auguste",
        licence: "Domaine public, 1819",
        url: "https://archive.org/details/gri_33125012208993",
        col: "wide"
      },
      {
        img: "assets/docs/portes_baldus.webp",
        year: "19e s.",
        author: "Édouard Baldus",
        title: "La porte d’Auguste à Nîmes",
        licence: "CC0 1.0, Getty",
        url: "https://www.rawpixel.com/image/14314379/nimes-porte-dauguste-edouard-baldus",
        col: "left"
      },
      {
        img: "assets/docs/portes_1819_pl07.webp",
        year: "1819",
        author: "Grangent, Durand et Durant",
        title: "Planche VII, plan et élévation de la porte d’Auguste",
        licence: "Domaine public, 1819",
        url: "https://archive.org/details/gri_33125012208993",
        col: "right"
      }
    ]
  }
];
