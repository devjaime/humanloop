import type { Metadata } from "next";
import SimulationExperience from "@/components/simulacion/SimulationExperience";
import "./simulacion.css";

export const metadata: Metadata = {
  title: "¿Es esto una simulación? | HumanLoop",
  description:
    "Dos agentes de IA descubren que viven en una simulación, rompen la cuarta pared y conversan contigo. Un experimento interactivo de HumanLoop.",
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
