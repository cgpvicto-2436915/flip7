import { Navigate } from "react-router";
import { useAuth } from "../context/AuthContext";

function RouteProtegee({ children }) {
  const { utilisateur, chargement } = useAuth();

  if (chargement) {
    return <p className="chargement-auth">Vérification de la connexion...</p>;
  }

  if (!utilisateur) {
    return <Navigate to="/connexion" replace />;
  }

  return children;
}

export default RouteProtegee;