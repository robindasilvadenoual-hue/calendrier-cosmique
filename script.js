import {
    obtenirTempsJournee,
    formatTime
}
from "./tempsJournee.js";

let estModeMobile = false;
let estModeSombre = false;

function estMobile() {
    return window.innerWidth <= 768;
}

function definirModeMobileParDefaut() {
    if (estMobile()) {
        estModeMobile = true;
        document.body.classList.add('mobile-mode');
        document.getElementById('modeMobile').textContent = '💻';
    }
}

function basculerModeMobile() {
    estModeMobile = !estModeMobile;
    document.body.classList.toggle('mobile-mode', estModeMobile);
    document.getElementById('modeMobile').textContent = estModeMobile ? '💻' : '📱';
}

function basculerModeTheme() {
    estModeSombre = !estModeSombre;
    document.body.classList.toggle('dark-mode', estModeSombre);
    document.getElementById('modeTheme').textContent = estModeSombre ? '☀️' : '🌙';
}

function definirModeThemeParDefaut() {
    estModeSombre = true;
    document.body.classList.add('dark-mode');
    document.getElementById('modeTheme').textContent = '☀️';
}

async function afficherTempsJournee(date, cosmique) {

    const temps =
        await obtenirTempsJournee(date);

    const planeteCourante = extraireNomPlanete(cosmique.jour);
    const planeteSuivante = calculerJourSuivant(date);

    document.getElementById(
        "tempsJourneePlaceholder"
    ).innerHTML = `

        <h2>Prières</h2>
        <div class="espace"></div>
        <p><strong>🌇 Crépuscule ${planeteCourante}</strong></p>
        <p>${formatTime(temps.sunset)}</p>
        <div class="espace"></div>
        <p><strong>🌑 Nadir ${planeteCourante}</strong></p>
        <p>${formatTime(temps.nadir)}</p>
        <div class="espace"></div>
        <p><strong>🌅 Aube ${planeteCourante}</strong></p>
        <p>${formatTime(temps.sunrise)}</p>
        <div class="espace"></div>
        <p><strong>☀️ Zénith ${planeteCourante}</strong></p>
        <p>${formatTime(temps.zenith)}</p>
        <div class="espace"></div>
        <p><strong>🌇 Crépuscule ${planeteSuivante}</strong></p>
        <p>${formatTime(temps.nextSunset)}</p>
    `;
}

import {
    MOIS,
    EMOJIS_MOIS
} from "./constantes.js";

import {
    calculerCalendrierCosmique,
    calculerNomMois,
    calculerNomMoisSuivant,
    extraireNomPlanete,
    calculerJourSuivant,
    calculerNombreJoursSemaine
} from "./calendrier.js";

function obtenirEmojiMois(nomMois) {
    const index = MOIS.indexOf(nomMois);
    if (index !== -1) {
        return EMOJIS_MOIS[index];
    }
    return "";
}

const NOMS_MOIS_GREGORIENS = [
    "Janvier",
    "Février",
    "Mars",
    "Avril",
    "Mai",
    "Juin",
    "Juillet",
    "Août",
    "Septembre",
    "Octobre",
    "Novembre",
    "Décembre"
];

function formaterDate(date) {
    const jour = date.getDate();
    const mois = NOMS_MOIS_GREGORIENS[date.getMonth()];
    const annee = date.getFullYear();

    return `${jour} ${mois} ${annee}`;
}

function creerOption(valeur, texte, selecteur) {
    const option = document.createElement("option");

    option.value = valeur;
    option.textContent = texte;

    selecteur.appendChild(option);
}

function remplirSelecteurs() {
    const jour = document.getElementById("jour");
    const mois = document.getElementById("mois");
    const annee = document.getElementById("annee");

    for (let i = 1; i <= 31; i++) {
        creerOption(i, i, jour);
    }

    for (let i = 1; i <= 12; i++) {
        creerOption(i, NOMS_MOIS_GREGORIENS[i - 1], mois);
    }

    for (let i = 1900; i <= 2100; i++) {
        creerOption(i, i, annee);
    }
}

function selectionnerDate(date) {
    document.getElementById("jour").value = date.getDate();
    document.getElementById("mois").value = date.getMonth() + 1;
    document.getElementById("annee").value = date.getFullYear();
}

function decalerDate(nombreDeJours) {

    const date = lireDateChoisie();

    date.setDate(
        date.getDate() + nombreDeJours
    );

    selectionnerDate(date);

    traduireDate();
}

function revenirAujourdhui() {
    selectionnerDate(new Date());
    traduireDate();
}

function initialiser() {
    const boutonAujourdhui =
    document.getElementById("aujourdhui");

const boutonTraduire =
    document.getElementById("traduire");

const boutonPrecedent =
    document.getElementById("precedent");

const boutonSuivant =
    document.getElementById("suivant");

const boutonModeMobile =
    document.getElementById("modeMobile");

const boutonModeTheme =
    document.getElementById("modeTheme");

    remplirSelecteurs();
    selectionnerDate(new Date());

    boutonAujourdhui.addEventListener("click", revenirAujourdhui);
    boutonTraduire.addEventListener("click", traduireDate);

    boutonModeMobile.addEventListener("click", basculerModeMobile);
    boutonModeTheme.addEventListener("click", basculerModeTheme);

    definirModeMobileParDefaut();
    traduireDate();
    definirModeThemeParDefaut();

    boutonPrecedent.addEventListener(
    "click",
    () => decalerDate(-1)

);

boutonSuivant.addEventListener(
    "click",
    () => decalerDate(1)
);


}

function lireDateChoisie() {
    const jour = Number(document.getElementById("jour").value);
    const mois = Number(document.getElementById("mois").value);
    const annee = Number(document.getElementById("annee").value);

    /*
     * L'utilisateur choisit une date, pas une heure precise.
     * On regarde donc la fin de cette journee : si une phase lunaire arrive
     * pendant la date choisie, elle compte deja pour cette date.
     */
    return new Date(
        annee,
        mois - 1,
        jour,
        23,
        59,
        59
    );
}

function traduireDate() {
    const date = lireDateChoisie();

    /*
     * Valider que la date existe réellement (ex: 31 juin n'existe pas)
     */
    const jour = Number(document.getElementById("jour").value);
    const mois = Number(document.getElementById("mois").value);
    const annee = Number(document.getElementById("annee").value);

    const dateTestee = new Date(annee, mois - 1, jour);

    if (dateTestee.getDate() !== jour || dateTestee.getMonth() !== mois - 1) {
        document.getElementById("resultat").innerHTML = `
            <h2 style="color: red;">Erreur</h2>
            <p style="color: red;">La date ${jour}/${mois}/${annee} n'existe pas espèce de débile.</p>
        `;
        return;
    }

    try {
        /*
         * Sauvegarder le contenu actuel du bloc Prières pour éviter qu'il ne disparaisse
         */
        const oldPrayerContent = document.getElementById("tempsJourneePlaceholder")?.innerHTML || "";

        const cosmique = calculerCalendrierCosmique(date);
        const moisLunaire = cosmique.evenementsLunaires.mois;
        const anneeSolaire = cosmique.evenementsSolaires.annee;

        const moisProchaineNouvelleLune = calculerNomMoisSuivant(date);
        const emojiMois = obtenirEmojiMois(cosmique.mois);
        const emojiMoisSuivant = obtenirEmojiMois(moisProchaineNouvelleLune);

        const semaine = calculerNombreJoursSemaine(date);

        document.getElementById("resultat").innerHTML = `

<div class="grilleCosmique">

    <div class="blocCosmique">

        <h2>Date</h2>
        <div class="espace"></div>
        <p><strong>${cosmique.jour}</strong></p>
        <div class="espace"></div>
        <p><strong>${semaine}</strong></p>
        <div class="espace"></div>
        <p><strong>${emojiMois} Mois ${cosmique.mois}</strong></p>
        <div class="espace"></div>
        <p><strong>${cosmique.saison} de l'an ${cosmique.annee}</strong></p>
        <div class="espace"></div>
        <p><strong>${cosmique.temps}</strong></p>

    </div>

    <div class="blocCosmique">

        <div id="tempsJourneePlaceholder">${oldPrayerContent}</div>

    </div>

    <div class="blocCosmique">

        <h2>Lunes</h2>
        <div class="espace"></div>
        <p><strong>🌑 Eraë ${cosmique.mois}</strong></p>
        <p>${formaterDate(moisLunaire.nouvelle.date)}</p>
        <div class="espace"></div>
        <p><strong>🌓 Ason-ya ${cosmique.mois}</strong></p>
        <p>${formaterDate(moisLunaire.premierQuartier.date)}</p>
        <div class="espace"></div>
        <p><strong>🌕 Ben-ase ${cosmique.mois}</strong></p>
        <p>${formaterDate(moisLunaire.pleine.date)}</p>
        <div class="espace"></div>
        <p><strong>🌗 Ebla ${cosmique.mois}</strong></p>
        <p>${formaterDate(moisLunaire.dernierQuartier.date)}</p>
        <div class="espace"></div>
        <p><strong>🌑 Eraë ${moisProchaineNouvelleLune}</strong></p>
        <p>${formaterDate(moisLunaire.prochaineNouvelleLune.date)}</p>

    </div>

    <div class="blocCosmique">

        <h2>Fêtes Solaires</h2>

        <div class="espace"></div>

        <p><strong>❄️ Nârel ${cosmique.annee}</strong></p>
        <p>${formaterDate(anneeSolaire.solsticeHiver.date)}</p>
        <div class="espace"></div>
        <p><strong>🌸 Melkiel ${cosmique.annee}</strong></p>
        <p>${formaterDate(anneeSolaire.equinoxePrintemps.date)}</p>
        <div class="espace"></div>
        <p><strong>☀️ Helimelek ${cosmique.annee}</strong></p>
        <p>${formaterDate(anneeSolaire.solsticeEte.date)}</p>
        <div class="espace"></div>
        <p><strong>🍂 Mele'eyel ${cosmique.annee}</strong></p>
        <p>${formaterDate(anneeSolaire.equinoxeAutomne.date)}</p>
        <div class="espace"></div>
        <p><strong>❄️ Nârel ${cosmique.annee + 1}</strong></p>
        <p>${formaterDate(anneeSolaire.solsticeHiverSuivant.date)}</p>

    </div>

</div>

`;
        afficherTempsJournee(date, cosmique);
    } catch (error) {
        document.getElementById("resultat").innerHTML = `
            <h2 style="color: red;">Erreur</h2>
            <p style="color: red;">${error.message}</p>
        `;
    }
}

if (typeof document !== "undefined") {
    initialiser();
}