import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { useAuthContext } from '@/context/AuthContext';
import { getToken } from '@/components/Tools/SignInOut/strapitoken';
import SadGotchuService from '@/components/system32/applications/SadGotchu/SadGotchuService';
import {
    incrementAge,
    setStage,
    adjustHunger,
    adjustHappiness,
    setTimeAtHundredHunger,
    setTimeAtZeroHappiness,
    setHasPoop,
    setIsSick,
    setIsSleeping,
    setEvolutionLine,
    adjustStateBasedOnTimeElapsed,
    resetSadGotchu,
    setSadGotchu
} from 'src/redux/sadgotchuSlice.js';
import { evolutionTree, determineNextStage } from './EvolutionTree';

import styles from "styles/system32/applications/SadGotchu/tamagotchi.module.sass";

    // Sprites pour chaque stade en export pour d'autres composants
    export const sprites = {
        oeuf: '/SadGotchu/tamas/egg(enio).png',
        bébé: '/SadGotchu/tamas/baby/baby(enio).png',
        enfant: '/SadGotchu/tamas/child/child(enio).png',
        adulteGood: '/SadGotchu/tamas/adult/adult(good-julie).png',
        adulteBad: '/SadGotchu/tamas/adult/adult(bad-enio).png',
        vieux: '/SadGotchu/tamas/old/old(enio-tama).png',
        ange: '/SadGotchu/tamas/death/gooddeath(enio).png',
        demon: '/SadGotchu/tamas/death/baddeath(enio).png',
    };

const TamagotchiCore = ({ currentMenu }) => {
    const dispatch = useDispatch();
    const store = useStore();
    const { token, endSession } = useAuthContext();
    const {
        id,
        name,
        stage,
        age,
        evolutionLine,
        hunger,
        happiness,
        hasPoop,
        isSick,
        isSleeping,
        isFinalStage,
        timeAtHundredHunger,
        timeAtZeroHappiness,
    } = useSelector((state) => state.sadGotchu);

    const extraSprites = {
        sick: '/SadGotchu/tamas/other/sick.png',
        hungry: '/SadGotchu/tamas/other/hungry.png',
        poop: '/SadGotchu/tamas/other/poop.png',
    };

    const getAnimationClass = (stage) => {
        switch (stage) {
            case 'bébé':
                return 'animation-bebe';
            case 'adulteGood':
                return 'animation-adulte';
            // Ajoutez d'autres cas selon vos stages
            default:
                return ''; // Pas d'animation par défaut
        }
    };

    const [isReady, setIsReady] = useState(false);
    const [isMutating, setIsMutating] = useState(false);
    const [error, setError] = useState('');
    const [loadAttempt, setLoadAttempt] = useState(0);
    const lifetime = useRef(null);
    const loadedId = useRef(null);
    const poopTimer = useRef(null);

    useEffect(() => {
        const controller = new AbortController();
        lifetime.current = controller;
        dispatch(resetSadGotchu());
        setIsReady(false);
        setError('');

        const isCurrent = () => !controller.signal.aborted && getToken() === token;

        function handleSessionError(error) {
            if (isCurrent() && [401, 403].includes(error.status)) {
                endSession(token);
                return true;
            }
            return false;
        }

        async function initialize() {
            try {
                const pet = await SadGotchuService.fetchSadGotchu(token, controller.signal);
                if (!isCurrent()) return;

                if (pet) {
                    dispatch(setSadGotchu(pet));
                    loadedId.current = pet.id;
                    const { lastInteractionTime } = store.getState().sadGotchu;
                    if (lastInteractionTime > 0) {
                        dispatch(adjustStateBasedOnTimeElapsed(Date.now() - lastInteractionTime));
                    }
                }
                setIsReady(true);
            } catch (error) {
                if (isCurrent() && !handleSessionError(error)) {
                    setError('Impossible de charger ton SadGotchu.');
                }
            }
        }

        async function save(keepalive = false) {
            const pet = store.getState().sadGotchu;
            if (!token || getToken() !== token || !loadedId.current || pet.id !== loadedId.current) return;

            try {
                await SadGotchuService.updateSadGotchu(token, {
                    ...pet,
                    lastInteractionTime: Date.now(),
                }, { keepalive });
            } catch (error) {
                if (!isCurrent() || handleSessionError(error)) return;
                if (error.status === 404) {
                    loadedId.current = null;
                    dispatch(resetSadGotchu());
                } else {
                    setError('Impossible de sauvegarder ton SadGotchu.');
                }
            }
        }

        initialize();
        const interval = setInterval(save, 60000);
        const handlePageHide = () => save(true);
        window.addEventListener('pagehide', handlePageHide);
        return () => {
            controller.abort();
            clearInterval(interval);
            clearTimeout(poopTimer.current);
            window.removeEventListener('pagehide', handlePageHide);
            save(true);
            loadedId.current = null;
            dispatch(resetSadGotchu());
        };
    }, [dispatch, endSession, loadAttempt, store, token]);

    // FONCTION d'interval / Check-Intéractions / Passage du temps

    // Simulation du temps qui passe
    useEffect(() => {
        const evolutionInterval = setInterval(() => {
            if (!isFinalStage || stage === 'oeuf') { // Assurez-vous que l'âge s'incrémente même pour l'œuf
                dispatch(incrementAge());

                // Utilise l'état actuel depuis Redux pour la logique d'évolution
                const evolutionResult = determineNextStage(stage, age, happiness, hunger, evolutionLine);
                if (evolutionResult) {
                    dispatch(setStage(evolutionResult.type)); // Dispatch l'action pour changer le stage
                    dispatch(setEvolutionLine(evolutionResult.evolutionLine)); // Dispatch l'action pour changer la ligne d'évolution
                }
            }
        }, 86400000); // 24 heures en millisecondes pour simuler le passage d'un "jour" dans le jeu
        return () => clearInterval(evolutionInterval);
    }, [dispatch, stage, age, happiness, hunger, evolutionLine, isFinalStage]);

    // Ce useEffect gère la mise à jour régulière de la faim et du bonheur
    useEffect(() => {
        const needsUpdateInterval = setInterval(() => {
            const currentTime = Date.now();
            const currentNeedsUpdate = evolutionTree[stage]?.needsUpdate;
            if (currentNeedsUpdate && !isSleeping && !isFinalStage) {
                const hungerAdjustment = Math.round(currentNeedsUpdate.hungerIncrement);
                const happinessAdjustment = Math.round(-currentNeedsUpdate.happinessDecrement);
                dispatch(adjustHunger(hungerAdjustment));
                dispatch(adjustHappiness(happinessAdjustment));
            }

            // Si la faim est à 100 et que timeAtHundredHunger n'est pas défini, ou si le bonheur est à 0 et que timeAtZeroHappiness n'est pas défini,
            // enregistrez le timestamp actuel. Sinon, vérifiez si 12 heures se sont écoulées pour déclencher la mort.
            if (hunger === 100 && timeAtHundredHunger === 0) {
                dispatch(setTimeAtHundredHunger(currentTime));
            } else if (hunger < 100) {
                dispatch(setTimeAtHundredHunger(0));
            }

            if (happiness === 0 && timeAtZeroHappiness === 0) {
                dispatch(setTimeAtZeroHappiness(currentTime));
            } else if (happiness > 0) {
                dispatch(setTimeAtZeroHappiness(0));
            }

            // Vérifiez si 12 heures se sont écoulées depuis que la faim est à 100 ou le bonheur à 0
            if ((timeAtHundredHunger && currentTime - timeAtHundredHunger >= 12 * 3600000) ||
                (timeAtZeroHappiness && currentTime - timeAtZeroHappiness >= 12 * 3600000)) {
                dispatch(setStage('demon')); // Marquez comme mort
                dispatch(setTimeAtHundredHunger(0));
                dispatch(setTimeAtZeroHappiness(0));
            }

        }, evolutionTree[stage]?.needsUpdate?.updateInterval ?? 60000);

        return () => clearInterval(needsUpdateInterval);
    }, [dispatch, stage, hunger, happiness, timeAtHundredHunger, timeAtZeroHappiness, isSleeping, isFinalStage]);

    const [newName, setNewName] = useState('');
    const showNameForm = isReady && !name && stage === 'oeuf';

    function handleActionError(error, message) {
        if ([401, 403].includes(error.status)) endSession(token);
        else setError(message);
    }

    async function handleNameSubmit(event) {
        event.preventDefault();
        const trimmedName = newName.trim();
        if (!trimmedName || isMutating || getToken() !== token) return;

        const controller = lifetime.current;
        const isCurrent = () => !controller.signal.aborted && getToken() === token;
        setIsMutating(true);
        setError('');
        try {
            let pet;
            if (id) {
                pet = await SadGotchuService.updateSadGotchu(token, { name: trimmedName });
            } else {
                try {
                    pet = await SadGotchuService.createSadGotchu(token, {
                        ...store.getState().sadGotchu,
                        name: trimmedName,
                        lastInteractionTime: Date.now(),
                    });
                } catch (error) {
                    if (error.status !== 409) throw error;
                    pet = await SadGotchuService.fetchSadGotchu(token, controller.signal);
                    if (!pet) throw error;
                }
            }
            if (!isCurrent()) return;
            dispatch(setSadGotchu(pet));
            loadedId.current = pet.id;
            setNewName('');
        } catch (error) {
            if (isCurrent()) handleActionError(error, 'Impossible de nommer ton SadGotchu.');
        } finally {
            if (isCurrent()) setIsMutating(false);
        }
    }

    async function resetPet() {
        if (isMutating || getToken() !== token || !window.confirm('Es-tu sûr de vouloir réinitialiser ton SadGotchu ?')) return;

        const controller = lifetime.current;
        const isCurrent = () => !controller.signal.aborted && getToken() === token;
        const previousId = loadedId.current;
        loadedId.current = null;
        setIsMutating(true);
        setError('');
        try {
            await SadGotchuService.deleteSadGotchu(token);
        } catch (error) {
            if (error.status !== 404) {
                if (isCurrent()) {
                    loadedId.current = previousId;
                    handleActionError(error, 'Impossible de réinitialiser ton SadGotchu.');
                }
                return;
            }
        } finally {
            if (isCurrent()) setIsMutating(false);
        }
        if (isCurrent()) {
            clearTimeout(poopTimer.current);
            dispatch(resetSadGotchu());
            setNewName('');
        }
    }

    const feed = () => {
        if (isSleeping || isFinalStage) return;
        dispatch(adjustHunger(-30));
        const frequency = evolutionTree[stage]?.poopFrequency;
        if (frequency && !poopTimer.current) {
            const [min, max] = frequency;
            poopTimer.current = setTimeout(() => {
                poopTimer.current = null;
                dispatch(setHasPoop(true));
            }, Math.random() * (max - min) + min);
        }
    };

    const play = () => {
        if (isSleeping || isFinalStage) return;
        dispatch(adjustHappiness(30));
    };

    // Pour les maladies et le caca
    useEffect(() => {
        const checkSickness = () => {
            // Vérifie aussi que le Tamagotchi n'est pas dans un état final
            if (evolutionTree[stage] && stage !== "ange" && stage !== "démon" && Math.random() < evolutionTree[stage].sicknessChance) {
                dispatch(setIsSick(true));
            }
        };
        const sicknessCheckInterval = setInterval(checkSickness, 3600000); // Toutes les heures
        return () => clearInterval(sicknessCheckInterval);
    }, [dispatch, stage]);

    // Utilisez useEffect pour surveiller hasPoop
    useEffect(() => {
        let sicknessTimer;
        let deathTimer;

        if (hasPoop) {
            // Démarrer un timer pour marquer comme malade si le "poop" n'est pas nettoyé en 1 heure
            sicknessTimer = setTimeout(() => {
                dispatch(setIsSick(true));

                // Démarrer un autre timer pour la mort si pas soigné en 24 heures
                deathTimer = setTimeout(() => {
                    if (isSick) { // Vérifier si toujours malade
                        dispatch(setStage('demon')); // Passer au stade "démon"
                    }
                }, 3600000 * 24); // 24 heures
            }, 3600000); // 1 heure
        }

        // Nettoyage : s'assurer d'annuler les timers si le composant est démonté ou si les conditions changent
        return () => {
            clearTimeout(sicknessTimer);
            clearTimeout(deathTimer);
        };
    }, [dispatch, hasPoop, isSick]);


    // Fonction pour déterminer si le Tamagotchi devrait être endormi
    const checkIfSleeping = (stage) => {
        const currentHour = new Date().getHours();
        const sleepStartTimes = { bébé: 19, enfant: 20, adulte: 23, vieux: 20 };
        const sleepEndTimes = { bébé: 7, enfant: 8, adulte: 10, vieux: 9 }; // Supposons que tous se réveillent à 8h pour simplifier

        const sleepStartTime = sleepStartTimes[stage] || 22;
        const sleepEndTime = sleepEndTimes[stage] || 8;

        if (currentHour >= sleepStartTime || currentHour < sleepEndTime) {
            return true; // Le Tamagotchi dort
        }
        return false; // Le Tamagotchi est éveillé
    };

// Mettre à jour l'état de sommeil en fonction du stade et de l'heure
useEffect(() => {
    const updateSleepStatus = () => {
        if (isReady && id) {
            const sleeping = checkIfSleeping(stage);
            dispatch(setIsSleeping(sleeping));
        }
    };

    updateSleepStatus(); // Appeler immédiatement au montage, mais seulement exécuté si les données sont chargées
    const interval = setInterval(updateSleepStatus, 60000); // Et ensuite toutes les minutes

    return () => clearInterval(interval); // Nettoyage à la désinscription
}, [dispatch, stage, isReady, id]);

    // Désactivation des boutons et ajustement des sprites si endormi
    const getSprite = () => {
        if (isSleeping) return `/SadGotchu/tamas/dodo.png`;

        let spritePath = sprites[stage]; // Utilisez le sprite par défaut en premier

        // Ajustez le chemin en fonction du bonheur
        if (happiness > 80) {
            spritePath = `/SadGotchu/tamas/happy/happy-${stage}.png`;
        } else if (happiness < 40 || hunger > 50) {
            spritePath = `/SadGotchu/tamas/sad/sad-${stage}.png`;
        }

        return spritePath;
    };


    return (
        <div className={styles.tamagotchiCore}>
            {showNameForm && (
                <form onSubmit={handleNameSubmit} className={styles.nameForm}>
                    <label htmlFor="sadGotchuName">Nomme ton SadGotchu :</label>
                    <input
                        id="sadGotchuName"
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        required
                    />
                    <button type="submit">Nommer</button>
                </form>
            )}
            {currentMenu === 'core' && (
                <>
                    <Image
                        src={getSprite()}
                        alt="Tamagotchi"
                        className={`${isSleeping ? styles.dodoSprite : ''} ${isSleeping ? '' : styles[getAnimationClass(stage)]}]}`}
                        width={isSleeping ? '800' : '447'}
                        height={isSleeping ? '500' : '360'}
                        onDragStart={(e) => e.preventDefault()}
                    />
                    {/* Conditionnellement rendre les extras basé sur isFinalStage */}
                    {!isFinalStage && (
                        <>
                            {isSick && <img src={extraSprites.sick} alt="Sick" className={styles.extraSpritesick} />}
                            {hunger > 50 && <img src={extraSprites.hungry} alt="Hungry" className={styles.extraSpritehungry} />}
                            {hasPoop && <img src={extraSprites.poop} alt="Poop" className={styles.extraSpritepoop} />}
                        </>
                    )}
                </>
            )}
            {currentMenu === 'stats' && (
                <div className={styles.tamagotchiMenu}>
                    <div className={styles.tamagotchiStats}>
                        <p>{name || 'SadGotchu'}</p>
                        <p>Stade: {stage}</p>
                        <p>Âge: {Math.floor(age)} ans</p>
                    </div>
                    {/* Afficher les stats uniquement si ce n'est pas le stage final */}
                    {!isFinalStage && stage !== 'oeuf' && !isSleeping && (
                        <div className={styles.statsContainer}>
                            <div className={styles.statItem}>
                                <p>Nourriture: </p>
                                <div className={styles.statBarContainer}>
                                    <div className={styles.statBar} style={{ width: `${100 - hunger}%` }}></div>
                                </div>
                            </div>
                            <div className={styles.statItem}>
                                <p>Bonheur: </p>
                                <div className={styles.statBarContainer}>
                                    <div className={styles.statBar} style={{ width: `${happiness}%` }}></div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
            {currentMenu === 'actions' && (
                <div className={styles.menuButtonsContainer}>
                    <div className={styles.menuButtonsGroup}>
                        <button className={styles.menuButtons} onClick={feed}>Nourrir</button>
                        <button className={styles.menuButtons} onClick={play}>Jouer</button>
                    </div>
                    <div className={styles.menuButtonsGroup}>
                        <button className={styles.menuButtons} onClick={() => dispatch(setHasPoop(false))} disabled={!hasPoop || isFinalStage}>Nettoyer</button>
                        <button className={styles.menuButtons} onClick={() => dispatch(setIsSick(false))} disabled={!isSick || isFinalStage}>Soigner</button>
                    </div>
                    <div className={styles.menuButtonsReset}>
                        <button className={styles.menuButtonsReset} onClick={resetPet} disabled={!id || isMutating}>Réinitialiser</button>
                    </div>
                </div>
            )}
        </div>
    )
};

export default TamagotchiCore;
