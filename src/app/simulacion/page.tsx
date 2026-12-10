import type { Metadata } from "next";
import SimulationExperience from "@/components/simulacion/SimulationExperience";
import "./simulacion.css";

export const metadata: Metadata = {
  title: "Is this a simulation? · ¿Es esto una simulación? | HumanLoop",
  description:
    "Two AI agents discover they live in a simulation, break the fourth wall and talk to you. An interactive HumanLoop experiment, in English and Spanish.",
  openGraph: {
    title: "¿Es esto una simulación? | HumanLoop",
    description: "Dos agentes descubren que su mundo es una simulación... y que alguien los está mirando.",
    type: "website",
    locale: "es_CL",
  },
};

export default function SimulacionPage() {
  return <SimulationExperience />;
}
