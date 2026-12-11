import { calculerScore } from "./calculerScore";

const cartes = [
  { type: "nombre", valeur: 7 },
  { type: "nombre", valeur: 12 },
  { type: "multiplicateur" },
  { type: "bonus", valeur: 8 }
];

console.log(calculerScore(cartes));