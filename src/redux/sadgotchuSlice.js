import { createSlice } from "@reduxjs/toolkit";
import { evolutionTree, determineNextStage } from "../../components/system32/applications/SadGotchu/EvolutionTree.js";

const initialState = {
    id: null,
    name: "",
    stage: "oeuf",
    age: 0,
    evolutionLine: null,
    hasPoop: false,
    isSick: false,
    hunger: 50,
    happiness: 50,
    timeAtHundredHunger: 0,
    timeAtZeroHappiness: 0,
    isSleeping: false,
    isFinalStage: false,
    lastInteractionTime: 0,
};

const isFinal = (stage) => stage === "ange" || stage === "demon";
const clampNeeds = (value) => Math.min(100, Math.max(0, Math.round(value)));

function finiteNumber(value, fallback) {
    if (value == null || value === "") return fallback;
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
}

const sadGotchuSlice = createSlice({
    name: "SadGotchu",
    initialState,
    reducers: {
        resetSadGotchu: () => initialState,
        setSadGotchu: (_, { payload: { id, attributes } }) => {
            const stage = Object.hasOwn(evolutionTree, attributes.stage) || isFinal(attributes.stage)
                ? attributes.stage
                : initialState.stage;
            return {
                ...initialState,
                id,
                stage,
                name: attributes.name ?? initialState.name,
                age: Math.max(0, finiteNumber(attributes.age, initialState.age)),
                evolutionLine: attributes.evolutionLine ?? initialState.evolutionLine,
                hunger: clampNeeds(finiteNumber(attributes.hunger, initialState.hunger)),
                happiness: clampNeeds(finiteNumber(attributes.happiness, initialState.happiness)),
                timeAtHundredHunger: finiteNumber(attributes.timeAtHundredHunger, 0),
                timeAtZeroHappiness: finiteNumber(attributes.timeAtZeroHappiness, 0),
                isSleeping: attributes.isSleeping === true,
                isFinalStage: attributes.isFinalStage === true || isFinal(stage),
                lastInteractionTime: finiteNumber(attributes.lastInteractionTime, 0),
            };
        },
        incrementAge: (state, { payload = 1 }) => {
            state.age = Number((state.age + payload).toFixed(12));
        },
        setStage: (state, { payload }) => {
            state.stage = payload;
            state.isFinalStage = isFinal(payload);
        },
        setEvolutionLine: (state, { payload }) => {
            state.evolutionLine = payload;
        },
        setHasPoop: (state, { payload }) => {
            state.hasPoop = payload;
        },
        setIsSick: (state, { payload }) => {
            state.isSick = payload;
        },
        adjustHunger: (state, { payload }) => {
            state.hunger = clampNeeds(state.hunger + payload);
        },
        adjustHappiness: (state, { payload }) => {
            state.happiness = clampNeeds(state.happiness + payload);
        },
        setTimeAtHundredHunger: (state, { payload }) => {
            state.timeAtHundredHunger = payload;
        },
        setTimeAtZeroHappiness: (state, { payload }) => {
            state.timeAtZeroHappiness = payload;
        },
        setIsSleeping: (state, { payload }) => {
            state.isSleeping = payload;
        },
    },
});

export const {
    resetSadGotchu,
    setSadGotchu,
    incrementAge,
    setStage,
    setEvolutionLine,
    setHasPoop,
    setIsSick,
    adjustHunger,
    adjustHappiness,
    setTimeAtHundredHunger,
    setTimeAtZeroHappiness,
    setIsSleeping,
} = sadGotchuSlice.actions;

export const adjustStateBasedOnTimeElapsed = (timeElapsed) => (dispatch, getState) => {
    const { stage, hunger, happiness, age, timeAtHundredHunger, timeAtZeroHappiness, isFinalStage, evolutionLine } = getState().sadGotchu;
    const stageConfig = evolutionTree[stage];
    if (!stageConfig || isFinalStage || timeElapsed <= 0) return;

    const timeInMinutes = timeElapsed / 60000;
    dispatch(incrementAge(timeInMinutes / 720));
    const { hungerIncrement, happinessDecrement, updateInterval } = stageConfig.needsUpdate;
    const periods = timeElapsed / updateInterval;
    dispatch(adjustHunger(hungerIncrement * periods));
    dispatch(adjustHappiness(-happinessDecrement * periods));

    const evolution = determineNextStage(stage, age, happiness, hunger, evolutionLine);
    if (evolution?.type) {
        dispatch(setStage(evolution.type));
        if (evolution.evolutionLine) dispatch(setEvolutionLine(evolution.evolutionLine));
    }

    const now = Date.now();
    const deathThreshold = 12 * 60 * 60 * 1000;
    if ((hunger === 100 && timeAtHundredHunger && now - timeAtHundredHunger >= deathThreshold)
        || (happiness === 0 && timeAtZeroHappiness && now - timeAtZeroHappiness >= deathThreshold)) {
        dispatch(setStage("demon"));
    }
    dispatch(setTimeAtHundredHunger(hunger === 100 ? timeAtHundredHunger || now : 0));
    dispatch(setTimeAtZeroHappiness(happiness === 0 ? timeAtZeroHappiness || now : 0));
};

export default sadGotchuSlice.reducer;
