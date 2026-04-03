/**
 * Utility to convert numbers to French words (Montant en toutes lettres)
 */

const units = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"];
const tens = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante-dix", "quatre-vingts", "quatre-vingt-dix"];
const specials = {
    11: "onze",
    12: "douze",
    13: "treize",
    14: "quatorze",
    15: "quinze",
    16: "seize",
};

function convertLessThanThousand(n: number, isLastSection: boolean): string {
    if (n === 0) return "";

    let result = "";

    // Hundreds
    const h = Math.floor(n / 100);
    if (h > 0) {
        if (h === 1) {
            result += "cent ";
        } else {
            // "deux cents" if it ends there, "deux cent dix" otherwise
            result += units[h] + " cent" + (n % 100 === 0 && isLastSection ? "s" : "") + " ";
        }
    }

    // Tens and Units
    const remainder = n % 100;
    if (remainder === 0) return result.trim();

    if (remainder < 10) {
        result += units[remainder];
    } else if (remainder >= 11 && remainder <= 16) {
        result += (specials as any)[remainder];
    } else if (remainder === 10) {
        result += "dix";
    } else {
        const t = Math.floor(remainder / 10);
        const u = remainder % 10;

        if (t === 7) { // 70-79: soixante-dix...
            if (u === 1) result += "soixante et onze";
            else if (u >= 2 && u <= 6) result += "soixante-" + (specials as any)[10 + u];
            else result += "soixante-" + (10 + u === 10 ? "dix" : (10 + u === 17 ? "dix-sept" : (10 + u === 18 ? "dix-huit" : "dix-neuf")));
        } else if (t === 9) { // 90-99: quatre-vingt-dix...
            result += "quatre-vingt-" + (u === 0 ? "dix" : (u === 1 ? "onze" : (u >= 2 && u <= 6 ? (specials as any)[10 + u] : (u === 7 ? "dix-sept" : (u === 8 ? "dix-huit" : "dix-neuf")))));
        } else if (t === 8) { // 80-89: quatre-vingts...
            result += "quatre-vingt" + (u === 0 ? "s" : "-" + units[u]);
        } else {
            result += tens[t] + (u === 1 ? " et un" : (u > 0 ? "-" + units[u] : ""));
        }
    }

    return result.trim();
}

/**
 * Converts a number to French words.
 * @param amount The numerical amount
 * @param currency The currency name (e.g. "dirhams")
 * @param subunit The subunit name (e.g. "centimes")
 */
export function amountToWordsFr(amount: number, currency: string = "dirhams", subunit: string = "centimes"): string {
    if (amount === 0) return "Zéro " + currency;

    const integerPart = Math.floor(amount);
    const decimalPart = Math.round((amount - Math.floor(amount)) * 100);

    let result = "";

    if (integerPart > 0) {
        const billions = Math.floor(integerPart / 1000000000);
        const millions = Math.floor((integerPart % 1000000000) / 1000000);
        const thousands = Math.floor((integerPart % 1000000) / 1000);
        const remainder = integerPart % 1000;

        if (billions > 0) {
            result += convertLessThanThousand(billions, false) + " milliard" + (billions > 1 ? "s" : "") + " ";
        }
        if (millions > 0) {
            result += convertLessThanThousand(millions, false) + " million" + (millions > 1 ? "s" : "") + " ";
        }
        if (thousands > 0) {
            if (thousands === 1) {
                result += "mille ";
            } else {
                result += convertLessThanThousand(thousands, false) + " mille ";
            }
        }
        if (remainder > 0 || result === "") {
            result += convertLessThanThousand(remainder, true);
        }

        const currencyStr = integerPart === 1 ? currency.replace(/s$/, "") : currency;
        result = result.trim() + " " + currencyStr;
    } else if (decimalPart > 0) {
        // No integer part, just start with zero if needed or skip
    }

    if (decimalPart > 0) {
        if (result !== "") result += " et ";
        const subunitStr = decimalPart === 1 ? subunit.replace(/s$/, "") : subunit;
        result += convertLessThanThousand(decimalPart, true) + " " + subunitStr;
    }

    if (result === "") return "Zéro " + currency;

    // Capitalize first letter
    return result.charAt(0).toUpperCase() + result.slice(1);
}
