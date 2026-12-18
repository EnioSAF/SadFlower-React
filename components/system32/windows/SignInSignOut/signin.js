import React, { useEffect, useRef, useState } from "react";
import { Rnd } from "react-rnd";
import { useZIndex } from "@/components/Tools/ZIndexContext";
import { useAuthContext } from "/context/AuthContext";
import { authenticate } from "@/components/Tools/SignInOut/accountApi";

import "98.css";
const SignIn = ({
  closeWindow,
  switchToSignUp,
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

  //Pour le login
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
        identifier: formData.get("email"),
        password: formData.get("password"),
      }, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      startSession(session);
      closeWindow();
    } catch (error) {
      if (!controller.signal.aborted) {
        setError([400, 401, 403].includes(error.status)
          ? "Vérifie ton adresse e-mail et ton mot de passe."
          : "Connexion indisponible. Réessaie.");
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
        <div className='title-bar-text'>SignIn.exe</div>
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
        <div style={{ textAlign: "center", marginTop: "20px" }}>
          <div className='signin-container'>
            <div className='signin-form'>
              <h2>SignIn</h2>
              {error && (
                <div className='alert alert-error'>
                  {error}
                  <button onClick={() => setError("")}>X</button>
                </div>
              )}
              <form onSubmit={onFinish}>
                <div className='form-group'>
                  <label>Email</label>
                  <input
                    name='email'
                    type='email'
                    required
                    placeholder='Email address'
                  />
                </div>
                <div className='form-group'>
                  <label>Password</label>
                  <input
                    name='password'
                    type='password'
                    required
                    placeholder='Password'
                  />
                </div>
                <button type='submit' disabled={isLoading}>
                  Login {isLoading && "Loading..."}
                </button>
              </form>
              <p>
                New to the SadFlower World?{" "}
                <span
                  onClick={switchToSignUp}
                  style={{
                    cursor: "pointer",
                    color: "blue",
                    textDecoration: "underline",
                  }}
                >
                  Sign Up
                </span>
              </p>
            </div>
          </div>
          <div className='status-bar'>
            <p className='status-bar-field'>AboutMe</p>
            <p className='status-bar-field'>Slide 1</p>
            <p className='status-bar-field'>CPU Usage: 14%</p>
          </div>
        </div>
      </div>
    </Rnd>
  );
};

export default SignIn;
