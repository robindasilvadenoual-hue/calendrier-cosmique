const LATITUDE_PARIS = 48.85;
const LONGITUDE_PARIS = 2.35;

export async function obtenirTempsJournee(
    date = new Date(),
    latitude = LATITUDE_PARIS,
    longitude = LONGITUDE_PARIS
) {

    const dateISO =
        date.toISOString().split("T")[0];

    const url =
        `https://api.sunrise-sunset.org/json?lat=${latitude}&lng=${longitude}&date=${dateISO}&formatted=0`;

    const response =
        await fetch(url);

    const data =
        await response.json();

    const sunrise =
        new Date(
            data.results.sunrise
        );

    const zenith =
        new Date(
            data.results.solar_noon
        );

    const sunset =
        new Date(
            data.results.sunset
        );

    const nadir =
        new Date(
            zenith.getTime()
            +
            12 * 60 * 60 * 1000
        );

    const nextNadir =
        new Date(
            nadir.getTime()
            +
            24 * 60 * 60 * 1000
        );

    /*
     * Récupérer le crépuscule réel du jour suivant
     */
    const dateSuivante = new Date(date);
    dateSuivante.setDate(dateSuivante.getDate() + 1);
    const dateSuivanteISO = dateSuivante.toISOString().split("T")[0];

    const urlSuivante =
        `https://api.sunrise-sunset.org/json?lat=${latitude}&lng=${longitude}&date=${dateSuivanteISO}&formatted=0`;

    const responseSuivante =
        await fetch(urlSuivante);

    const dataSuivante =
        await responseSuivante.json();

    const nextSunset =
        new Date(
            dataSuivante.results.sunset
        );

    return {
        sunrise,
        zenith,
        sunset,
        nadir,
        nextNadir,
        nextSunset
    };
}

export function formatTime(date) {

    return date.toLocaleTimeString(
        [],
        {
            hour: "2-digit",
            minute: "2-digit"
        }
    );

}

export function calculerDateCosmique(
    maintenant,
    nadir
) {

    const adjustedDate =
        new Date(maintenant);

    if (maintenant > nadir) {

        adjustedDate.setDate(
            adjustedDate.getDate() + 1
        );

    }

    return adjustedDate;

}