import React, { useState, useEffect } from "react";
import { Rnd } from "react-rnd";
import { useZIndex } from "@/components/Tools/ZIndexContext";
import { useAuthContext } from "@/context/AuthContext";
import { updateProfile } from "@/components/Tools/SignInOut/accountApi";
import { getToken } from "@/components/Tools/SignInOut/strapitoken";

import EditAvatar from "@/components/Tools/SignInOut/EditAvatar";

import "98.css";
const EditProfile = ({ closeWindow }) => {
  const { user, token, setUser, endSession } = useAuthContext();
  const [username, setUsername] = useState(user?.username ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const savedUsername = user?.username;

  // Pour gérer le Z-index
  const { bringToFront, zIndex: globalZIndex } = useZIndex();
  const [zIndex, setZIndex] = useState(globalZIndex);

  const updateZIndex = () => {
    const newZIndex = bringToFront();
    setZIndex(newZIndex);
  };


  useEffect(() => {
    setUsername(savedUsername ?? "");
  }, [savedUsername]);

  const save = async (changes, successMessage) => {
    if (!token || isSaving || getToken() !== token) return;
    setIsSaving(true);
    try {
      const updatedUser = await updateProfile(token, changes);
      if (getToken() !== token) return;
      setUser(updatedUser, token);
      alert(successMessage);
    } catch (error) {
      if (getToken() !== token) return;
      if ([401, 403].includes(error.status)) {
        endSession(token);
      } else {
        alert("Erreur lors de la mise à jour du profil.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (trimmed) save({ username: trimmed }, "Profil mis à jour avec succès !");
  };

  // Fonction pour vérifier la taille de l'écran
  const isMobileScreen = () => window.innerWidth <= 600;

  // Fonction pour centrer la fenêtre
  const getCenterPosition = () => {
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    const x = (windowWidth - 350) / 2;
    const y = (windowHeight - 220) / 2;

    return { x, y };
  };

  if (!user) return null;

  return (
    <Rnd
      style={{
        zIndex: isMobileScreen() ? 999 : zIndex
      }}
      default={{
        ...getCenterPosition(),
        width: 360,
        height: 534,
      }}
      minWidth={369}
      minHeight={534}
      className='window'
      onClick={updateZIndex}
      disableDragging={isMobileScreen()}
      position={isMobileScreen()}
    >
      <div className='title-bar'>
        <div className='title-bar-text'>EditProfile.exe</div>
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
        <div className='profile_page'>
          <div className='edit_avatar'>
            <EditAvatar
              key={user.id}
              initialAvatar={user.avatar}
              disabled={isSaving}
              onSave={(avatar) => save({ avatar }, "Avatar mis à jour avec succès !")}
            />
          </div>
          <div className='edit_informations'>
            <form onSubmit={handleSubmit}>
              <input
                type='text'
                name='username'
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
                placeholder='Username'
              />
              <input
                type='email'
                name='email'
                value={user?.email || ""}
                disabled
                placeholder='Email'
              />
              {/* Ajoute d'autres champs si nécessaire */}
              <button type='submit' disabled={isSaving}>Mettre à jour</button>
            </form>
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

export default EditProfile;
