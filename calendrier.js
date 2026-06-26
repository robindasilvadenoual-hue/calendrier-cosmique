import {
    MOIS,
    JOURS,
    TEMPS,
    SAISONS,
    PHASES,
    SEMAINES
} from "./constantes.js";

import {
    calculerJoursDepuis,
    calculerEvenementsSolairesDeLAnneeCosmique,
    trouverProchainEvenement,
    trouverDerniereNouvelleLune,
    trouverDerniersQuartiers,
    trouverDernierEvenementSolaire,
    trouverDernierSolsticeHiver,
    trouverPhaseLunaireCourante,
    trouverProchaineNouvelleLune,
    trouverDernierEvenement
} from "./astronomie.js";

const PREMIERE_NOUVELLE_LUNE_COSMIQUE = new Date(Date.UTC(2013, 0, 11, 23, 59, 59));

const SAISONS_PAR_EVENEMENT_SOLAIRE = {
    hiver: SAISONS[0],
    printemps: SAISONS[1],
    ete: SAISONS[2],
    automne: SAISONS[3]
};

function calculerNumeroMois(date) {
    const derniereNouvelleLune = trouverDerniereNouvelleLune(date);

    /*
     * Le mois cosmique change uniquement aux Nouvelles Lunes reelles.
     * On compte maintenant reellement les nouvelles lunes depuis la premiere
     * nouvelle lune cosmique (11 janvier 2013) jusqu'a la derniere nouvelle lune
     * avant la date cible. Cela elimine l'approximation et garantit l'exactitude.
     */
    let nombreLunaisons = 0;
    let nouvelleLuneCourante = derniereNouvelleLune;

    /*
     * On remonte dans le temps en comptant les nouvelles lunes
     * jusqu'a atteindre la premiere nouvelle lune cosmique.
     */
    while (nouvelleLuneCourante.date.getTime() > PREMIERE_NOUVELLE_LUNE_COSMIQUE.getTime()) {
        nombreLunaisons++;

        /*
         * Pour trouver la nouvelle lune precedente, on cherche la nouvelle lune
         * juste avant la date actuelle (moins 1 jour pour eviter de trouver la meme).
         */
        const datePrecedente = new Date(nouvelleLuneCourante.date.getTime() - 24 * 60 * 60 * 1000);

        try {
            nouvelleLuneCourante = trouverDerniereNouvelleLune(datePrecedente);
        } catch (error) {
            /*
             * Si on ne trouve plus de nouvelle lune, on a atteint le debut.
             */
            break;
        }
    }

    return nombreLunaisons;
}

function calculerNomMois(date) {
    const numeroMois = calculerNumeroMois(date);
    return MOIS[((numeroMois % 12) + 12) % 12];
}

function calculerNomMoisSuivant(date) {
    const numeroMois = calculerNumeroMois(date);
    const numeroMoisSuivant = numeroMois + 1;
    return MOIS[((numeroMoisSuivant % 12) + 12) % 12];
}

function extraireNomPlanete(nomJour) {
    return nomJour.replace(/^[^\s]+\s+Jour\s+/, "");
}

function calculerJourSuivant(date) {
    const dateSuivante = new Date(date.getTime() + 24 * 60 * 60 * 1000);
    const cycleJour = calculerJourCosmique(dateSuivante);
    return extraireNomPlanete(cycleJour.jour);
}

function calculerSemaineLunaire(date) {
    const phaseCourante = trouverPhaseLunaireCourante(date);

    return SEMAINES[phaseCourante.cle];
}

function calculerNombreJoursSemaine(date) {
    const phaseCourante = trouverPhaseLunaireCourante(date);
    return SEMAINES[phaseCourante.cle];
}


function calculerPhaseLunaire(date) {
    const phaseCourante = trouverPhaseLunaireCourante(date);

    return PHASES[phaseCourante.cle];
}

function calculerJourCosmique(date) {
    const phaseCourante = trouverPhaseLunaireCourante(date);
    const joursDepuisPhase = calculerJoursDepuis(phaseCourante, date);

    /*
     * La semaine recommence a chaque phase lunaire avec le Jour de Lune.
     * Les intervalles reels font environ 6 a 9 jours selon le mois lunaire.
     * Le Jour de Lune doit toujours tomber exactement sur la phase de lune.
     */

    /*
     * Calculer la position dans la semaine
     * Le Jour de Lune (position 0) est toujours sur la date de la phase
     */
    let position = joursDepuisPhase;

    /*
     * Limiter la position au nombre de jours dans la semaine
     */
    position = Math.max(0, Math.min(position, JOURS.length - 1));

    return {
        jour: JOURS[position],
        temps: TEMPS[position]
    };
}

function calculerEvenementsDuMoisLunaire(date) {
    const nouvelle = trouverDerniereNouvelleLune(date);
    const justeApresNouvelle = new Date(nouvelle.date.getTime() + 1000);
    const premierQuartier = trouverProchainEvenement(
        justeApresNouvelle,
        "premierQuartier"
    );
    const pleine = trouverProchainEvenement(
        premierQuartier.date,
        "pleine"
    );
    const dernierQuartier = trouverProchainEvenement(
        pleine.date,
        "dernierQuartier"
    );
    const prochaineNouvelleLune = trouverProchainEvenement(
        dernierQuartier.date,
        "nouvelle"
    );

    return {
        nouvelle,
        premierQuartier,
        pleine,
        dernierQuartier,
        prochaineNouvelleLune
    };
}

function calculerAnneeSolaire(date) {
    const dernierSolsticeHiver = trouverDernierSolsticeHiver(date);

    /*
     * L'an 1 commence au solstice d'hiver 2012.
     * L'an 2 commence au solstice d'hiver 2013, et ainsi de suite.
     * Pour les dates avant le solstice d'hiver 2012, les années sont négatives.
     */
    return dernierSolsticeHiver.anneeGregorienne - 2012;
}

function calculerSaison(date) {
    const dernierEvenementSolaire = trouverDernierEvenementSolaire(date);

    return SAISONS_PAR_EVENEMENT_SOLAIRE[dernierEvenementSolaire.cle];
}

function calculerCalendrierCosmique(date) {
    const numeroMois = calculerNumeroMois(date);
    const cycleJour = calculerJourCosmique(date);

    return {
        annee: calculerAnneeSolaire(date),
        mois: MOIS[((numeroMois % 12) + 12) % 12],
        jour: cycleJour.jour,
        temps: cycleJour.temps,
        saison: calculerSaison(date),
        semaine: calculerSemaineLunaire(date),
        phase: calculerPhaseLunaire(date),
        evenementsLunaires: {
            derniers: trouverDerniersQuartiers(date),
            mois: calculerEvenementsDuMoisLunaire(date),
            prochaineNouvelleLune: trouverProchaineNouvelleLune(date)
        },
        evenementsSolaires: {
            annee: calculerEvenementsSolairesDeLAnneeCosmique(date)
        }
    };
}

export {
    calculerCalendrierCosmique,
    calculerNomMois,
    calculerNomMoisSuivant,
    extraireNomPlanete,
    calculerJourSuivant,
    calculerNombreJoursSemaine
};
