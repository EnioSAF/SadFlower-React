import React, { Fragment, useEffect, useRef, useState } from "react";
import { Rnd } from "react-rnd";
import { useZIndex } from "/components/Tools/ZIndexContext";
import { authenticate } from "@/components/Tools/SignInOut/accountApi";
import { useAuthContext } from "@/context/AuthContext";

import "98.css";
const SignUp = ({
  closeWindow,
  switchToSignIn,
}) => {
  const { startSession } = useAuthContext();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);

  // Pour gérer le Z-index
  const { bringToFront, zIndex: globalZIndex } = useZIndex();
  const [zIndex, setZIndex] = useState(globalZIndex);

  const updateZIndex = () => {
    const newZIndex = bringToFront(); // Cette fonction devrait maintenant te retourner et setter le nouveau Z-index global
    setZIndex(newZIndex); // Met à jour le Z-index local avec la nouvelle valeur
  };

  const onFinish = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;

    setIsLoading(true);
    setError("");
    try {
      const session = await authenticate({
        username: formData.get("username"),
        email: formData.get("email"),
        password: formData.get("password"),
      }, {
        register: true,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (!session.token) {
        alert("Confirme ton adresse e-mail pour pouvoir te connecter.");
        switchToSignIn();
        return;
      }
      startSession(session);
      alert(`Bienvenue dans le SadFlower HUB ${session.user.username} !`);
      closeWindow();
    } catch (error) {
      if (!controller.signal.aborted) {
        setError([400, 409].includes(error.status)
          ? "Inscription refusée. Vérifie les informations saisies."
          : "Inscription indisponible. Réessaie.");
      }
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
    }
  };

  // Fonction pour vérifier la taille de l'écran
  const isMobileScreen = () => window.innerWidth <= 600;

  // Fonction pour centrer la fenêtre
  const getCenterPosition = () => {
    if (isMobileScreen()) {
      // Sur un écran de téléphone, centre la fenêtre
      const windowWidth = window.innerWidth * 0.8; // 80% de la largeur de l'écran
      const windowHeight = window.innerHeight * 0.8; // 80% de la hauteur de l'écran
      const x = (window.innerWidth - windowWidth) / 2;
      const y = (window.innerHeight - windowHeight) / 2;
      return { x, y, width: windowWidth, height: windowHeight };
    } else {
      // Sur un écran de PC, place la fenêtre de manière aléatoire
      const windowWidth = window.innerWidth * 0.5; // 50% de la largeur de l'écran
      const windowHeight = window.innerHeight * 0.5; // 50% de la hauteur de l'écran
      const x = Math.random() * (window.innerWidth - windowWidth);
      const y = Math.random() * (window.innerHeight - windowHeight);
      return { x, y, width: windowWidth, height: windowHeight };
    }
  };

  return (
    <Rnd
      style={{
        zIndex: zIndex
      }}
      default={{
        ...getCenterPosition(),
        width: 350,
        height: 220,
      }}
      minWidth={350}
      minHeight={220}
      className='window'
      onClick={updateZIndex}
      disableDragging={isMobileScreen()}
      position={isMobileScreen()}
    >
      <div className='title-bar'>
        <div className='title-bar-text'>SignUp.exe</div>
        <div className='title-bar-controls'>
          <button aria-label='Minimize' />
          <button aria-label='Maximize' />
          <button
            aria-label='Close'
            onClick={closeWindow}
            onTouchStart={closeWindow}
          />
        </div>
      </div>
      <div className='window-body'>
        <Fragment>
          <div style={{ textAlign: "center", marginTop: "20px" }}>
            <h2>SignUp</h2>
            {error && (
              <div style={{ color: "red" }}>
                {error}
                <button onClick={() => setError("")}>X</button>
              </div>
            )}
            <form onSubmit={onFinish}>
              <div>
                <label>Username</label>
                <input name='username' required placeholder='Username' />
              </div>
              <div>
                <label>Email</label>
                <input
                  name='email'
                  required
                  type='email'
                  placeholder='Email address'
                />
              </div>
              <div>
                <label>Password</label>
                <input
                  name='password'
                  required
                  type='password'
                  placeholder='Password'
                />
              </div>
              <div>
                <button type='submit' disabled={isLoading}>
                  Submit {isLoading && "Loading..."}
                </button>
              </div>
            </form>
            <p>
              Already have an account?{" "}
              <span
                onClick={switchToSignIn}
                style={{
                  cursor: "pointer",
                  color: "blue",
                  textDecoration: "underline",
                }}
              >
                Sign In
              </span>
            </p>
          </div>
        </Fragment>
      </div>
      <div className='status-bar'>
        <p className='status-bar-field'>AboutMe</p>
        <p className='status-bar-field'>Slide 1</p>
        <p className='status-bar-field'>CPU Usage: 14%</p>
      </div>
    </Rnd>
  );
};

export default SignUp;
