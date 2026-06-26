import julian from "./node_modules/astronomia/src/julian.js";
import moonphase from "./node_modules/astronomia/src/moonphase.js";
import planetposition from "./node_modules/astronomia/src/planetposition.js";
import solstice from "./node_modules/astronomia/src/solstice.js";
import terreVsop87 from "./node_modules/astronomia/data/vsop87Bearth.js";

const JOUR_EN_MS = 24 * 60 * 60 * 1000;

const TYPES_PHASES_LUNAIRES = [
    {
        cle: "nouvelle",
        nom: "Nouvelle Lune",
        fonctionAstronomia: moonphase.newMoon
    },
    {
        cle: "premierQuartier",
        nom: "Premiere Lune",
        fonctionAstronomia: moonphase.first
    },
    {
        cle: "pleine",
        nom: "Pleine Lune",
        fonctionAstronomia: moonphase.full
    },
    {
        cle: "dernierQuartier",
        nom: "Derniere Lune",
        fonctionAstronomia: moonphase.last
    }
];

const TYPES_EVENEMENTS_SOLAIRES = [
    {
        cle: "printemps",
        nom: "Equinoxe de Printemps"
    },
    {
        cle: "ete",
        nom: "Solstice d'Ete"
    },
    {
        cle: "automne",
        nom: "Equinoxe d'Automne"
    },
    {
        cle: "hiver",
        nom: "Solstice d'Hiver"
    }
];

const TERRE = new planetposition.Planet(terreVsop87);

/*
 * Astronomia ne demande pas un numero de lunaison.
 * Elle demande une annee decimale : 2026.5 veut dire environ mi-2026.
 */
function convertirDateEnAnneeDecimale(date) {
    return new julian.CalendarGregorian(date).toYear();
}

function convertirJdeEnDate(jde) {
    return julian.JDEToDate(jde);
}

function convertirDateEnJde(date) {
    return julian.DateToJDE(date);
}

function arrondirJde(jde) {
    return Math.round(jde * 1_000_000) / 1_000_000;
}

function ajouterOuRemplacerEvenement(evenements, evenement) {
    const dejaPresent = evenements.some(
        (existant) => arrondirJde(existant.jde) === arrondirJde(evenement.jde)
    );

    if (!dejaPresent) {
        evenements.push(evenement);
    }
}

/*
 * Pour trouver les phases autour d'une date, on utilise une approche plus intelligente :
 * 1. Estimer la lunaison approximative à partir de la date
 * 2. Interroger Astronomia avec cette estimation pour chaque type de phase
 * 3. Si la phase trouvée est trop éloignée, ajuster l'estimation et réessayer
 *
 * Cette approche réduit le nombre d'appels à Astronomia de 164 à ~20-40.
 */
function calculerEvenementsAutour(date, margeEnJours = 60) {
    const evenements = [];
    const cibleJde = convertirDateEnJde(date);
    const anneeDecimaleCible = convertirDateEnAnneeDecimale(date);

    for (const type of TYPES_PHASES_LUNAIRES) {
        /*
         * Première estimation : utiliser l'année décimale de la date cible
         * Astronomia retourne la phase la plus proche de cette estimation
         */
        let jde = type.fonctionAstronomia(anneeDecimaleCible);
        let dateEstimee = convertirJdeEnDate(jde);
        let joursDifference = (dateEstimee.getTime() - date.getTime()) / JOUR_EN_MS;

        /*
         * Si la phase trouvée est trop éloignée (plus de 30 jours),
         * on ajuste l'estimation en ajoutant ou soustrayant des années décimales
         */
        const ajustementsMax = 5;
        let ajustements = 0;

        while (Math.abs(joursDifference) > 30 && ajustements < ajustementsMax) {
            const ajustementAnnees = joursDifference / 365.25;
            const nouvelleAnneeDecimale = anneeDecimaleCible + ajustementAnnees;

            jde = type.fonctionAstronomia(nouvelleAnneeDecimale);
            dateEstimee = convertirJdeEnDate(jde);
            joursDifference = (dateEstimee.getTime() - date.getTime()) / JOUR_EN_MS;

            ajustements++;
        }

        /*
         * Après avoir trouvé une phase proche, on recherche les phases adjacentes
         * en avant et en arrière pour garantir qu'on a toutes les phases dans la marge
         */
        const phasesTrouvees = [{ cle: type.cle, nom: type.nom, jde, date: dateEstimee }];

        /*
         * Rechercher en arrière
         */
        let jdePrecedent = jde;
        for (let i = 0; i < 3; i++) {
            const anneePrecedente = convertirDateEnAnneeDecimale(
                new Date(dateEstimee.getTime() - 30 * JOUR_EN_MS)
            );
            jdePrecedent = type.fonctionAstronomia(anneePrecedente);

            if (cibleJde - jdePrecedent > margeEnJours) {
                break;
            }

            phasesTrouvees.unshift({
                cle: type.cle,
                nom: type.nom,
                jde: jdePrecedent,
                date: convertirJdeEnDate(jdePrecedent)
            });

            dateEstimee = convertirJdeEnDate(jdePrecedent);
        }

        /*
         * Rechercher en avant
         */
        let jdeSuivant = jde;
        let dateSuivante = convertirJdeEnDate(jde);
        for (let i = 0; i < 3; i++) {
            const anneeSuivante = convertirDateEnAnneeDecimale(
                new Date(dateSuivante.getTime() + 30 * JOUR_EN_MS)
            );
            jdeSuivant = type.fonctionAstronomia(anneeSuivante);

            if (jdeSuivant - cibleJde > margeEnJours) {
                break;
            }

            phasesTrouvees.push({
                cle: type.cle,
                nom: type.nom,
                jde: jdeSuivant,
                date: convertirJdeEnDate(jdeSuivant)
            });

            dateSuivante = convertirJdeEnDate(jdeSuivant);
        }

        /*
         * Ajouter toutes les phases trouvées en évitant les doublons
         */
        for (const phase of phasesTrouvees) {
            ajouterOuRemplacerEvenement(evenements, phase);
        }
    }

    return evenements.sort((a, b) => a.jde - b.jde);
}

function trouverDernierEvenement(date, filtreCle = null) {
    const cibleJde = convertirDateEnJde(date);
    const evenements = calculerEvenementsAutour(date);

    const evenementsPasses = evenements.filter((evenement) => {
        const bonType = filtreCle === null || evenement.cle === filtreCle;

        return bonType && evenement.jde <= cibleJde;
    });

    if (evenementsPasses.length === 0) {
        throw new Error("Aucun evenement lunaire trouve avant cette date.");
    }

    return evenementsPasses[evenementsPasses.length - 1];
}

function trouverProchainEvenement(date, filtreCle = null) {
    const cibleJde = convertirDateEnJde(date);
    const evenements = calculerEvenementsAutour(date);

    const evenementsFuturs = evenements.filter((evenement) => {
        const bonType = filtreCle === null || evenement.cle === filtreCle;

        return bonType && evenement.jde > cibleJde;
    });

    if (evenementsFuturs.length === 0) {
        throw new Error("Aucun evenement lunaire trouve apres cette date.");
    }

    return evenementsFuturs[0];
}

function trouverDerniereNouvelleLune(date) {
    return trouverDernierEvenement(date, "nouvelle");
}

function trouverProchaineNouvelleLune(date) {
    return trouverProchainEvenement(date, "nouvelle");
}

function trouverDerniersQuartiers(date) {
    return {
        nouvelle: trouverDernierEvenement(date, "nouvelle"),
        premierQuartier: trouverDernierEvenement(date, "premierQuartier"),
        pleine: trouverDernierEvenement(date, "pleine"),
        dernierQuartier: trouverDernierEvenement(date, "dernierQuartier")
    };
}

function trouverPhaseLunaireCourante(date) {
    return trouverDernierEvenement(date);
}

function calculerJoursDepuis(evenement, date) {
    return Math.floor((convertirDateEnJde(date) - evenement.jde));
}

function calculerEvenementsSolairesPourAnnee(annee) {
    const fonctionsPrecises = {
        printemps: solstice.march2,
        ete: solstice.june2,
        automne: solstice.september2,
        hiver: solstice.december2
    };

    return TYPES_EVENEMENTS_SOLAIRES.map((type) => {
        const jde = fonctionsPrecises[type.cle](annee, TERRE);

        return {
            cle: type.cle,
            nom: type.nom,
            anneeGregorienne: annee,
            jde,
            date: convertirJdeEnDate(jde)
        };
    });
}

function calculerEvenementsSolairesAutour(date) {
    const annee = date.getFullYear();
    const evenements = [];

    /*
     * Une date de janvier appartient a la saison ouverte par le solstice
     * de decembre de l'annee precedente. On regarde donc trois annees.
     */
    for (let anneeCandidate = annee - 1; anneeCandidate <= annee + 1; anneeCandidate++) {
        evenements.push(
            ...calculerEvenementsSolairesPourAnnee(anneeCandidate)
        );
    }

    return evenements.sort((a, b) => a.jde - b.jde);
}

function trouverDernierEvenementSolaire(date, filtreCle = null) {
    const cibleJde = convertirDateEnJde(date);
    const evenements = calculerEvenementsSolairesAutour(date);

    const evenementsPasses = evenements.filter((evenement) => {
        const bonType = filtreCle === null || evenement.cle === filtreCle;

        return bonType && evenement.jde <= cibleJde;
    });

    if (evenementsPasses.length === 0) {
        throw new Error("Aucun evenement solaire trouve avant cette date.");
    }

    return evenementsPasses[evenementsPasses.length - 1];
}

function trouverProchainEvenementSolaire(date, filtreCle = null) {
    const cibleJde = convertirDateEnJde(date);
    const evenements = calculerEvenementsSolairesAutour(date);

    const evenementsFuturs = evenements.filter((evenement) => {
        const bonType = filtreCle === null || evenement.cle === filtreCle;

        return bonType && evenement.jde > cibleJde;
    });

    if (evenementsFuturs.length === 0) {
        throw new Error("Aucun evenement solaire trouve apres cette date.");
    }

    return evenementsFuturs[0];
}

function trouverDernierSolsticeHiver(date) {
    return trouverDernierEvenementSolaire(date, "hiver");
}

function calculerEvenementsSolairesDeLAnneeCosmique(date) {
    const solsticeHiver = trouverDernierSolsticeHiver(date);
    const justeApresSolstice = new Date(solsticeHiver.date.getTime() + 1000);
    const equinoxePrintemps = trouverProchainEvenementSolaire(
        justeApresSolstice,
        "printemps"
    );
    const solsticeEte = trouverProchainEvenementSolaire(
        equinoxePrintemps.date,
        "ete"
    );
    const equinoxeAutomne = trouverProchainEvenementSolaire(
        solsticeEte.date,
        "automne"
    );
    const solsticeHiverSuivant = trouverProchainEvenementSolaire(
        equinoxeAutomne.date,
        "hiver"
    );

    return {
        solsticeHiver,
        equinoxePrintemps,
        solsticeEte,
        equinoxeAutomne,
        solsticeHiverSuivant
    };
}

export {
    TYPES_PHASES_LUNAIRES,
    TYPES_EVENEMENTS_SOLAIRES,
    calculerEvenementsAutour,
    calculerJoursDepuis,
    calculerEvenementsSolairesAutour,
    calculerEvenementsSolairesDeLAnneeCosmique,
    convertirDateEnAnneeDecimale,
    convertirJdeEnDate,
    trouverDernierEvenement,
    trouverDerniereNouvelleLune,
    trouverDerniersQuartiers,
    trouverDernierEvenementSolaire,
    trouverDernierSolsticeHiver,
    trouverPhaseLunaireCourante,
    trouverProchainEvenement,
    trouverProchainEvenementSolaire,
    trouverProchaineNouvelleLune
};
