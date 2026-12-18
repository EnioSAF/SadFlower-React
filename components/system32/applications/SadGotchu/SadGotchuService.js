import { requestStrapi, StrapiRequestError } from "../../../Tools/SignInOut/accountApi.js";
import { getToken } from "../../../Tools/SignInOut/strapitoken.js";

const ENDPOINT = "/sad-gotchus/me";
const WRITABLE_FIELDS = [
    "name", "age", "evolutionLine", "hunger", "happiness",
    "timeAtHundredHunger", "timeAtZeroHappiness", "isSleeping",
    "isFinalStage", "stage", "lastInteractionTime",
];
let pending = Promise.resolve();

function requestPet(token, options) {
    // Let a closing window finish its save before a reopened window reads the pet.
    const operation = pending.then(async () => {
        if (!token || getToken() !== token) throw new StrapiRequestError(401);
        const result = await requestStrapi(ENDPOINT, { ...options, token });
        if (result?.data === null && options.method === "GET") return null;

        const pet = result?.data;
        if (!pet?.id || !pet.attributes || Array.isArray(pet.attributes) || typeof pet.attributes !== "object") {
            throw new Error("Réponse SadGotchu invalide.");
        }
        return pet;
    });
    pending = operation.catch(() => {});
    return operation;
}

function writePet(method, token, values, keepalive) {
    const data = Object.fromEntries(WRITABLE_FIELDS
        .filter((field) => values[field] !== undefined)
        .map((field) => [field, values[field]]));
    return requestPet(token, { method, body: { data }, keepalive });
}

const SadGotchuService = {
    fetchSadGotchu(token, signal) {
        return requestPet(token, { method: "GET", signal });
    },
    createSadGotchu(token, values) {
        return writePet("POST", token, values);
    },
    updateSadGotchu(token, values, { keepalive } = {}) {
        return writePet("PUT", token, values, keepalive);
    },
    deleteSadGotchu(token) {
        return requestPet(token, { method: "DELETE" });
    },
};

export default SadGotchuService;
