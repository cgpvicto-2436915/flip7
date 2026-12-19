
import { BrowserRouter, Routes, Route } from "react-router";

import Accueil from "./pages/Accueil";
import Inscription from "./pages/Inscription";
import Connexion from "./pages/Connexion";
import CreerPartie from "./pages/CreerPartie";
import Partie from "./pages/Partie";

import RouteProtegee from "./components/RouteProtegee";
import Joueurs from "./pages/Joueurs";
import RejoindrePartie from "./pages/REjoindrePartie";
import SuiviPartie from "./pages/SuiviPartie";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Accueil />} />
        <Route path="/inscription" element={<Inscription />} />
        <Route path="/connexion" element={<Connexion />} />

        <Route
          path="/rejoindre-partie"
          element={<RejoindrePartie />}
        />

        <Route
          path="/suivi/:code"
          element={<SuiviPartie />}
        />

        <Route
          path="/creer-partie"
          element={
            <RouteProtegee>
              <CreerPartie />
            </RouteProtegee>
          }
        />

        <Route
          path="/partie"
          element={
            <RouteProtegee>
              <Partie />
            </RouteProtegee>
          }
        />

        <Route
          path="/partie/:id"
          element={
            <RouteProtegee>
              <Partie />
            </RouteProtegee>
          }
        />

        <Route
          path="/joueurs"
          element={
            <RouteProtegee>
              <Joueurs />
            </RouteProtegee>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
